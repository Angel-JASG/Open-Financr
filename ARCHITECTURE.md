# Architecture

Open Financr is a single Next.js application backed by PostgreSQL. There are no
background workers, queues or external services required to run it. Optional
providers (market data, bank connections) are called from the server on demand.

## Runtime topology

```
Browser ──► Next.js (App Router, Node runtime)
                │
                ├─ src/proxy.ts        auth gate for /dashboard and /api/*
                ├─ Server Components   read via Prisma, render HTML
                ├─ Route Handlers      /api/* JSON endpoints
                └─ Prisma 7 ──────────► PostgreSQL 16
```

- One container (`app`) plus one database (`db`) under `docker compose`.
- Session strategy is **JWT** (no session table in use), so the app is stateless
  apart from PostgreSQL and the in-memory rate limiters.

## Directory map

```
src/
  app/
    (auth)/            login, register, recovery
    dashboard/         authenticated pages (one per feature)
    api/               REST handlers
  components/          UI, grouped by feature; ui/ holds primitives
  lib/                 domain logic (no React)
    api.ts             withOrg(), parseBody(), error mapping
    authorize.ts       session → org + role, token version check
    auth.ts            NextAuth configuration
    accounts.ts        balance recomputation (source of truth)
    finance.ts         financial health score (pure)
    fx.ts              currency conversion
    stocks/            research, scoring and market providers
    bank/              bank providers (mock, Plaid, Belvo)
  proxy.ts             middleware: redirects and 401s
prisma/
  schema.prisma        29 models
  migrations/          18+ versioned migrations
  seed.ts              idempotent demo data (development only)
tests/
  unit/                pure logic (Vitest)
  integration/         real PostgreSQL (Vitest)
  e2e/                 browser flows (Playwright)
```

## Request lifecycle (API)

1. `src/proxy.ts` rejects unauthenticated `/api/*` with 401 and redirects
   `/dashboard` to `/login`. It also validates production secrets.
2. `withOrg(handler, role?)` (`src/lib/api.ts`) calls `authorize()`.
3. `authorize()` decodes the session, loads the user, verifies
   `tokenVersion`, resolves `activeOrgId` and the membership role, and enforces
   the `owner > admin > member` hierarchy.
4. The body is parsed with a zod schema (`src/lib/schemas.ts`); unknown keys are
   stripped, so mass assignment is impossible.
5. Referenced ids are checked with `assertInOrg()` before any write.
6. Errors are mapped by `handleApiError()`; internal details never reach the
   client.

## Security model

- **Credentials + JWT** (NextAuth v5). Passwords hashed with bcrypt (12 rounds).
- **Session invalidation**: `User.tokenVersion` is embedded in the JWT. Password
  changes, 2FA changes and member removal increment it; the `jwt` callback
  rejects tokens carrying an older value.
- **TOTP 2FA** (RFC 6238) plus single-use recovery codes. TOTP secrets and bank
  tokens are encrypted with AES-256-GCM using `BANK_ENCRYPTION_KEY`.
- **Rate limiting** is in-memory and per instance; see `SECURITY.md`.
- **Production secrets** are validated at request time (`src/lib/env.ts`). The
  app refuses to run without `AUTH_SECRET`, `BANK_ENCRYPTION_KEY` and
  `DATABASE_URL`, and rejects placeholder values.

## Tenancy

Every business table carries `organizationId`. A user has one `activeOrgId` and
a `Membership` per organization. All reads and writes are scoped to that org;
cross-org ids are rejected by `assertInOrg()`. Deleting a user removes the
organizations where they are the only member.

## Money

- Stored as PostgreSQL `DECIMAL(65,30)` via Prisma `Decimal`.
- Account balances are **derived**, never edited by hand:
  `initialBalance + income − expense − transfers out + transfers in`
  (`recomputeAccountBalance`). It uses `Prisma.Decimal`, not floats.
- Currency totals are converted through USD-based rates (`src/lib/fx.ts`). If a
  rate is missing, the amount is returned unchanged; this is a known limitation
  listed in the README.

## External providers

| Provider | Module | Notes |
|---|---|---|
| Manual | `lib/stocks/providers/manual.ts` | Default; no network |
| Yahoo Finance | `lib/stocks/providers/yahoo.ts` | Opt-in; unofficial, ToS caveat |
| Finnhub | `lib/stocks/providers/finnhub.ts` | Per-organization API key |
| CoinGecko | `app/api/market` | Crypto prices, free tier |
| open.er-api | `lib/fx.ts` | FX rates, cached 1 h |
| Plaid / Belvo | `lib/bank/providers` | **Experimental**; only `mock` is complete |

Provider responses are normalized into the app's own types. They are not
validated at runtime beyond the fields the app reads.

## Internationalization

Two locales (`es`, `en`) in `src/lib/i18n.ts`. The `es` object defines
`MessageKey`; `en` is typed as `Record<MessageKey, string>`, so a missing key
fails `tsc`. Server code uses `getT()`, client code uses `useT()` (memoized).

## Testing

| Layer | Tool | Command |
|---|---|---|
| Pure logic | Vitest | `npm test` |
| Integration (PostgreSQL) | Vitest + Prisma | `npm test` (needs `DATABASE_URL`) |
| Browser flows | Playwright | `npm run test:e2e` |
| Static | ESLint + tsc | `npm run lint && npm run typecheck` |

Integration tests truncate the database between tests and refuse to run against
a non-local host unless `ALLOW_REMOTE_TEST_DB=true` is set.

## Deployment

The Docker image runs `node server.js` (Next standalone) as a non-root user. The
image also ships the Prisma CLI and `tsx` so migrations and seeding can run
inside the container:

```bash
docker compose exec app npx prisma migrate deploy
docker compose exec -e NODE_ENV=development app npx tsx prisma/seed.ts
```

See `docs/production.md` for TLS, backups and operational notes.
