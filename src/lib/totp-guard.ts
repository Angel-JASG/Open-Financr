import { Prisma } from "@/generated/prisma/client"

// TOTP replay guard.
//
// A TOTP code is valid for a 30 s step with ±1 tolerance, so the same code can
// otherwise be submitted twice within ~90 s. We remember recently accepted
// codes per user and reject an identical one inside that window.
//
// In production it uses the `TOTPUsage` table by default, so the check works
// across instances. Override with SECURITY_STORE=memory|postgres.

const WINDOW_MS = 90_000
const MAX_ENTRIES = 5000

const used = new Map<string, Map<string, number>>() // userId -> code -> usedAt

function isPostgresStore(): boolean {
  const configured = process.env.SECURITY_STORE
  if (configured) return configured === "postgres"
  return process.env.NODE_ENV === "production"
}

function memoryIsTOTPReplay(userId: string, code: string): boolean {
  const now = Date.now()
  let codes = used.get(userId)
  if (!codes) {
    codes = new Map()
    used.set(userId, codes)
  }

  for (const [previousCode, at] of codes) {
    if (now - at >= WINDOW_MS) codes.delete(previousCode)
  }
  if (codes.has(code)) return true

  codes.set(code, now)

  if (used.size > MAX_ENTRIES) {
    for (const [key, value] of used) {
      for (const [previousCode, at] of value) {
        if (now - at >= WINDOW_MS) value.delete(previousCode)
      }
      if (value.size === 0) used.delete(key)
    }
  }

  return false
}

async function postgresIsTOTPReplay(userId: string, code: string): Promise<boolean> {
  const { prisma } = await import("./prisma")
  const now = new Date()
  const cutoff = new Date(now.getTime() - WINDOW_MS)

  // Drop expired codes first so a recycled 6-digit code is not a false positive.
  await prisma.tOTPUsage
    .deleteMany({ where: { usedAt: { lt: cutoff } } })
    .catch((e) => console.error("[totp-guard] cleanup failed:", e))

  try {
    await prisma.tOTPUsage.create({ data: { userId, code, usedAt: now } })
    return false
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return true
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2021") {
      console.error("[totp-guard] TOTPUsage table is missing; run `prisma migrate deploy`:", e)
    }
    throw e
  }
}

/** Returns true when the code was already used by this user in the window. */
export async function isTOTPReplay(userId: string, code: string): Promise<boolean> {
  if (isPostgresStore()) return postgresIsTOTPReplay(userId, code)
  return memoryIsTOTPReplay(userId, code)
}
