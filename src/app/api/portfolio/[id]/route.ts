import { NextResponse } from "next/server"
import { withOrg, parseBody, assertInOrg, HttpError } from "@/lib/api"
import { stockPositionSchema } from "@/lib/schemas"
import { prisma } from "@/lib/prisma"
import { serialize } from "@/lib/serialize"

const include = { company: { select: { ticker: true, name: true, price: true, currency: true } }, account: { select: { name: true } } } as const

export const PUT = withOrg(async ({ orgId }, req, { id }) => {
  const existing = await prisma.stockPosition.findFirst({ where: { id, organizationId: orgId } })
  if (!existing) throw new HttpError(404, "Posición no encontrada")
  const data = await parseBody(req, stockPositionSchema.partial())
  await assertInOrg(orgId, { accountId: data.accountId })
  const position = await prisma.stockPosition.update({ where: { id }, data, include })
  return NextResponse.json(serialize(position))
})

export const DELETE = withOrg(async ({ orgId }, _req, { id }) => {
  const existing = await prisma.stockPosition.findFirst({ where: { id, organizationId: orgId } })
  if (!existing) throw new HttpError(404, "Posición no encontrada")
  await prisma.stockPosition.delete({ where: { id } })
  return NextResponse.json({ success: true })
})
