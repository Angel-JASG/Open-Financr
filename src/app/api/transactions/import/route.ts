import { NextResponse } from "next/server"
import { withOrg, parseBody, assertInOrg } from "@/lib/api"
import { importSchema } from "@/lib/schemas"
import { prisma } from "@/lib/prisma"
import { recomputeAccountBalance } from "@/lib/accounts"
import { firstMatchingRule } from "@/lib/category-rules"
import { keepUnseenRows } from "@/lib/csv"

export const POST = withOrg(async ({ orgId }, req) => {
  const { accountId, rows, defaultType = "auto" } = await parseBody(req, importSchema)
  await assertInOrg(orgId, { accountId })

  const rules = await prisma.categoryRule.findMany({
    where: { organizationId: orgId },
    select: { pattern: true, categoryId: true },
  })

  const normalized = rows.map((r) => ({
    date: r.date,
    amount: Math.abs(r.amount),
    description: r.description ?? null,
    type: defaultType === "auto" ? (r.amount < 0 ? "expense" : "income") : defaultType,
    categoryId: firstMatchingRule(rules, r.description) ?? null,
  }))

  // Dedupe against stored transactions, allowing legitimate duplicates in the payload.
  if (normalized.length === 0) return NextResponse.json({ imported: 0, skipped: 0 })

  let minTime = normalized[0].date.getTime()
  let maxTime = minTime
  for (const row of normalized) {
    const time = row.date.getTime()
    if (time < minTime) minTime = time
    if (time > maxTime) maxTime = time
  }

  const existing = await prisma.transaction.findMany({
    where: { accountId, date: { gte: new Date(minTime), lte: new Date(maxTime) } },
    select: { date: true, amount: true, description: true },
  })

  const toCreate = keepUnseenRows(
    normalized,
    existing.map((e) => ({ date: e.date, amount: Number(e.amount), description: e.description })),
  )

  if (toCreate.length > 0) {
    await prisma.transaction.createMany({
      data: toCreate.map((r) => ({ ...r, accountId, organizationId: orgId })),
    })
    await recomputeAccountBalance(accountId)
  }

  return NextResponse.json({ imported: toCreate.length, skipped: normalized.length - toCreate.length })
})
