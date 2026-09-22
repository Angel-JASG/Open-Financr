import { NextResponse } from "next/server"
import { withOrg, parseBody } from "@/lib/api"
import { invoiceUpdateSchema } from "@/lib/schemas"
import { prisma } from "@/lib/prisma"

export const DELETE = withOrg(async ({ orgId }, _req, { id }) => {
  const existing = await prisma.invoice.findFirst({ where: { id, organizationId: orgId } })
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 })
  await prisma.invoice.delete({ where: { id } })
  return NextResponse.json({ success: true })
})

export const PUT = withOrg(async ({ orgId }, req, { id }) => {
  const existing = await prisma.invoice.findFirst({ where: { id, organizationId: orgId } })
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 })

  const data = await parseBody(req, invoiceUpdateSchema)
  const patch: Record<string, unknown> = { ...data }
  if (data.subtotal !== undefined) {
    const iva = existing.type === "income" ? data.subtotal * 0.16 : 0
    patch.iva = iva
    patch.total = data.subtotal + iva
  }
  return NextResponse.json(await prisma.invoice.update({ where: { id }, data: patch }))
})
