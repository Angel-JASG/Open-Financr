import { NextResponse } from "next/server"
import { withOrg, parseBody, assertInOrg } from "@/lib/api"
import { transactionSchema } from "@/lib/schemas"
import { prisma } from "@/lib/prisma"
import { recomputeAccountBalance } from "@/lib/accounts"
import { matchCategoryRule } from "@/lib/category-rules"

export const GET = withOrg(async ({ orgId }) => {
  return NextResponse.json(await prisma.transaction.findMany({
    where: { organizationId: orgId },
    include: { category: true, account: true, project: true, transferAccount: { select: { id: true, name: true } } },
    orderBy: { date: "desc" },
  }))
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
