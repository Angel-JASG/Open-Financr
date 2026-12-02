import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"
import { prisma } from "@/lib/prisma"
import { rateLimit } from "@/lib/rate-limit"
import { isTOTPReplay } from "@/lib/totp-guard"
import { resetDb } from "./db"

describe("postgres security store", () => {
  beforeAll(() => {
    process.env.SECURITY_STORE = "postgres"
  })

  afterAll(async () => {
    delete process.env.SECURITY_STORE
    await prisma.$disconnect()
  })

  beforeEach(resetDb)

  it("shares rate limits through the database", async () => {
    const key = `test:${Math.random()}`
    expect((await rateLimit(key, 2, 60_000)).ok).toBe(true)
    expect((await rateLimit(key, 2, 60_000)).ok).toBe(true)

    const blocked = await rateLimit(key, 2, 60_000)
    expect(blocked.ok).toBe(false)
    expect(blocked.retryAfter).toBeGreaterThan(0)
  })

  it("rejects a reused TOTP code through the database", async () => {
    const org = await prisma.organization.create({ data: { name: "Totp" } })
    const user = await prisma.user.create({
      data: {
        email: `totp-${Math.random()}@example.com`,
        password: "not-used",
        activeOrgId: org.id,
        memberships: { create: { organizationId: org.id, role: "owner" } },
      },
    })

    expect(await isTOTPReplay(user.id, "123456")).toBe(false)
    expect(await isTOTPReplay(user.id, "123456")).toBe(true)
    expect(await isTOTPReplay(user.id, "654321")).toBe(false)
  })
})
