FROM node:20-alpine AS base

FROM base AS deps
WORKDIR /app
COPY package.json package-lock.json ./
# --ignore-scripts: the Prisma engine postinstall hangs on some networks and is
# not required; generate, migrate and tsx work without it.
RUN npm ci --ignore-scripts

# Production-only dependency tree for the runtime image. Migrations and seeding
# run from the tooling stage below (`docker compose run --rm migrate|seed`).
FROM base AS prod-deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts

FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN node_modules/.bin/prisma generate
RUN npm run build

# Tooling image for seeding and other one-off scripts. It keeps devDependencies
# (tsx) and the Prisma client, but is never the runtime image.
FROM base AS tools
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN node_modules/.bin/prisma generate

FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/prisma.config.ts ./prisma.config.ts
COPY --from=builder /app/src/generated ./src/generated
# Production-only dependencies. Migrations and seeding use the `tools` stage
# (`docker compose run --rm migrate|seed`), so the runtime image stays lean.
COPY --from=prod-deps /app/node_modules ./node_modules

USER nextjs
EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

CMD ["node", "server.js"]
