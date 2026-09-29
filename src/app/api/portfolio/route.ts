import { NextResponse } from "next/server"
import { withOrg, parseBody, assertInOrg, HttpError } from "@/lib/api"
import { stockPositionSchema } from "@/lib/schemas"
import { prisma } from "@/lib/prisma"
import { serialize } from "@/lib/serialize"

const include = { company: { select: { ticker: true, name: true, price: true, currency: true } }, account: { select: { name: true } } } as const

export const GET = withOrg(async ({ orgId }) => {
  const positions = await prisma.stockPosition.findMany({
    where: { organizationId: orgId },
    include,
    orderBy: { createdAt: "desc" },
  })
  return NextResponse.json(serialize(positions))
})

export const POST = withOrg(async ({ orgId }, req) => {
  const data = await parseBody(req, stockPositionSchema)
  const company = await prisma.company.findFirst({ where: { id: data.companyId, organizationId: orgId }, select: { id: true } })
  if (!company) throw new HttpError(404, "Empresa no encontrada")
  await assertInOrg(orgId, { accountId: data.accountId })
  const position = await prisma.stockPosition.create({
    data: { ...data, purchaseCurrency: data.purchaseCurrency ?? "USD", organizationId: orgId },
    include,
  })
  return NextResponse.json(serialize(position), { status: 201 })
})
