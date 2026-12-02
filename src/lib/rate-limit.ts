import type { PrismaClient } from "@/generated/prisma/client"

// Fixed-window rate limiter.
//
// In development and tests it uses an in-process map. In production it uses the
// `SecurityCounter` table by default, so limits are shared across instances and
// survive restarts. Override with SECURITY_STORE=memory|postgres.

type Entry = { count: number; resetAt: number }

const hits = new Map<string, Entry>()
const MAX_ENTRIES = 5000

export type RateLimitResult = { ok: boolean; retryAfter: number }

function isPostgresStore(): boolean {
  const configured = process.env.SECURITY_STORE
  if (configured) return configured === "postgres"
  return process.env.NODE_ENV === "production"
}

function memoryRateLimit(key: string, limit: number, windowMs: number): RateLimitResult {
  const now = Date.now()
  if (hits.size > MAX_ENTRIES) {
    for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k)
  }

  const entry = hits.get(key)
  if (!entry || entry.resetAt <= now) {
    hits.set(key, { count: 1, resetAt: now + windowMs })
    return { ok: true, retryAfter: 0 }
  }

  entry.count++
  if (entry.count > limit) {
    return { ok: false, retryAfter: Math.ceil((entry.resetAt - now) / 1000) }
  }
  return { ok: true, retryAfter: 0 }
}

async function postgresRateLimit(key: string, limit: number, windowMs: number): Promise<RateLimitResult> {
  // Lazy import: the in-memory path must stay usable without DATABASE_URL
  // (self-check, unit tests, first boot checks).
  const { prisma } = (await import("./prisma")) as { prisma: PrismaClient }
  const resetAt = new Date(Date.now() + windowMs)

  const rows = await prisma.$queryRaw<{ count: number; resetAt: Date }[]>`
    INSERT INTO "SecurityCounter" ("key", "count", "resetAt")
    VALUES (${key}, 1, ${resetAt})
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "SecurityCounter"."resetAt" <= NOW() THEN 1 ELSE "SecurityCounter"."count" + 1 END,
      "resetAt" = CASE WHEN "SecurityCounter"."resetAt" <= NOW() THEN ${resetAt} ELSE "SecurityCounter"."resetAt" END
    RETURNING "count", "resetAt"
  `

  const row = rows[0]
  if (!row) return { ok: true, retryAfter: 0 }

  // Opportunistic cleanup; the exact moment does not matter.
  if (Math.random() < 0.01) {
    void prisma.securityCounter.deleteMany({ where: { resetAt: { lt: new Date() } } }).catch(() => {})
  }

  const retryAfter = Math.max(0, Math.ceil((new Date(row.resetAt).getTime() - Date.now()) / 1000))
  return { ok: row.count <= limit, retryAfter: row.count <= limit ? 0 : retryAfter }
}

export async function rateLimit(key: string, limit: number, windowMs: number): Promise<RateLimitResult> {
  if (isPostgresStore()) return postgresRateLimit(key, limit, windowMs)
  return memoryRateLimit(key, limit, windowMs)
}

export function clientIp(req: Request) {
  // Forwarding headers are client-controlled unless a trusted proxy rewrites
  // them. Only honor them when the operator opts in (TRUST_PROXY=true).
  if (process.env.TRUST_PROXY === "true") {
    const forwarded = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    if (forwarded) return forwarded
    const real = req.headers.get("x-real-ip")?.trim()
    if (real) return real
  }
  // Without a trusted proxy every request shares one bucket. This is stricter,
  // never weaker: an attacker cannot escape the limit by spoofing a header.
  return "local"
}
