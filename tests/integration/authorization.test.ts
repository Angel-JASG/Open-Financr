import { afterAll, beforeEach, describe, expect, it, vi } from "vitest"

const { authMock } = vi.hoisted(() => ({ authMock: vi.fn() }))
vi.mock("@/lib/auth", () => ({ auth: authMock }))

import { prisma } from "@/lib/prisma"
import { authorize } from "@/lib/authorize"
import { resetDb } from "./db"

async function createUserWithRole(role: "owner" | "admin" | "member") {
  const org = await prisma.organization.create({ data: { name: `Org ${role}` } })
  const user = await prisma.user.create({
    data: {
      email: `${role}-${Math.random()}@example.com`,
      password: "not-used",
      activeOrgId: org.id,
      memberships: { create: { organizationId: org.id, role } },
    },
  })
  return { org, user }
}

describe("authorization and organization scoping", () => {
  beforeEach(async () => {
    authMock.mockReset()
    await resetDb()
  })

  afterAll(async () => {
    await prisma.$disconnect()
  })

  it("resolves the active organization and role", async () => {
    const { org, user } = await createUserWithRole("member")
    authMock.mockResolvedValue({ user: { id: user.id, tokenVersion: 0 } })

    const context = await authorize()
    expect(context.orgId).toBe(org.id)
    expect(context.membership.role).toBe("member")
  })

  it("enforces the role hierarchy", async () => {
    const { user } = await createUserWithRole("member")
    authMock.mockResolvedValue({ user: { id: user.id, tokenVersion: 0 } })

    await expect(authorize("admin")).rejects.toThrow("Forbidden")
    await expect(authorize("owner")).rejects.toThrow("Forbidden")
  })

  it("lets an owner perform admin actions", async () => {
    const { user } = await createUserWithRole("owner")
    authMock.mockResolvedValue({ user: { id: user.id, tokenVersion: 0 } })

    await expect(authorize("admin")).resolves.toMatchObject({ membership: { role: "owner" } })
  })

  it("rejects sessions issued before a credential change", async () => {
    const { user } = await createUserWithRole("owner")
    authMock.mockResolvedValue({ user: { id: user.id, tokenVersion: 1 } })

    await expect(authorize()).rejects.toThrow("Unauthorized")
  })

  it("rejects a user whose active organization no longer has a membership", async () => {
    const orgA = await prisma.organization.create({ data: { name: "A" } })
    const orgB = await prisma.organization.create({ data: { name: "B" } })
    const user = await prisma.user.create({
      data: {
        email: `stale-${Math.random()}@example.com`,
        password: "not-used",
        activeOrgId: orgA.id,
        memberships: { create: { organizationId: orgB.id, role: "owner" } },
      },
    })
    authMock.mockResolvedValue({ user: { id: user.id, tokenVersion: 0 } })

    await expect(authorize()).rejects.toThrow("Forbidden")
  })
})
