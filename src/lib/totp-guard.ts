// In-memory TOTP replay guard.
//
// A TOTP code is valid for a 30 s step with ±1 tolerance, so the same code can
// otherwise be submitted twice within ~90 s. We remember the last accepted code
// per user and reject an identical one inside that window.
//
// Single-instance only, like the rate limiter. With multiple app instances this
// should move to a shared store.

const WINDOW_MS = 90_000
const MAX_ENTRIES = 5000

const used = new Map<string, { code: string; at: number }>()

/** Returns true when the code was already used by this user in the window. */
export function isTOTPReplay(userId: string, code: string): boolean {
  const now = Date.now()
  const previous = used.get(userId)

  if (previous && previous.code === code && now - previous.at < WINDOW_MS) {
    return true
  }

  used.set(userId, { code, at: now })

  if (used.size > MAX_ENTRIES) {
    for (const [key, value] of used) {
      if (now - value.at >= WINDOW_MS) used.delete(key)
    }
  }

  return false
}
