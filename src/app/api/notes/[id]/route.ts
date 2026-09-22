import { NextResponse } from "next/server"
import { withOrg, parseBody, assertInOrg } from "@/lib/api"
import { noteSchema } from "@/lib/schemas"
import { prisma } from "@/lib/prisma"

export const PUT = withOrg(async ({ orgId }, req, { id }) => {
  const existing = await prisma.note.findFirst({ where: { id, organizationId: orgId } })
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 })

  const data = await parseBody(req, noteSchema.partial())
  await assertInOrg(orgId, { projectId: data.projectId })
  return NextResponse.json(await prisma.note.update({ where: { id }, data }))
})

export const DELETE = withOrg(async ({ orgId }, _req, { id }) => {
  const existing = await prisma.note.findFirst({ where: { id, organizationId: orgId } })
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 })

  await prisma.note.delete({ where: { id } })
  return NextResponse.json({ success: true })
})
