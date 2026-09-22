import { NextResponse } from "next/server"
import { withOrg, parseBody } from "@/lib/api"
import { goalSchema } from "@/lib/schemas"
import { prisma } from "@/lib/prisma"

export const GET = withOrg(async ({ orgId }) => {
  return NextResponse.json(await prisma.goal.findMany({
    where: { organizationId: orgId },
    orderBy: { createdAt: "desc" },
  }))
})

export const POST = withOrg(async ({ orgId }, req) => {
  const data = await parseBody(req, goalSchema)
  const goal = await prisma.goal.create({
    data: {
      name: data.name,
      targetAmount: data.targetAmount,
      currentAmount: data.currentAmount ?? 0,
      deadline: data.deadline ?? null,
      type: data.type || "savings",
      organizationId: orgId,
    },
  })
  return NextResponse.json(goal, { status: 201 })
})
