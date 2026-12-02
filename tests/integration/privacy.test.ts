import { afterAll, beforeEach, describe, expect, it, vi } from "vitest"

const { authMock } = vi.hoisted(() => ({ authMock: vi.fn() }))
vi.mock("@/lib/auth", () => ({ auth: authMock }))

import { hash } from "bcryptjs"
import { prisma } from "@/lib/prisma"
import { resetDb } from "./db"
import { DELETE } from "@/app/api/user/route"

function deleteRequest(password: string) {
  return new Request("http://localhost/api/user", {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password }),
  })
}

async function createSoloUser() {
  const org = await prisma.organization.create({ data: { name: "Solo" } })
  const user = await prisma.user.create({
    data: {
      email: `solo-${Math.random()}@example.com`,
      password: await hash("secret123", 10),
      activeOrgId: org.id,
      memberships: { create: { organizationId: org.id, role: "owner" } },
    },
  })
  const account = await prisma.account.create({
    data: { name: "Bank", type: "bank", organizationId: org.id },
  })
  await prisma.transaction.create({
    data: { type: "expense", amount: 10, accountId: account.id, organizationId: org.id },
  })
  return { org, user }
}

describe("DELETE /api/user", () => {
  beforeEach(async () => {
    authMock.mockReset()
    await resetDb()
  })

  afterAll(async () => {
    await prisma.$disconnect()
  })

  it("deletes the user and organizations where they are the only member", async () => {
    const { org, user } = await createSoloUser()
    authMock.mockResolvedValue({ user: { id: user.id, tokenVersion: 0 } })

    const res = await DELETE(deleteRequest("secret123"))
    expect(res.status).toBe(200)

    expect(await prisma.user.findUnique({ where: { id: user.id } })).toBeNull()
    expect(await prisma.organization.findUnique({ where: { id: org.id } })).toBeNull()
    expect(await prisma.transaction.count({ where: { organizationId: org.id } })).toBe(0)
    expect(await prisma.account.count({ where: { organizationId: org.id } })).toBe(0)
  })

  it("refuses without the correct password and keeps the data", async () => {
    const { user } = await createSoloUser()
    authMock.mockResolvedValue({ user: { id: user.id, tokenVersion: 0 } })

    const res = await DELETE(deleteRequest("wrong-password"))
    expect(res.status).toBe(400)
    expect(await prisma.user.findUnique({ where: { id: user.id } })).not.toBeNull()
  })

  it("refuses to delete an organization that still has other members", async () => {
    const { org, user } = await createSoloUser()
    const other = await prisma.user.create({
      data: {
        email: `other-${Math.random()}@example.com`,
        password: "not-used",
        activeOrgId: org.id,
        memberships: { create: { organizationId: org.id, role: "member" } },
      },
    })
    authMock.mockResolvedValue({ user: { id: user.id, tokenVersion: 0 } })

    const res = await DELETE(deleteRequest("secret123"))
    expect(res.status).toBe(409)
    expect(await prisma.user.findUnique({ where: { id: user.id } })).not.toBeNull()
    expect(await prisma.membership.count({ where: { organizationId: org.id } })).toBe(2)
    expect(other.id).toBeTruthy()
  })
})
