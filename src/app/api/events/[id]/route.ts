import { NextResponse } from "next/server"
import { withOrg, parseBody, assertInOrg } from "@/lib/api"
import { eventSchema } from "@/lib/schemas"
import { prisma } from "@/lib/prisma"

export const PUT = withOrg(async ({ orgId }, req, { id }) => {
  const existing = await prisma.event.findFirst({ where: { id, organizationId: orgId } })
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 })

  const data = await parseBody(req, eventSchema.partial())
  await assertInOrg(orgId, { categoryId: data.categoryId, projectId: data.projectId })
  return NextResponse.json(await prisma.event.update({ where: { id }, data }))
})

export const DELETE = withOrg(async ({ orgId }, _req, { id }) => {
  const existing = await prisma.event.findFirst({ where: { id, organizationId: orgId } })
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 })

  await prisma.event.delete({ where: { id } })
  return NextResponse.json({ success: true })
})
