# Production guide

This guide covers what the application does **not** solve for you: TLS, backups,
secrets, updates and monitoring.

## 1. Secrets

Generate unique values and keep them out of version control:

```bash
openssl rand -hex 32   # AUTH_SECRET
openssl rand -hex 32   # BANK_ENCRYPTION_KEY
openssl rand -hex 16   # POSTGRES_PASSWORD
```

- `AUTH_SECRET` signs session JWTs. Rotating it invalidates every session.
- `BANK_ENCRYPTION_KEY` encrypts bank tokens and TOTP secrets. **If you lose it,
  that data cannot be decrypted.** Back it up separately from the database.
- Never reuse the example values. The app rejects placeholders in production.

## 2. TLS and reverse proxy

The app speaks plain HTTP on port 3000. Put a proxy in front of it and terminate
TLS there. Example with Caddy:

```
financr.example.com {
    reverse_proxy 127.0.0.1:3000
}
```

Set `NEXTAUTH_URL` to the public origin (`https://financr.example.com`) and keep
`AUTH_TRUST_HOST=true` only when the proxy forwards the original Host header.

If the proxy sets `X-Forwarded-For`, also set `TRUST_PROXY=true` so rate limiting
can identify clients. Without it, every request shares one bucket (stricter, not
weaker).

The app sends `Strict-Transport-Security`, `X-Frame-Options: DENY`,
`X-Content-Type-Options: nosniff` and a CSP without `unsafe-eval` in production.

## 3. Database and backups

PostgreSQL is the only stateful component. It is **not** published to the host by
default.

```bash
# Backup
docker compose exec -T db pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB" \
  | gzip > "backup-$(date +%F-%H%M).sql.gz"

# Restore into a clean database
gunzip -c backup-2026-12-02-1200.sql.gz \
  | docker compose exec -T db psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"
```

Test the restore at least once. Keep backups off the same host.

## 4. Updates

```bash
git pull
docker compose build
docker compose run --rm migrate   # before starting the new version
docker compose up -d
```

Run the migration **before** starting the new version. Authentication and rate
limiting use tables created by migrations; starting first gives 500s on login.

Always back up before migrating. Migrations are forward-only; there are no
automatic down migrations.

## 5. Operational notes

- **Rate limiting and TOTP replay protection** use PostgreSQL in production, so
  they are shared across instances. Set `SECURITY_STORE=memory` only for a
  single-instance development setup.
- **Sessions are JWTs** with a 30-day default. Password changes, 2FA changes and
  member removal invalidate existing sessions through `tokenVersion`.
- **Healthcheck**: the compose service checks `GET /` every 15 s. It returns 200
  only when the server is up. It does not check the database; add your own probe
  if you need one.
- **Logs**: the app logs API errors to stdout. Collect them with your container
  runtime.
- **Image size**: the runtime image ships production dependencies and the Prisma
  client (~1.42 GB). Migrations and seeding run from the tooling image
  (`docker compose run --rm migrate|seed`).

## 6. Security checklist

- [ ] Unique `AUTH_SECRET` and `BANK_ENCRYPTION_KEY` (≥32 chars).
- [ ] Strong `POSTGRES_PASSWORD`; database not exposed publicly.
- [ ] TLS terminated in front of the app; `NEXTAUTH_URL` set to the public URL.
- [ ] `NEXT_PUBLIC_DEMO_MODE=false`.
- [ ] Demo user removed or password changed.
- [ ] Backups tested and stored off-host.
- [ ] `BANK_ENCRYPTION_KEY` backed up separately.
- [ ] `TRUST_PROXY=true` only if a proxy you control rewrites the headers.
