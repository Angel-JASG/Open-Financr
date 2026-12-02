# AGENTS.md — Open Financr

Self-hosted personal/business finance dashboard. Next.js 16 (App Router, Turbopack) + TypeScript, Prisma 7 + PostgreSQL 16.

## Commands

```bash
npm run dev            # next dev
npm run lint           # eslint (flat config, no args)
npm run typecheck      # tsc --noEmit
npm run self-check     # tsx scripts/self-check.mts (pure-logic asserts, no DB)
npm run build          # production build
npx prisma generate    # after clone / schema change — REQUIRED before build/typecheck
npx prisma migrate dev --name <name>
npx tsx prisma/seed.ts # idempotent test data
docker compose up -d   # db exposed on host port 5434, not 5432
```

There is no test framework. `self-check` (also in CI) is the only runnable check. CI order: `npm ci → prisma generate → lint → typecheck → self-check → build` (`.github/workflows/ci.yml`). Before a PR run `lint`, `typecheck`, `build`.

## Non-obvious gotchas

- Prisma client output is **gitignored** at `src/generated/prisma` (configured in `prisma/schema.prisma`). Import `PrismaClient`/`Prisma` from `@/generated/prisma/client`, **never** `@prisma/client`. Run `npx prisma generate` first or types will not exist.
- DB URL lives in `prisma.config.ts` (`process.env.DATABASE_URL`), not in `datasource` in `schema.prisma`.
- Next 16 uses `src/proxy.ts` (not `middleware.ts`) as the middleware. It redirects/401s all `/dashboard` and `/api/*` except `/api/auth/*`; there are no unauthenticated API routes besides auth.
- `PrismaPg` adapter client is instantiated in `src/lib/prisma.ts` and cached on `globalThis` in dev.
- `prisma.config.ts` loads `dotenv/config`; app code relies on Next's env loading.
- `src/instrumentation-client.ts` is a dev-only workaround for a React 19 `performance.measure()` crash (vercel/next.js#86060) — don't delete as dead code.

## API/route conventions

- Wrap route handlers with `withOrg(handler, role?)` from `src/lib/api.ts`; it authenticates via `authorize()`, resolves `orgId`/`role`, and maps errors. Do not re-implement session/`activeOrgId` lookups.
- Routes outside `withOrg` (`/api/auth/*`, `/api/invitations`) call `handleApiError(e)` directly.
- Validate every body with a zod schema from `src/lib/schemas.ts` via `parseBody(req, schema)`. Never pass raw bodies to Prisma.
- Check every referenced id with `assertInOrg(orgId, refs)` before writes; refs accept `accountId`, `transferAccountId`, `categoryId`, `projectId`, `clientId`.
- `authorize("owner" | "admin" | "member")` (hierarchy owner>admin>member) from `src/lib/authorize.ts`; `auth()` from `src/lib/auth.ts` for server components.
- **Never mutate `Account.balance` directly** — balances are derived from transactions/initial balance.
- Server→client data must be plain: run Prisma objects through `serialize()` (`src/lib/serialize.ts`, Decimal→number, Date→ISO string). Client components start with `"use client"`.

## i18n

- Client: `useT()` from `src/components/i18n-provider.tsx`. Server: `await getT()` from `src/lib/i18n-server.ts`.
- The `es` object in `src/lib/i18n.ts` defines the `MessageKey` type — add every key to **both** `es` and `en` or typecheck fails.

## Investment module (`src/lib/stocks`)

- Stock score is a **pure function** (`analyzeCompany` in `src/lib/stocks/score.ts`); it is covered by `scripts/self-check.ts`. Keep it DB/network-free.
- Market data providers mirror `src/lib/bank`: `getStockProvider()` returns Yahoo (default, no key), Finnhub (per-org key, encrypted in `Organization.stockProviderKey`) or manual. `getOrgProvider()` in `src/lib/stocks/server.ts` resolves the org's choice; `refreshCompany()` persists quote/profile/fundamentals and recomputes valuation.
- `Company.peRatio`/`priceToFcf` are derived in `recomputeValuation()`; `sectorPe` is manual. `analysisFor()` maps a Prisma company row into the score input.

## Design system

`DESIGN_SYSTEM.md` is authoritative. Use semantic tokens only (`bg-surface`, `text-muted`, `text-income`…); never raw Tailwind colors/hex. Financial figures use `tnum`. Use `CurrencyDisplay`, `NativeSelect`, `CreateDialog`, `ConfirmDelete` from `src/components/finance/` rather than ad-hoc markup.

## shadcn/ui (base-ui, NOT Radix)

- `asChild` does **not** exist on triggers (Button, DialogTrigger, SheetTrigger); style triggers via `className`.
- `DropdownMenuTrigger`/`DialogTrigger` render `<button>` — never nest `<Button>` inside them.
- base-ui `Select` mis-renders `ItemText`; use `NativeSelect` (native `<select>`) for dynamic/data-driven options.

## Stack

Next.js 16.2 · React 19 · Prisma 7 · TailwindCSS v4 · shadcn/ui (`@base-ui/react`) · NextAuth v5 (beta, credentials + JWT) · Recharts v3 · Node 20+.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
