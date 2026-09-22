import { NextResponse } from "next/server"
import { withOrg, parseBody } from "@/lib/api"
import { accountSchema } from "@/lib/schemas"
import { prisma } from "@/lib/prisma"

export const GET = withOrg(async ({ orgId }) => {
  return NextResponse.json(await prisma.account.findMany({
    where: { organizationId: orgId },
    include: { _count: { select: { transactions: true } } },
    orderBy: { name: "asc" },
  }))
})

export const POST = withOrg(async ({ orgId }, req) => {
  const data = await parseBody(req, accountSchema)
  return NextResponse.json(await prisma.account.create({
    data: { ...data, initialBalance: data.balance ?? 0, organizationId: orgId },
  }))
})
