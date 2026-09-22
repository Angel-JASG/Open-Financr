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

  const n = (v: unknown) => Number(v || 0)
  const balance =
    n(account.initialBalance) + n(income._sum.amount) - n(expense._sum.amount) - n(transferOut._sum.amount) + n(transferIn._sum.amount)

  await client.account.update({ where: { id: accountId }, data: { balance } })
}
