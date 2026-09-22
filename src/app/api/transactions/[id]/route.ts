import { NextResponse } from "next/server"
import { withOrg, parseBody, assertInOrg } from "@/lib/api"
import { transactionSchema } from "@/lib/schemas"
import { prisma } from "@/lib/prisma"
import { recomputeAccountBalance } from "@/lib/accounts"

export const PUT = withOrg(async ({ orgId }, req, { id }) => {
  const data = await parseBody(req, transactionSchema)

  const existing = await prisma.transaction.findFirst({ where: { id, organizationId: orgId } })
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 })

  await assertInOrg(orgId, {
    accountId: data.accountId,
    transferAccountId: data.transferAccountId,
    categoryId: data.categoryId,
    projectId: data.projectId,
  })

  const transaction = await prisma.$transaction(async (tx) => {
    const updated = await tx.transaction.update({
      where: { id },
      data: {
        type: data.type, amount: data.amount, description: data.description,
        date: data.date ?? existing.date, accountId: data.accountId,
        transferAccountId: data.transferAccountId || null,
        categoryId: data.categoryId || null, projectId: data.projectId || null,
        tags: data.tags || [],
      },
      include: { category: true, account: true, project: true },
    })

    const affected = new Set(
      [existing.accountId, existing.transferAccountId, data.accountId, data.transferAccountId].filter(
        (v): v is string => !!v,
      ),
    )
    for (const accountId of affected) await recomputeAccountBalance(accountId, tx)
    return updated
  })

  return NextResponse.json(transaction)
})

export const DELETE = withOrg(async ({ orgId }, _req, { id }) => {
  const existing = await prisma.transaction.findFirst({ where: { id, organizationId: orgId } })
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 })

  await prisma.$transaction(async (tx) => {
    await tx.transaction.delete({ where: { id } })
    await recomputeAccountBalance(existing.accountId, tx)
    if (existing.transferAccountId) await recomputeAccountBalance(existing.transferAccountId, tx)
  })

  return NextResponse.json({ success: true })
})
