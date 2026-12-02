import { prisma } from "./prisma"
import { Prisma } from "@/generated/prisma/client"

type Client = Prisma.TransactionClient

/**
 * Recompute an account's cached balance from its opening balance plus its
 * transactions. Single source of truth: call this after any transaction write
 * instead of mutating `balance` by hand. Transfers move money out of `accountId`
 * and into `transferAccountId`.
 */
export async function recomputeAccountBalance(accountId: string, client: Client = prisma) {
  const account = await client.account.findUnique({ where: { id: accountId }, select: { initialBalance: true } })
  if (!account) return

  const [income, expense, transferOut, transferIn] = await Promise.all([
    client.transaction.aggregate({ where: { accountId, type: "income" }, _sum: { amount: true } }),
    client.transaction.aggregate({ where: { accountId, type: "expense" }, _sum: { amount: true } }),
    client.transaction.aggregate({ where: { accountId, type: "transfer" }, _sum: { amount: true } }),
    client.transaction.aggregate({ where: { transferAccountId: accountId, type: "transfer" }, _sum: { amount: true } }),
  ])

  // Decimal arithmetic: money never goes through IEEE-754 floats.
  const zero = new Prisma.Decimal(0)
  const balance = new Prisma.Decimal(account.initialBalance)
    .add(income._sum.amount ?? zero)
    .sub(expense._sum.amount ?? zero)
    .sub(transferOut._sum.amount ?? zero)
    .add(transferIn._sum.amount ?? zero)

  await client.account.update({ where: { id: accountId }, data: { balance } })
}
