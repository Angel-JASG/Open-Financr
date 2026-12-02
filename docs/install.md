# Installation

Open Financr is a self-hosted application. You run it on your own server and you
own the data. There are two supported ways to install it.

## Requirements

| Option | Requirements |
|---|---|
| Docker (recommended) | Docker Engine 24+ and Docker Compose v2 |
| Local development | Node.js 20.9+ and PostgreSQL 16+ |

Nothing else (Redis, email, object storage) is required.

## Option A — Docker

```bash
git clone https://git.alpyr.net/Alpyr/Open-Financr.git
cd Open-Financr

cp .env.example .env
```

Edit `.env` and replace **every** `change-me` value:

```bash
openssl rand -hex 32   # AUTH_SECRET
openssl rand -hex 32   # BANK_ENCRYPTION_KEY
openssl rand -hex 16   # POSTGRES_PASSWORD
```

The app refuses to start in production if `AUTH_SECRET` or
`BANK_ENCRYPTION_KEY` are missing, shorter than 32 characters, or still contain a
placeholder.

```bash
docker compose up -d
docker compose run --rm migrate
```

Open <http://localhost:3000> and create your account.

### Optional: demo data

The seed creates two organizations, 116 transactions and a demo user. It is
**development-only** and refuses to run with `NODE_ENV=production`, so pass the
development flag explicitly:

```bash
docker compose run --rm seed
# User: admin@openfinancr.com / admin123
```

Never keep the demo user on a public instance.

## Option B — Local development

```bash
cp .env.example .env
# Set DATABASE_URL to a PostgreSQL 16 database you control.

npm install
npx prisma generate
npx prisma migrate dev
npx tsx prisma/seed.ts   # optional
npm run dev
```

## Updating

```bash
git pull
docker compose build
docker compose run --rm migrate   # before starting the new version
docker compose up -d
```

Run the migration **before** starting the new version: authentication depends on
tables created by migrations (`SecurityCounter`, `TOTPUsage`, `Notification.dedupeKey`).

Back up the database before every update. See `docs/production.md`.

## What is optional

| Component | Required? | Notes |
|---|---|---|
| PostgreSQL | **Yes** | Only stateful component |
| `AUTH_SECRET`, `BANK_ENCRYPTION_KEY` | **Yes** in production | Validated at startup |
| Demo mode | No | `NEXT_PUBLIC_DEMO_MODE=true` only for local testing |
| Plaid / Belvo | No | Experimental; see the README |
| Yahoo / Finnhub | No | Stock data; manual entry works offline |
| CoinGecko / open.er-api | No | Crypto and FX prices; the app degrades gracefully |

## Troubleshooting

**`AUTH_SECRET is required`** — you edited `.env` but did not recreate the
container: `docker compose up -d --force-recreate`.

**`docker compose config` fails with a required variable** — that is intentional.
Fill in `.env`.

**Login fails with `UntrustedHost`** — set `AUTH_TRUST_HOST=true` in `.env` and
recreate the container. NextAuth rejects requests when it does not trust the Host
header. The value ships in `.env.example`.

**The app starts but every page returns 500** — check
`docker compose logs app`; usually `DATABASE_URL` points to a database that has
not been migrated yet.

**Port 5434 is in use** — PostgreSQL is not published by default. If you
uncommented the port in `docker-compose.yml` for debugging, change it.
