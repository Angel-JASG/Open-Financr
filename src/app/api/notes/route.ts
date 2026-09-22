import { NextResponse } from "next/server"
import { withOrg, parseBody, assertInOrg } from "@/lib/api"
import { noteSchema } from "@/lib/schemas"
import { prisma } from "@/lib/prisma"

export const GET = withOrg(async ({ orgId }) => {
  return NextResponse.json(await prisma.note.findMany({ where: { organizationId: orgId }, orderBy: { updatedAt: "desc" } }))
})

export const POST = withOrg(async ({ orgId }, req) => {
  const data = await parseBody(req, noteSchema)
  await assertInOrg(orgId, { projectId: data.projectId })
  return NextResponse.json(await prisma.note.create({ data: { ...data, organizationId: orgId } }), { status: 201 })
})
