# AGENTS.md — Open Financr

This is a Next.js 16 project using the App Router with TypeScript and Turbopack.

## Key conventions

- Use `src/` directory structure
- Client components must start with `"use client"` directive
- Server components use `async` + `auth()` for session checks
- All data passed from server to client components must be plain objects (no Prisma Decimal/Date instances)
- Use `serialize()` from `src/lib/serialize.ts` or manual mapping to convert Prisma types
- API routes use `auth()` + Prisma with `user.activeOrgId` for organization scoping
- `[id]` route handlers must check organization ownership before update/delete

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
