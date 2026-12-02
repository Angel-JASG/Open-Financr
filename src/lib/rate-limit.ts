// ponytail: in-memory fixed-window limiter. Single-instance only — swap for a
// shared store (Redis / @upstash/ratelimit) if you run multiple app instances.
type Entry = { count: number; resetAt: number }

const hits = new Map<string, Entry>()

export function rateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now()
  if (hits.size > 5000) {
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
