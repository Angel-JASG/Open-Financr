import { afterAll, beforeEach, describe, expect, it, vi } from "vitest"

const { authMock } = vi.hoisted(() => ({ authMock: vi.fn() }))
vi.mock("@/lib/auth", () => ({ auth: authMock }))

import { prisma } from "@/lib/prisma"
import { encrypt } from "@/lib/crypto"
import { resetDb } from "./db"
import { POST } from "@/app/api/bank/sync/route"

function syncRequest(connectionId: string, accountId: string) {
  return new Request("http://localhost/api/bank/sync", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ connectionId, accountId }),
  })
}

describe("bank sync", () => {
  beforeEach(async () => {
    authMock.mockReset()
    await resetDb()
  })

  afterAll(async () => {
    await prisma.$disconnect()
  })

  it("is idempotent and resolves the account by provider id", async () => {
    const org = await prisma.organization.create({ data: { name: "Bank" } })
    const user = await prisma.user.create({
      data: {
        email: `bank-${Math.random()}@example.com`,
        password: "not-used",
        activeOrgId: org.id,
        memberships: { create: { organizationId: org.id, role: "owner" } },
      },
    })
    const connection = await prisma.bankConnection.create({
      data: {
        provider: "mock",
        accessToken: encrypt("mock-token"),
        institutionName: "Mock Bank",
        organizationId: org.id,
        status: "active",
      },
    })
    authMock.mockResolvedValue({ user: { id: user.id, tokenVersion: 0 } })

    const first = await POST(syncRequest(connection.id, "mock-acc-1"))
    expect(first.status).toBe(200)
    const firstBody = (await first.json()) as { imported: number; skipped: number }
    expect(firstBody.imported).toBeGreaterThan(0)

    const second = await POST(syncRequest(connection.id, "mock-acc-1"))
    expect(second.status).toBe(200)
    const secondBody = (await second.json()) as { imported: number; skipped: number }
    expect(secondBody.imported).toBe(0)
    expect(secondBody.skipped).toBe(firstBody.imported)

    const account = await prisma.account.findFirst({
      where: { organizationId: org.id, externalId: "mock-acc-1" },
    })
    expect(account).not.toBeNull()
    expect(await prisma.account.count({ where: { organizationId: org.id } })).toBe(1)
    expect(await prisma.transaction.count({ where: { accountId: account!.id } })).toBe(firstBody.imported)
  })
})
