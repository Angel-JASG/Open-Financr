import { NextResponse } from "next/server"
import { withOrg, parseBody, assertInOrg } from "@/lib/api"
import { budgetSchema } from "@/lib/schemas"
import { prisma } from "@/lib/prisma"

export const GET = withOrg(async ({ orgId }) => {
  const budgets = await prisma.budget.findMany({
    where: { organizationId: orgId },
    include: { category: true },
  })

  // Calculate actual spending per budget
  const withActual = await Promise.all(budgets.map(async (b) => {
    const actual = await prisma.transaction.aggregate({
      where: {
        organizationId: orgId,
        type: "expense",
        categoryId: b.categoryId,
        date: { gte: new Date(b.year, b.month - 1, 1), lt: new Date(b.year, b.month, 1) },
      },
      _sum: { amount: true },
    })
    return { ...b, amount: b.amount.toString(), actual: Number(actual._sum.amount || 0) }
  }))

  return NextResponse.json(withActual)
})

export const POST = withOrg(async ({ orgId }, req) => {
  const data = await parseBody(req, budgetSchema)
  await assertInOrg(orgId, { categoryId: data.categoryId })
  return NextResponse.json(await prisma.budget.create({ data: { ...data, organizationId: orgId } }), { status: 201 })
})
