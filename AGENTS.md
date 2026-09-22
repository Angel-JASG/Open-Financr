# AGENTS.md — Open Financr

This is a Next.js 16 project using the App Router with TypeScript and Turbopack.

## Key conventions

- Use `src/` directory structure
- Client components must start with `"use client"` directive
- Server components use `async` + `auth()` for session checks
- All data passed from server to client components must be plain objects (no Prisma Decimal/Date instances)
- Use `serialize()` from `src/lib/serialize.ts` or manual mapping to convert Prisma types
- API routes are wrapped with `withOrg(handler, role?)` from `src/lib/api.ts`; it authenticates, scopes to `orgId`, and maps errors. Never re-implement session/`activeOrgId` lookups per route.
- Validate every request body with a zod schema from `src/lib/schemas.ts` via `parseBody(req, schema)`. Never pass raw bodies to Prisma.
- Any referenced id (`accountId`, `categoryId`, `projectId`, `clientId`) must be checked with `assertInOrg(orgId, refs)` before writes.
- Public routes (`/api/invitations` lookup, `/api/market`, `/api/bank/institutions`) use `handleApiError(e)` for consistent errors.
- Auth endpoints are rate-limited with `src/lib/rate-limit.ts` (in-memory; swap for Redis if multi-instance).
- UI strings go through i18n: `useT()` in client components, `getT()` in server components. Add every key to **both** `es` and `en` in `src/lib/i18n.ts` (the `es` object defines the `MessageKey` type).

## Stack versions

- Next.js 16.2 (Turbopack)
- React 19
- Prisma 7 (DB URL in prisma.config.ts, NOT in schema.prisma)
- TailwindCSS v4
- shadcn/ui (base-ui based, NOT Radix)
- NextAuth.js v5 (beta)
- Recharts v3

## shadcn/ui notes

This version uses `@base-ui/react` under the hood, not Radix. Key differences:
- `asChild` prop does NOT exist on most triggers (Button, DialogTrigger, SheetTrigger)
- `Select` component from base-ui has known issues with `ItemText` rendering — use native `<select>` for dynamic data
- `DropdownMenuTrigger` and `DialogTrigger` render `<button>` elements — never nest `<Button>` inside them
- Apply button styling via className directly on triggers

## Database

- PostgreSQL 16
- Migrations managed by Prisma
- `npx prisma migrate dev --name <name>` for new migrations
- `npx tsx prisma/seed.ts` for test data
- Seed is idempotent (checks if data exists before creating)
- `serialize()` converts Decimal → number and Date → string for client components

## Auth

- NextAuth.js v5 with credentials provider
- JWT-based sessions
- `auth()` in server components, `useSession()` in client components
- Recovery codes (no email service) — `RecoveryCode` model
- Role-based access: `authorize("owner" | "admin" | "member")` from `src/lib/authorize.ts`

## Build & Run

```bash
npm run dev     # Development
npm run build   # Production build
npm run start   # Production server
docker compose up -d  # Docker
```
