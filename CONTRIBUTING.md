# Contributing to Open Financr

Thanks for helping. This is a Next.js 16 + Prisma 7 + PostgreSQL project.

By contributing you agree that your contribution is licensed under
**AGPL-3.0-or-later**, the same license as the project (Developer Certificate of
Origin: add `Signed-off-by: Your Name <you@example.com>` to your commits with
`git commit -s`).

## Setup

```bash
git clone https://git.alpyr.net/Alpyr/Open-Financr.git
cd Open-Financr
cp .env.example .env
npm install
npx prisma generate
npx prisma migrate dev
npx tsx prisma/seed.ts   # optional demo data
npm run dev
```

## Before opening a PR

Run all of these and make sure they pass:

```bash
npm run lint
npm run typecheck
npm run self-check
npm run build
npm run audit
```

If your change touches data, auth or money, also run the tests against a
**disposable** PostgreSQL database:

```bash
DATABASE_URL="postgresql://user:pass@localhost:5432/openfinancr_test" npm test
DATABASE_URL="postgresql://user:pass@localhost:5432/openfinancr_test" npm run test:e2e
```

The integration suite truncates the database between tests. It refuses to run
against a non-local host unless you set `ALLOW_REMOTE_TEST_DB=true`.

## Conventions

See [AGENTS.md](AGENTS.md) and [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md).

- `src/` directory structure; App Router.
- Client components start with `"use client"`.
- Server→client data must be plain (use `serialize()`), never Prisma `Decimal`
  or `Date`.
- API routes authenticate with `withOrg()` (see `src/lib/api.ts`) and validate
  input with the zod schemas in `src/lib/schemas.ts`. Never pass raw request
  bodies to Prisma.
- Check referenced ids with `assertInOrg()` before writes.
- Never mutate `Account.balance` by hand; balances derive from transactions.
- Money is `Decimal`, not `number`, on the server.
- Use semantic design tokens, never raw Tailwind colors.
- Add every new message key to **both** `es` and `en` in `src/lib/i18n.ts`.

## Database changes

```bash
npx prisma migrate dev --name <name>
```

Commit the generated migration together with the schema change. Back up before
testing migrations against real data.

## Commit style

Short imperative subject, in Spanish or English, with an area prefix
(`api:`, `auth:`, `dashboard:`, `security:`, `docs:`, `test:`).

## Security

Do not include secrets, real bank tokens, personal data or third-party
copyrighted material in commits. Report vulnerabilities privately as described
in [SECURITY.md](SECURITY.md).

Please follow the [Code of Conduct](CODE_OF_CONDUCT.md).
