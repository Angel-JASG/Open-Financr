import { NextResponse } from "next/server"
import { withOrg, parseBody } from "@/lib/api"
import { bankSyncSchema } from "@/lib/schemas"
import { prisma } from "@/lib/prisma"
import { decrypt } from "@/lib/crypto"
import { getBankProvider } from "@/lib/bank"
import { recomputeAccountBalance } from "@/lib/accounts"
import { firstMatchingRule } from "@/lib/category-rules"

export const POST = withOrg(async ({ orgId }, req) => {
  const { connectionId, accountId, fromDate, toDate } = await parseBody(req, bankSyncSchema)

  const connection = await prisma.bankConnection.findFirst({
    where: { id: connectionId, organizationId: orgId },
  })
  if (!connection) return NextResponse.json({ error: "Not found" }, { status: 404 })

  try {
    const provider = getBankProvider(connection.provider)
    const token = decrypt(connection.accessToken)
    const txs = await provider.getTransactions(token, accountId, fromDate, toDate)

    const rules = await prisma.categoryRule.findMany({
      where: { organizationId: orgId },
      select: { pattern: true, categoryId: true },
    })

    // Import transactions into Open Financr
    let imported = 0
    for (const tx of txs) {
      // Avoid duplicates by checking external id in description
      const existing = await prisma.transaction.findFirst({
        where: { organizationId: orgId, description: `[${tx.id}] ${tx.description}` },
      })
      if (existing) continue

      // Find or create a matching account
      let account = await prisma.account.findFirst({
        where: { organizationId: orgId, name: `${connection.institutionName} — ${accountId}` },
      })
      if (!account) {
        account = await prisma.account.create({
          data: {
            name: `${connection.institutionName} — ${accountId}`,
            type: "bank",
            balance: 0,
            currency: "MXN",
            organizationId: orgId,
          },
        })
      }

      await prisma.transaction.create({
        data: {
          type: tx.type,
          amount: tx.amount,
          description: `[${tx.id}] ${tx.description}`,
          date: new Date(tx.date),
          accountId: account.id,
          categoryId: firstMatchingRule(rules, tx.description),
          organizationId: orgId,
        },
      })
      imported++
    }

    if (imported > 0) {
      const account = await prisma.account.findFirst({
        where: { organizationId: orgId, name: `${connection.institutionName} — ${accountId}` },
      })
      if (account) await recomputeAccountBalance(account.id)
    }

    await prisma.bankConnection.update({
      where: { id: connectionId },
      data: { lastSyncAt: new Date(), status: "active" },
    })

    return NextResponse.json({ imported, total: txs.length })
  } catch (e) {
    await prisma.bankConnection.update({ where: { id: connectionId }, data: { status: "error" } })
    console.error("bank sync error:", e)
    return NextResponse.json({ error: "No se pudo sincronizar" }, { status: 502 })
  }
})
