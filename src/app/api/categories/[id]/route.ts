import { NextResponse } from "next/server"
import { withOrg, parseBody, assertInOrg } from "@/lib/api"
import { categorySchema } from "@/lib/schemas"
import { prisma } from "@/lib/prisma"

export const PUT = withOrg(async ({ orgId }, req, { id }) => {
  const existing = await prisma.category.findFirst({ where: { id, organizationId: orgId } })
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 })

  const data = await parseBody(req, categorySchema.partial())
  if (data.parentId) await assertInOrg(orgId, { categoryId: data.parentId })

  return NextResponse.json(await prisma.category.update({ where: { id }, data }))
})

export const DELETE = withOrg(async ({ orgId }, _req, { id }) => {
  const existing = await prisma.category.findFirst({ where: { id, organizationId: orgId } })
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 })

  await prisma.category.delete({ where: { id } })
  return NextResponse.json({ success: true })
})
