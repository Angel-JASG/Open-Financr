import { NextResponse } from "next/server"
import { withOrg, parseBody } from "@/lib/api"
import { clientSchema } from "@/lib/schemas"
import { prisma } from "@/lib/prisma"

export const GET = withOrg(async ({ orgId }) => {
  return NextResponse.json(await prisma.client.findMany({ where: { organizationId: orgId }, orderBy: { name: "asc" } }))
})

export const POST = withOrg(async ({ orgId }, req) => {
  const data = await parseBody(req, clientSchema)
  return NextResponse.json(await prisma.client.create({ data: { ...data, organizationId: orgId } }), { status: 201 })
})
