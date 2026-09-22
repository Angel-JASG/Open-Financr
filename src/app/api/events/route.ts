import { NextResponse } from "next/server"
import { withOrg, parseBody, assertInOrg } from "@/lib/api"
import { eventSchema } from "@/lib/schemas"
import { prisma } from "@/lib/prisma"

export const GET = withOrg(async ({ orgId }) => {
  return NextResponse.json(await prisma.event.findMany({ where: { organizationId: orgId }, orderBy: { date: "asc" } }))
})

export const POST = withOrg(async ({ orgId }, req) => {
  const data = await parseBody(req, eventSchema)
  await assertInOrg(orgId, { categoryId: data.categoryId, projectId: data.projectId })
  return NextResponse.json(await prisma.event.create({ data: { ...data, organizationId: orgId } }), { status: 201 })
})
