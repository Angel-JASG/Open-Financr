import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from "crypto"
import { assertSecret, isPlaceholderSecret } from "./env"

const ALG = "aes-256-gcm"
const KEY_LEN = 32
const IV_LEN = 16
const AUTH_TAG_LEN = 16

// Development-only fallback. Production refuses to start without a real key.
const DEV_FALLBACK = "openfinancr-dev-key-change-in-production"

let warnedWeakKey = false

function warnWeakKey(reason: string) {
  if (warnedWeakKey) return
  warnedWeakKey = true
  console.warn(
    `[crypto] ${reason} Encrypted secrets (bank tokens, TOTP) use a weak key. ` +
      "Set BANK_ENCRYPTION_KEY before storing real data.",
  )
}

function getKey(): Buffer {
  if (process.env.NODE_ENV === "production") {
    assertSecret("BANK_ENCRYPTION_KEY")
  }

  const secret = process.env.BANK_ENCRYPTION_KEY?.trim()

  if (!secret) {
    warnWeakKey("BANK_ENCRYPTION_KEY is not set.")
    return scryptSync(DEV_FALLBACK, "salt", KEY_LEN)
  }
  if (isPlaceholderSecret(secret)) {
    warnWeakKey("BANK_ENCRYPTION_KEY still has a placeholder value.")
  }
  return scryptSync(secret, "salt", KEY_LEN)
}

export function encrypt(text: string): string {
  const iv = randomBytes(IV_LEN)
  const cipher = createCipheriv(ALG, getKey(), iv)
  const encrypted = Buffer.concat([cipher.update(text, "utf8"), cipher.final()])
  const authTag = cipher.getAuthTag()
  // iv + authTag + encrypted, all base64 in one string
  return Buffer.concat([iv, authTag, encrypted]).toString("base64")
}

export function decrypt(encryptedBase64: string): string {
  const data = Buffer.from(encryptedBase64, "base64")
  const iv = data.subarray(0, IV_LEN)
  const authTag = data.subarray(IV_LEN, IV_LEN + AUTH_TAG_LEN)
  const encrypted = data.subarray(IV_LEN + AUTH_TAG_LEN)
  const decipher = createDecipheriv(ALG, getKey(), iv)
  decipher.setAuthTag(authTag)
  return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString("utf8")
}
