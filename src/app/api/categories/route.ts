import { NextResponse } from "next/server"
import { withOrg, parseBody } from "@/lib/api"
import { categorySchema } from "@/lib/schemas"
import { prisma } from "@/lib/prisma"

export const GET = withOrg(async ({ orgId }) => {
  return NextResponse.json(await prisma.category.findMany({ where: { organizationId: orgId }, orderBy: { name: "asc" } }))
})

export const POST = withOrg(async ({ orgId }, req) => {
  const data = await parseBody(req, categorySchema)
  return NextResponse.json(await prisma.category.create({ data: { ...data, organizationId: orgId } }))
})
