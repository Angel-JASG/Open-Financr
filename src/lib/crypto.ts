import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from "crypto"

const ALG = "aes-256-gcm"
const KEY_LEN = 32
const IV_LEN = 16
const AUTH_TAG_LEN = 16

function getKey(): Buffer {
  const secret = process.env.BANK_ENCRYPTION_KEY
  if (!secret) {
    // ponytail: fallback for development only. In production, BANK_ENCRYPTION_KEY must be set.
    return scryptSync("openfinancr-dev-key-change-in-production", "salt", KEY_LEN)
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
