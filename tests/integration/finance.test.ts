import { afterAll, beforeEach, describe, expect, it } from "vitest"
import { prisma } from "@/lib/prisma"
import { recomputeAccountBalance } from "@/lib/accounts"
import { resetDb } from "./db"

describe("account balance invariants", () => {
  beforeEach(resetDb)
  afterAll(async () => {
    await prisma.$disconnect()
  })

  it("derives the balance from the opening balance and transactions", async () => {
    const org = await prisma.organization.create({ data: { name: "Test" } })
    const account = await prisma.account.create({
      data: { name: "Bank", type: "bank", initialBalance: 1000, balance: 1000, organizationId: org.id },
    })
    const other = await prisma.account.create({
      data: { name: "Other", type: "bank", organizationId: org.id },
    })

    await prisma.transaction.createMany({
      data: [
        { type: "income", amount: 250.5, accountId: account.id, organizationId: org.id },
        { type: "expense", amount: 100.25, accountId: account.id, organizationId: org.id },
        { type: "transfer", amount: 50, accountId: account.id, transferAccountId: other.id, organizationId: org.id },
      ],
    })

    await recomputeAccountBalance(account.id)
    await recomputeAccountBalance(other.id)

    const [source, destination] = await Promise.all([
      prisma.account.findUniqueOrThrow({ where: { id: account.id } }),
      prisma.account.findUniqueOrThrow({ where: { id: other.id } }),
    ])

    expect(Number(source.balance)).toBeCloseTo(1100.25, 2)
    expect(Number(destination.balance)).toBeCloseTo(50, 2)
  })

  it("keeps cents exact across many operations", async () => {
    const org = await prisma.organization.create({ data: { name: "Cents" } })
    const account = await prisma.account.create({
      data: { name: "Wallet", type: "cash", organizationId: org.id },
    })

    await prisma.transaction.createMany({
      data: Array.from({ length: 100 }, () => ({
        type: "expense" as const,
        amount: 0.1,
        accountId: account.id,
        organizationId: org.id,
      })),
    })

    await recomputeAccountBalance(account.id)
    const updated = await prisma.account.findUniqueOrThrow({ where: { id: account.id } })

    // 100 × 0.10 must be exactly -10.00, not -9.999999999999998.
    expect(Number(updated.balance)).toBe(-10)
  })

  it("only counts transactions from the same account", async () => {
    const org = await prisma.organization.create({ data: { name: "Scope" } })
    const a = await prisma.account.create({ data: { name: "A", type: "bank", organizationId: org.id } })
    const b = await prisma.account.create({ data: { name: "B", type: "bank", organizationId: org.id } })

    await prisma.transaction.create({
      data: { type: "income", amount: 999, accountId: b.id, organizationId: org.id },
    })

    await recomputeAccountBalance(a.id)
    const updated = await prisma.account.findUniqueOrThrow({ where: { id: a.id } })
    expect(Number(updated.balance)).toBe(0)
  })
})
