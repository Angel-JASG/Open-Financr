import { NextResponse } from "next/server"
import { withOrg, parseBody } from "@/lib/api"
import { bankSyncSchema } from "@/lib/schemas"
import { prisma } from "@/lib/prisma"
import { decrypt } from "@/lib/crypto"
import { getBankProvider } from "@/lib/bank"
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
      return NextResponse.json({ imported: 0, total: 0 })
    }

    const parsed = txs.map((tx) => ({ tx, date: new Date(tx.date) }))
    const invalid = parsed.find((row) => Number.isNaN(row.date.getTime()))
    if (invalid) throw new Error(`Invalid transaction date from provider: ${invalid.tx.date}`)

    let minTime = parsed[0].date.getTime()
    let maxTime = minTime
    for (const row of parsed) {
      const time = row.date.getTime()
      if (time < minTime) minTime = time
      if (time > maxTime) maxTime = time
    }

    const providerAccount = providerAccounts.find((a) => a.id === accountId)
    const accountName =
      providerAccount?.name ?? `${connection.institutionName ?? connection.provider} — ${accountId}`
    const currency = providerAccount?.currency ?? org?.currency ?? "USD"

    let account = await prisma.account.findFirst({ where: { organizationId: orgId, name: accountName } })
    if (!account) {
      account = await prisma.account.create({
        data: { name: accountName, type: "bank", balance: 0, currency, organizationId: orgId },
      })
    }

    // External ids live in the description as "[id] text" until a dedicated
    // column exists. Read the range once and dedupe in memory.
    const existing = await prisma.transaction.findMany({
      where: {
        organizationId: orgId,
        accountId: account.id,
        date: { gte: new Date(minTime), lte: new Date(maxTime) },
      },
      select: { description: true },
    })
    const seen = new Set<string>()
    for (const row of existing) {
      const match = row.description?.match(/^\[([^\]]+)\]/)
      if (match) seen.add(match[1])
    }

    const data = parsed
      .filter((row) => !seen.has(row.tx.id))
      .map((row) => ({
        type: row.tx.type,
        amount: row.tx.amount,
        description: `[${row.tx.id}] ${row.tx.description}`,
        date: row.date,
        accountId: account.id,
        categoryId: firstMatchingRule(rules, row.tx.description),
        organizationId: orgId,
      }))

    for (let i = 0; i < data.length; i += CHUNK_SIZE) {
      await prisma.transaction.createMany({ data: data.slice(i, i + CHUNK_SIZE) })
    }

    if (data.length > 0) await recomputeAccountBalance(account.id)

    await prisma.bankConnection.update({
      where: { id: connectionId },
      data: { lastSyncAt: new Date(), status: "active" },
    })

    return NextResponse.json({ imported: data.length, total: txs.length })
  } catch (e) {
    await prisma.bankConnection
      .update({ where: { id: connectionId }, data: { status: "error" } })
      .catch(() => {})
    console.error("bank sync error:", e)
    return NextResponse.json({ error: "No se pudo sincronizar" }, { status: 502 })
  }
})
