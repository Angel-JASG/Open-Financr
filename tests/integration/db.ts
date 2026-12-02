import { prisma } from "@/lib/prisma"

/**
 * Wipe every tenant table between tests. TRUNCATE ... CASCADE reaches all
 * related tables, so new models are covered automatically.
 */
export async function resetDb() {
  const url = process.env.DATABASE_URL
  if (!url) throw new Error("DATABASE_URL is required for integration tests")

  const host = new URL(url).hostname
  if (!["localhost", "127.0.0.1"].includes(host) && process.env.ALLOW_REMOTE_TEST_DB !== "true") {
    throw new Error(
      "Refusing to truncate a non-local database. Set ALLOW_REMOTE_TEST_DB=true if this is a disposable test database.",
    )
  }

  await prisma.$executeRawUnsafe(
    `TRUNCATE "User", "Organization", "SecurityCounter" RESTART IDENTITY CASCADE`,
  )
}
