# Security Policy

## Reporting a vulnerability

Report security issues privately to **security@alpyr.net**. Do not open a public
issue for vulnerabilities. Include steps to reproduce, impact, and any proof of
concept. You can expect an acknowledgement within 72 hours.

## Supported versions

Only the latest commit on `main` receives security fixes.

## Security model

Open Financr is self-hosted. The operator is responsible for the host, database,
backups, TLS, and environment secrets. The application itself provides:

- Credential auth (bcrypt) via NextAuth.js JWT sessions.
- Optional TOTP 2FA (RFC 6238) and single-use recovery codes.
- Per-organization data isolation; every API route scopes reads/writes to the
  caller's `activeOrgId`.
- AES-256-GCM encryption for sensitive blobs (bank tokens, TOTP secrets) using
  `BANK_ENCRYPTION_KEY`.
- Security headers and a Content-Security-Policy (`next.config.ts`).

## Before deploying

1. Set strong, unique values for `AUTH_SECRET` and `BANK_ENCRYPTION_KEY`
   (`openssl rand -base64 32` / `openssl rand -hex 32`). The app warns and uses a
   development fallback if they are missing — never run production without them.
2. Set `NEXT_PUBLIC_DEMO_MODE=false` to disable demo data endpoints.
3. Terminate TLS in front of the app and set `NEXTAUTH_URL` to your public origin.
4. Back up the PostgreSQL volume regularly.

## Known limitations

- Login and recovery endpoints are rate-limited in memory; multi-instance
  deployments should add a shared store (e.g. Redis).
- The app does not send email; account recovery relies on a recovery code.
