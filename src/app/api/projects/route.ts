import { NextResponse } from "next/server"
import { withOrg, parseBody } from "@/lib/api"
import { projectSchema } from "@/lib/schemas"
import { prisma } from "@/lib/prisma"

export const GET = withOrg(async ({ orgId }) => {
  return NextResponse.json(await prisma.project.findMany({
    where: { organizationId: orgId },
    include: { transactions: { select: { type: true, amount: true } } },
  }))
})

export const POST = withOrg(async ({ orgId }, req) => {
  const data = await parseBody(req, projectSchema)
  return NextResponse.json(await prisma.project.create({ data: { ...data, organizationId: orgId } }), { status: 201 })
})
