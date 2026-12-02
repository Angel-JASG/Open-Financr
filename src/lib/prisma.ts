import { PrismaClient } from "../generated/prisma/client"
import { PrismaPg } from "@prisma/adapter-pg"

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient }

function createPrisma() {
  const url = process.env.DATABASE_URL

  if (!url && process.env.NODE_ENV !== "production") {
    // Fail fast in development with a clear message.
    throw new Error("DATABASE_URL is not set")
  }

  if (!url) {
    // `next build` imports route modules to collect page data, but no query runs
    // at build time. Use an unusable placeholder so the build does not fail;
    // production requests are rejected earlier by assertProductionSecrets().
    console.warn("[prisma] DATABASE_URL is not set at build time; using a placeholder connection string")
  }

  const adapter = new PrismaPg({
    connectionString: url ?? "postgresql://build:build@127.0.0.1:1/build",
  })
  return new PrismaClient({ adapter })
}

export const prisma = globalForPrisma.prisma || createPrisma()

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma
