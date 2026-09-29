import { NextResponse } from "next/server"
import { withOrg, parseBody, HttpError } from "@/lib/api"
import { companyFinancialSchema } from "@/lib/schemas"
import { prisma } from "@/lib/prisma"
import { serialize } from "@/lib/serialize"
import { recomputeValuation } from "@/lib/stocks/server"

async function findOwned(orgId: string, id: string) {
  const company = await prisma.company.findFirst({ where: { id, organizationId: orgId } })
  if (!company) throw new HttpError(404, "Empresa no encontrada")
}

export const PUT = withOrg(async ({ orgId }, req, { id }) => {
  await findOwned(orgId, id)
  const data = await parseBody(req, companyFinancialSchema)
  const row = await prisma.companyFinancial.upsert({
    where: { companyId_year: { companyId: id, year: data.year } },
    create: { ...data, companyId: id, source: "manual" },
    update: { ...data, source: "manual" },
  })
  await recomputeValuation(id)
  return NextResponse.json(serialize(row))
})

export const DELETE = withOrg(async ({ orgId }, req, { id }) => {
  await findOwned(orgId, id)
  const year = Number(new URL(req.url).searchParams.get("year"))
  if (!Number.isFinite(year)) return NextResponse.json({ error: "Año inválido" }, { status: 400 })
  await prisma.companyFinancial.deleteMany({ where: { companyId: id, year } })
  await recomputeValuation(id)
  return NextResponse.json({ success: true })
})
