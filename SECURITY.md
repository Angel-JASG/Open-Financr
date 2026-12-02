# Security Policy

## Reporting a vulnerability

Report security issues privately to **teamalpyr@gmail.com**. Do not open a public
issue for vulnerabilities. Include steps to reproduce, impact and a proof of
concept. You can expect an acknowledgement within 72 hours.

## Supported versions

Open Financr is in beta (0.1.x). Only the latest commit on `main` receives
security fixes.

## Security model

Open Financr is self-hosted. The operator is responsible for the host, database,
backups, TLS and environment secrets. The application provides:

- Credential auth (bcrypt, 12 rounds) with NextAuth v5 JWT sessions.
- Optional TOTP 2FA (RFC 6238) with single-use recovery codes and replay
  protection inside the validity window.
- Session revocation: `User.tokenVersion` is embedded in the JWT and bumped on
  password change, 2FA changes and member removal.
- Per-organization data isolation. Every API route resolves `activeOrgId`
  through `withOrg()` and validates referenced ids with `assertInOrg()`.
- Zod validation for every request body; unknown keys are stripped.
- AES-256-GCM for sensitive blobs (bank tokens, TOTP secrets) using
  `BANK_ENCRYPTION_KEY`.
- Account deletion and full JSON data export.
- Security headers and a Content-Security-Policy without `unsafe-eval` in
  production (`next.config.ts`).

## Before deploying

1. Set strong, unique values for `AUTH_SECRET` and `BANK_ENCRYPTION_KEY`
   (`openssl rand -hex 32`). The app refuses to run in production with missing,
   short or placeholder values.
2. Set `NEXT_PUBLIC_DEMO_MODE=false` and remove the demo user.
3. Terminate TLS in front of the app and set `NEXTAUTH_URL` to your public
   origin.
4. Set `TRUST_PROXY=true` only if a reverse proxy you control rewrites
   `X-Forwarded-For` / `X-Real-IP`. Otherwise leave it `false`: all requests
   share one rate-limit bucket.
5. Back up the PostgreSQL volume and keep `BANK_ENCRYPTION_KEY` separately.
6. Do not run the seed on a production database; it refuses unless
   `NODE_ENV=development` or `SEED_RESET=true`.

## Known limitations

- **Rate limiting and TOTP replay protection** use the `SecurityCounter` and
  `TOTPUsage` tables in production (`SECURITY_STORE=postgres`), so they work
  across instances. `SECURITY_STORE=memory` is available for single-instance
  development only.
- **No email delivery.** Password recovery uses a recovery code shown once.
- **Bank providers are experimental.** Only the mock provider is complete;
  Plaid and Belvo require your own credentials and regulatory agreements.
- **External price data is not guaranteed.** Providers may rate-limit, change
  their API or stop working. Yahoo Finance is opt-in because its terms prohibit
  automated access.
- **Missing exchange rates** are treated as 1:1, which can understate or
  overstate totals in mixed-currency portfolios.
