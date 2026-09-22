import { NextResponse } from "next/server"
import { withOrg, parseBody } from "@/lib/api"
import { taxTemplateSchema } from "@/lib/schemas"
import { prisma } from "@/lib/prisma"
import { Prisma } from "@/generated/prisma/client"

export const PUT = withOrg(async ({ orgId }, req, { id }) => {
  const existing = await prisma.taxTemplate.findFirst({ where: { id, organizationId: orgId } })
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 })

  const { config, ...rest } = await parseBody(req, taxTemplateSchema.partial())
  const patch = config !== undefined ? { ...rest, config: config as Prisma.InputJsonValue } : rest
  return NextResponse.json(await prisma.taxTemplate.update({ where: { id }, data: patch }))
})

export const DELETE = withOrg(async ({ orgId }, _req, { id }) => {
  const existing = await prisma.taxTemplate.findFirst({ where: { id, organizationId: orgId } })
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 })

  await prisma.taxTemplate.delete({ where: { id } })
  return NextResponse.json({ success: true })
})
