import { NextResponse } from "next/server"
import { withOrg, parseBody, assertInOrg } from "@/lib/api"
import { invoiceSchema } from "@/lib/schemas"
import { prisma } from "@/lib/prisma"

export const GET = withOrg(async ({ orgId }) => {
  return NextResponse.json(await prisma.invoice.findMany({
    where: { organizationId: orgId },
    include: { client: true },
    orderBy: { issuedAt: "desc" },
  }))
})

export const POST = withOrg(async ({ orgId }, req) => {
  const data = await parseBody(req, invoiceSchema)
  await assertInOrg(orgId, { clientId: data.clientId })

  const folio = `F${Date.now().toString(36).toUpperCase()}`
  const iva = data.type === "income" ? data.subtotal * 0.16 : 0
  const total = data.subtotal + iva

  const invoice = await prisma.invoice.create({
    data: {
      type: data.type ?? "income",
      clientId: data.clientId || undefined,
      clientName: data.clientName || "",
      clientRfc: data.clientRfc,
      concept: data.concept,
      subtotal: data.subtotal,
      iva,
      total,
      status: data.status ?? "pending",
      folio,
      organizationId: orgId,
      issuedAt: data.issuedAt ?? new Date(),
      dueAt: data.dueAt ?? undefined,
    },
    include: { client: true },
  })
  return NextResponse.json(invoice, { status: 201 })
})
