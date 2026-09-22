import { NextResponse } from "next/server"
import { withOrg, parseBody, assertInOrg } from "@/lib/api"
import { taskSchema } from "@/lib/schemas"
import { prisma } from "@/lib/prisma"

export const GET = withOrg(async ({ orgId }) => {
  return NextResponse.json(await prisma.task.findMany({ where: { organizationId: orgId }, orderBy: { createdAt: "desc" } }))
})

export const POST = withOrg(async ({ orgId }, req) => {
  const data = await parseBody(req, taskSchema)
  await assertInOrg(orgId, { projectId: data.projectId })
  return NextResponse.json(await prisma.task.create({ data: { ...data, organizationId: orgId } }), { status: 201 })
})
