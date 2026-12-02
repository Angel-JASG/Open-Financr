import { NextResponse } from "next/server"
import { withOrg, parseBody, assertInOrg } from "@/lib/api"
import { transactionSchema } from "@/lib/schemas"
import { prisma } from "@/lib/prisma"
import { Prisma } from "@/generated/prisma/client"
import { recomputeAccountBalance } from "@/lib/accounts"
import { matchCategoryRule } from "@/lib/category-rules"

export const GET = withOrg(async ({ orgId }, req) => {
  const url = new URL(req.url)
  const limitParam = url.searchParams.get("limit")
  const cursor = url.searchParams.get("cursor") ?? undefined
  const q = url.searchParams.get("q")?.trim() ?? ""
  const typeParam = url.searchParams.get("type")
  const type = typeParam === "income" || typeParam === "expense" || typeParam === "transfer" ? typeParam : "all"

  const where: Prisma.TransactionWhereInput = { organizationId: orgId }
  if (type !== "all") where.type = type
  if (q) {
    where.OR = [
      { description: { contains: q, mode: "insensitive" } },
      { category: { name: { contains: q, mode: "insensitive" } } },
      { account: { name: { contains: q, mode: "insensitive" } } },
    ]
  }

  const query = {
    where,
    include: { category: true, account: true, project: true, transferAccount: { select: { id: true, name: true } } },
    orderBy: [{ date: "desc" as const }, { id: "desc" as const }],
  }

  // No limit → legacy full list (reports and analytics need every row).
  if (!limitParam) {
    return NextResponse.json(await prisma.transaction.findMany(query))
  }

  const limit = Math.min(Math.max(Number(limitParam) || 100, 1), 500)

  if (cursor) {
    if (cursor.length > 64) return NextResponse.json({ error: "Cursor inválido" }, { status: 400 })
    const exists = await prisma.transaction.findFirst({
      where: { id: cursor, organizationId: orgId },
      select: { id: true },
    })
    if (!exists) return NextResponse.json({ error: "Cursor inválido" }, { status: 400 })
  }

  const [rows, total] = await Promise.all([
    prisma.transaction.findMany({
      ...query,
      take: limit + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    }),
    prisma.transaction.count({ where }),
  ])
  const hasMore = rows.length > limit
  const items = hasMore ? rows.slice(0, limit) : rows

  return NextResponse.json({
    items,
    nextCursor: hasMore ? items[items.length - 1].id : null,
    total,
  })
})

export const POST = withOrg(async ({ orgId }, req) => {
  const data = await parseBody(req, transactionSchema)
  await assertInOrg(orgId, {
    accountId: data.accountId,
    transferAccountId: data.transferAccountId,
    categoryId: data.categoryId,
    projectId: data.projectId,
  })

  const categoryId =
    data.type === "transfer" ? null : data.categoryId || (await matchCategoryRule(orgId, data.description)) || null

  const transaction = await prisma.$transaction(async (tx) => {
    const created = await tx.transaction.create({
      data: {
        type: data.type, amount: data.amount, description: data.description,
        date: data.date ?? new Date(), accountId: data.accountId,
        transferAccountId: data.transferAccountId || null,
        categoryId: categoryId || undefined, projectId: data.projectId || undefined,
        organizationId: orgId, tags: data.tags || [],
      },
      include: { category: true, account: true, project: true },
    })
    await recomputeAccountBalance(data.accountId, tx)
    if (data.transferAccountId) await recomputeAccountBalance(data.transferAccountId, tx)
    return created
  })

  return NextResponse.json(transaction)
})
