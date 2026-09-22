import { NextResponse } from "next/server"
import { withOrg, parseBody, assertInOrg } from "@/lib/api"
import { categoryRuleSchema } from "@/lib/schemas"
import { prisma } from "@/lib/prisma"

export const GET = withOrg(async ({ orgId }) => {
  return NextResponse.json(await prisma.categoryRule.findMany({
    where: { organizationId: orgId },
    include: { category: { select: { id: true, name: true, color: true } } },
    orderBy: { createdAt: "desc" },
  }))
})

export const POST = withOrg(async ({ orgId }, req) => {
  const data = await parseBody(req, categoryRuleSchema)
  await assertInOrg(orgId, { categoryId: data.categoryId })
  return NextResponse.json(
    await prisma.categoryRule.create({ data: { ...data, organizationId: orgId } }),
    { status: 201 },
  )
})
