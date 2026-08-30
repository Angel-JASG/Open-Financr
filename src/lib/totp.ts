import { createHmac, randomBytes } from "crypto"

// ponytail: RFC 6238 TOTP, SHA-1, 6 digits, 30s window, ±1 step tolerance.
// Compatible con Vaultwarden / cualquier autenticador estándar.

const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"

function base32Encode(buf: Buffer): string {
  let bits = 0
  let value = 0
  let out = ""
  for (const byte of buf) {
    value = (value << 8) | byte
    bits += 8
    while (bits >= 5) {
      out += B32[(value >>> (bits - 5)) & 31]
      bits -= 5
    }
  }
  if (bits > 0) out += B32[(value << (5 - bits)) & 31]
  return out
}

function base32Decode(input: string): Buffer {
  input = input.replace(/\s/g, "").toUpperCase()
  let bits = 0
  let value = 0
  const out: number[] = []
  for (const char of input) {
    const idx = B32.indexOf(char)
    if (idx === -1) throw new Error("Invalid base32 character")
    value = (value << 5) | idx
    bits += 5
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 0xff)
      bits -= 8
    }
  }
  return Buffer.from(out)
}

function hotp(secret: Buffer, counter: number): string {
  const buf = Buffer.alloc(8)
  buf.writeBigUInt64BE(BigInt(counter))
  const hmac = createHmac("sha1", secret).update(buf).digest()
  const offset = hmac[hmac.length - 1] & 0x0f
  const code =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff)
  return (code % 1_000_000).toString().padStart(6, "0")
}

export function generateSecret(): string {
  return base32Encode(randomBytes(20))
}

export function verifyTOTP(secretBase32: string, token: string, window = 1): boolean {
  const secret = base32Decode(secretBase32)
  const counter = Math.floor(Date.now() / 1000 / 30)
  for (let i = -window; i <= window; i++) {
    if (hotp(secret, counter + i) === token) return true
  }
  return false
}

export function otpauthUrl(secret: string, account: string, issuer = "Open Financr"): string {
  const params = new URLSearchParams({
    secret,
    issuer,
    algorithm: "SHA1",
    digits: "6",
    period: "30",
  })
  return `otpauth://totp/${encodeURIComponent(issuer)}:${encodeURIComponent(account)}?${params}`
}

export function totpTest(): void {
  // RFC 6238 Appendix B, SHA-1 vector: seed "12345678901234567890", T=59 => step 1 => 94287082.
  const secret = base32Encode(Buffer.from("12345678901234567890", "ascii"))
  const code = hotp(base32Decode(secret), 1)
  if (code !== "94287082".slice(2)) {
    throw new Error(`totp self-test failed: got ${code}`)
  }
}