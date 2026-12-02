import { NextResponse } from "next/server"
import { withOrg, parseBody } from "@/lib/api"
import { bankSyncSchema } from "@/lib/schemas"
import { prisma } from "@/lib/prisma"
import { decrypt } from "@/lib/crypto"
import { getBankProvider, type BankTransaction } from "@/lib/bank"
import { recomputeAccountBalance } from "@/lib/accounts"
import { firstMatchingRule } from "@/lib/category-rules"

const CHUNK_SIZE = 500

export const POST = withOrg(async ({ orgId }, req) => {
  const { connectionId, accountId, fromDate, toDate } = await parseBody(req, bankSyncSchema)

  const connection = await prisma.bankConnection.findFirst({
    where: { id: connectionId, organizationId: orgId },
  })
  if (!connection) return NextResponse.json({ error: "Not found" }, { status: 404 })

  try {
    const provider = getBankProvider(connection.provider)
    const token = decrypt(connection.accessToken)

    const [txs, rules, org, providerAccounts] = await Promise.all([
      provider.getTransactions(token, accountId, fromDate, toDate),
      prisma.categoryRule.findMany({
        where: { organizationId: orgId },
        select: { pattern: true, categoryId: true },
      }),
      prisma.organization.findUnique({ where: { id: orgId }, select: { currency: true } }),
      provider.getAccounts(token).catch(() => []),
    ])

    if (txs.length === 0) {
      await prisma.bankConnection.update({
        where: { id: connectionId },
        data: { lastSyncAt: new Date(), status: "active" },
      })
      return NextResponse.json({ imported: 0, skipped: 0, total: 0, accounts: 0 })
    }

    for (const tx of txs) {
      if (Number.isNaN(new Date(tx.date).getTime())) {
        throw new Error(`Invalid transaction date from provider: ${tx.date}`)
      }
    }

    // Group by the provider's account id: Plaid returns the whole item, so a
    // single sync can span several accounts.
    const groups = new Map<string, BankTransaction[]>()
    for (const tx of txs) {
      const list = groups.get(tx.accountId) ?? []
      list.push(tx)
      groups.set(tx.accountId, list)
    }

    let imported = 0
    let skipped = 0

    for (const [providerAccountId, list] of groups) {
      const providerAccount = providerAccounts.find((a) => a.id === providerAccountId)
      const accountName =
        providerAccount?.name ?? `${connection.institutionName ?? connection.provider} — ${providerAccountId}`
      const currency = providerAccount?.currency ?? org?.currency ?? "USD"

      // Resolve by the stable provider id, not by a display name that can repeat.
      let account = await prisma.account.findFirst({
        where: { organizationId: orgId, externalId: providerAccountId },
      })
      if (!account) {
        account = await prisma.account.create({
          data: {
            name: accountName,
            type: "bank",
            balance: 0,
            currency,
            externalId: providerAccountId,
            organizationId: orgId,
          },
        })
      }

      const rows = list.map((tx) => ({
        type: tx.type,
        amount: tx.amount,
        description: tx.description,
        date: new Date(tx.date),
        accountId: account.id,
        categoryId: firstMatchingRule(rules, tx.description),
        organizationId: orgId,
        externalId: tx.id,
      }))

      // The unique (organizationId, accountId, externalId) index makes this
      // idempotent even with concurrent syncs.
      const before = await prisma.transaction.count({ where: { accountId: account.id } })
      for (let i = 0; i < rows.length; i += CHUNK_SIZE) {
        await prisma.transaction.createMany({ data: rows.slice(i, i + CHUNK_SIZE), skipDuplicates: true })
      }
      const after = await prisma.transaction.count({ where: { accountId: account.id } })

      imported += after - before
      skipped += rows.length - (after - before)
      await recomputeAccountBalance(account.id)
    }

    await prisma.bankConnection.update({
      where: { id: connectionId },
      data: { lastSyncAt: new Date(), status: "active" },
    })

    return NextResponse.json({ imported, skipped, total: txs.length, accounts: groups.size })
  } catch (e) {
    await prisma.bankConnection
      .update({ where: { id: connectionId }, data: { status: "error" } })
      .catch(() => {})
    console.error("bank sync error:", e)
    return NextResponse.json({ error: "No se pudo sincronizar" }, { status: 502 })
  }
})
