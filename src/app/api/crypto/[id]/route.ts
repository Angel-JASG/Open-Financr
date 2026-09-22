import { NextResponse } from "next/server"
import { withOrg, parseBody } from "@/lib/api"
import { cryptoSchema } from "@/lib/schemas"
import { prisma } from "@/lib/prisma"

export const PUT = withOrg(async ({ orgId }, req, { id }) => {
  const existing = await prisma.cryptoHolding.findFirst({ where: { id, organizationId: orgId } })
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 })

  const data = await parseBody(req, cryptoSchema.partial())
  return NextResponse.json(await prisma.cryptoHolding.update({ where: { id }, data }))
})

export const DELETE = withOrg(async ({ orgId }, _req, { id }) => {
  const existing = await prisma.cryptoHolding.findFirst({ where: { id, organizationId: orgId } })
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 })

  await prisma.cryptoHolding.delete({ where: { id } })
  return NextResponse.json({ success: true })
})
