# Changelog

All notable changes to this project are documented here.
Format based on [Keep a Changelog](https://keepachangelog.com/).

## [0.1.0] - 2026-12-02 — Initial public release

First public beta. Not stable: the API and schema may change.

### Launch preparation
- Remove third-party transcriptions from the repository and its history.
- Require `AUTH_SECRET`, `BANK_ENCRYPTION_KEY` and `DATABASE_URL` in production;
  reject missing, short and placeholder values.
- Invalidate sessions (`tokenVersion`) on password change, 2FA changes and
  member removal; normalize emails; reject reused TOTP codes.
- Do not trust `X-Forwarded-For` unless `TRUST_PROXY=true`; bind invitations to
  the invited email; rate limit invitation creation.
- Account deletion and full data export.
- Decimal arithmetic for account balances; seed balances now match their
  transactions.
- Docker: required secrets, PostgreSQL no longer published, app healthcheck,
  working `prisma migrate deploy` and seed inside the image.
- Tests: Vitest unit + PostgreSQL integration, Playwright smoke and login.
- Make `lint` pass; tighten CSP (no `unsafe-eval` in production) and add HSTS.
- Manual stock provider by default; Yahoo Finance is opt-in.
- Non-fiscal invoice wording, financial/tax disclaimers, completed third-party
  notices, install and production guides.
- Surface missing exchange rates with a warning instead of silently summing 1:1.
- CSV import keeps legitimate duplicate rows instead of dropping them.
- Paginated transaction list (API cursor + "load more").
- Bank sync resolves accounts by provider id, dedupes with a unique
  (org, account, externalId) index and validates provider payloads with zod.
- Transaction search and type filters run on the server, with the real total.
- Notifications upsert by a stable key, so switching language does not duplicate.
- Register/recovery limits are per identity (plus a coarse IP cap), so one
  attacker cannot lock everyone out.
- Notifications translated; the placeholder AI page and its navigation removed.
- Rate limiting and TOTP replay protection use PostgreSQL in production, so they
  are shared across instances.
- Dependencies upgraded (Next 16.4.6, NextAuth 5.0.0-beta.32, Prisma 7.10.1,
  Zod 4.6.7); `npm run audit` added for local dependency scanning.
- Docker runtime ships production-only dependencies; migrations and seeding run
  from the tooling image (`docker compose run --rm seed`).

## [Unreleased]

### Security
- Centralized API authorization with `withOrg()` and zod input validation.
- Closed IDOR on transaction/account references; removed mass-assignment spreads.
- Rate limiting on auth endpoints; recovery codes hashed and single-use.

### Added
- Error, loading, and not-found boundaries.
- Account transfers (money moved between two accounts).
- CSV import with column mapping, format detection, and duplicate skipping.
- Auto-categorization rules (`CategoryRule`): match a description substring and
  assign a category on manual create, CSV import, and bank sync.
- Onboarding checklist on the dashboard for new organizations.
- PWA manifest, theme color, and installable viewport settings.
- i18n foundation (es/en): cookie-based locale, `LocaleProvider`/`useT` (client)
  and `getT` (server), plus a language switcher. Applied across the whole app:
  landing, legal pages, auth, dashboard navigation and every dashboard page
  (dashboard, transactions, accounts, budgets, goals, calendar, categories and
  rules, notes, kanban, reports, income report, taxes, crypto, bank, invoices,
  projects, risk profile, AI assistant, simulator), notifications, command
  palette, the tax AI prompt, and shared finance/dashboard components.
- DB indexes on `organizationId` (+ `date` for transactions/events).
- Investment lab (`/dashboard/research`): 7-phase company research stored per
  organization — profile, annual financials, environment, sentiment, thesis and
  review log — with a pure 0-100 score engine (`src/lib/stocks/score.ts`) and a
  buy/watch/reject traffic light. Valuation is a multiplier and sentiment is
  contrarian; hard gates (3y negative FCF, debt/EBITDA > 4, missing valuation)
  can veto the score. Runnable check in `scripts/self-check.ts`.
- Stock portfolio (`/dashboard/portfolio`) with per-position P&L.
- Pluggable market data (`src/lib/stocks/providers/`, mirrors the bank provider
  pattern): Yahoo Finance by default (no API key, US + BMX), optional Finnhub
  key configured per organization in Settings, and a manual/offline fallback.
  `GET /api/market?type=stocks&symbols=AAPL,MSFT` now returns real quotes.
- Auto-refresh endpoint per company and for the whole watchlist, plus a warning
  notification when a followed company deteriorates into the reject range.

### Accessibility
- Skip-to-content link and focusable `main` in the dashboard.
- Correct `listbox`/`option` roles in the command palette.

### Changed
- Account balances are now derived from an opening balance plus transactions
  (`recomputeAccountBalance`), instead of being mutated by hand — fixes drift
  from bank sync and demo data.
- Multi-currency totals on the dashboard, accounts, and reports now convert each
  account/transaction into the organization's base currency (`src/lib/fx.ts`,
  cached FX rates with 1:1 fallback).
- Extracted `computeHealthScore` into `src/lib/finance.ts` with a self-check.

### Fixed
- Dev-only workaround for the React 19 + Turbopack "negative time stamp"
  overlay (`vercel/next.js#86060`) in `src/instrumentation-client.ts`.
- Pinned the Turbopack workspace root to stop Next from watching `$HOME`.
- Notification tray now renders above dashboard widgets (the header's
  `backdrop-blur` stacking context had no `z-index`).

## [2.1.0]

### Added
- TOTP 2FA (Vaultwarden-compatible), neon logo.
- Multi-country taxes, bank connections, goals.
- Multi-organization support (personal + business).
- Invoicing (PDF, non-fiscal), crypto portfolio, simulator, kanban, notes.

### Changed
- Restructured app; new design system with semantic tokens and dark mode.

### License
- Relicensed from MIT to AGPL-3.0-or-later.
