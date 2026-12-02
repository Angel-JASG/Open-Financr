// Centralized validation of security-critical environment variables.
//
// These checks run at request time (see src/proxy.ts), not at module load, so a
// production build can be created before the runtime secrets are injected.

const PLACEHOLDERS = new Set([
  "change-me-in-production",
  "cambia-esta-clave",
  "generate-a-random-string-here",
  "ci-secret-not-for-production",
  "ci-key-not-for-production",
])

const MIN_LENGTH = 32

export type RequiredSecret = "AUTH_SECRET" | "BANK_ENCRYPTION_KEY"

export function isPlaceholderSecret(value: string | undefined): boolean {
  return !!value && PLACEHOLDERS.has(value.trim())
}

export function assertSecret(name: RequiredSecret): void {
  const value = process.env[name]?.trim()

  if (!value) {
    throw new Error(
      `${name} is required. Generate one with "openssl rand -hex 32" and set it in your environment.`,
    )
  }
  if (PLACEHOLDERS.has(value)) {
    throw new Error(`${name} still contains a placeholder value. Replace it with a random secret.`)
  }
  if (value.length < MIN_LENGTH) {
    throw new Error(`${name} must be at least ${MIN_LENGTH} characters long.`)
  }
}

/**
 * Enforce production secrets. In development the app keeps working with
 * documented fallbacks so a fresh clone can be explored without configuration.
 */
export function assertProductionSecrets(): void {
  if (process.env.NODE_ENV !== "production") return
  assertSecret("AUTH_SECRET")
  assertSecret("BANK_ENCRYPTION_KEY")
  if (!process.env.DATABASE_URL?.trim()) {
    throw new Error("DATABASE_URL is required in production")
  }
}
