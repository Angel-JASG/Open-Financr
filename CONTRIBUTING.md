# Contributing to Open Financr

Thanks for helping. This is a Next.js 16 + Prisma 7 + PostgreSQL project.

## Setup

```bash
git clone https://git.alpyr.net/Alpyr/Open-Financr.git
cd Open-Financr
cp .env.example .env
npm install
npx prisma generate
npx prisma migrate dev
npx tsx prisma/seed.ts
npm run dev
```

## Before opening a PR

Run all three and make sure they pass:

```bash
npm run lint
npm run typecheck
npm run build
```

## Conventions

See [AGENTS.md](AGENTS.md) and [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md).

- `src/` directory structure; App Router.
- Client components start with `"use client"`.
- Server→client data must be plain (use `serialize()`), never Prisma `Decimal`/`Date`.
- API routes: authenticate with `withOrg()` (see `src/lib/api.ts`) and validate
  input with the zod schemas in `src/lib/schemas.ts`. Never pass raw request
  bodies to Prisma.
- Never mutate `Account.balance` by hand; balances derive from transactions.
- Use semantic design tokens, never raw Tailwind colors.

## Database changes

```bash
npx prisma migrate dev --name <name>
```

Commit the generated migration together with the schema change.

## Commit style

Short imperative subject; reference the area (`api:`, `dashboard:`, `security:`).
