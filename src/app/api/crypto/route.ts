import { NextResponse } from "next/server"
import { withOrg, parseBody } from "@/lib/api"
import { cryptoSchema } from "@/lib/schemas"
import { prisma } from "@/lib/prisma"

export const GET = withOrg(async ({ orgId }) => {
  return NextResponse.json(await prisma.cryptoHolding.findMany({ where: { organizationId: orgId }, orderBy: { symbol: "asc" } }))
})

export const POST = withOrg(async ({ orgId }, req) => {
  const data = await parseBody(req, cryptoSchema)
  return NextResponse.json(await prisma.cryptoHolding.create({ data: { ...data, organizationId: orgId } }), { status: 201 })
})
