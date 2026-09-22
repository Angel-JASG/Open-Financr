import { NextResponse } from "next/server"
import { withOrg, parseBody, assertInOrg } from "@/lib/api"
import { importSchema } from "@/lib/schemas"
import { prisma } from "@/lib/prisma"
import { recomputeAccountBalance } from "@/lib/accounts"
import { firstMatchingRule } from "@/lib/category-rules"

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

  // Dedupe against existing transactions in the same date range (and within the payload).
  const times = normalized.map((r) => r.date.getTime())
  const existing = await prisma.transaction.findMany({
    where: { accountId, date: { gte: new Date(Math.min(...times)), lte: new Date(Math.max(...times)) } },
    select: { date: true, amount: true, description: true },
  })
  const key = (d: Date, a: number, desc: string | null) => `${d.toISOString().slice(0, 10)}|${a.toFixed(2)}|${desc ?? ""}`
  const seen = new Set(existing.map((e) => key(e.date, Number(e.amount), e.description)))

  const toCreate = normalized.filter((r) => {
    const k = key(r.date, r.amount, r.description)
    if (seen.has(k)) return false
    seen.add(k)
    return true
  })

  if (toCreate.length > 0) {
    await prisma.transaction.createMany({
      data: toCreate.map((r) => ({ ...r, accountId, organizationId: orgId })),
    })
    await recomputeAccountBalance(accountId)
  }

  return NextResponse.json({ imported: toCreate.length, skipped: normalized.length - toCreate.length })
})
