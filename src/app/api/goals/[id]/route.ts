import { NextResponse } from "next/server"
import { withOrg, parseBody } from "@/lib/api"
import { goalSchema } from "@/lib/schemas"
import { prisma } from "@/lib/prisma"

export const PUT = withOrg(async ({ orgId }, req, { id }) => {
  const existing = await prisma.goal.findFirst({ where: { id, organizationId: orgId } })
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 })

  const data = await parseBody(req, goalSchema.partial())
  const updated = await prisma.goal.update({ where: { id }, data })
  return NextResponse.json(updated)
})

export const DELETE = withOrg(async ({ orgId }, _req, { id }) => {
  const existing = await prisma.goal.findFirst({ where: { id, organizationId: orgId } })
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 })

  await prisma.goal.delete({ where: { id } })
  return NextResponse.json({ success: true })
})
