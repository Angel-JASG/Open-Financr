import { NextResponse } from "next/server"
import { withOrg, HttpError } from "@/lib/api"
import { companyUpdateSchema, companyEnvSchema, companySentimentSchema, companyThesisSchema } from "@/lib/schemas"
import { prisma } from "@/lib/prisma"
import { serialize } from "@/lib/serialize"
import { analysisFor } from "@/lib/stocks/report"
import { recomputeValuation } from "@/lib/stocks/server"

const include = { financials: { orderBy: { year: "asc" } }, env: true, sentiment: true, thesis: true, reviews: { orderBy: { date: "desc" }, take: 20 } } as const

async function findOwned(orgId: string, id: string) {
  const company = await prisma.company.findFirst({ where: { id, organizationId: orgId } })
  if (!company) throw new HttpError(404, "Empresa no encontrada")
  return company
}

export const GET = withOrg(async ({ orgId }, _req, { id }) => {
  await findOwned(orgId, id)
  const company = await prisma.company.findUniqueOrThrow({ where: { id }, include })
  return NextResponse.json(serialize({ ...company, analysis: analysisFor(company) }))
})

export const PUT = withOrg(async ({ orgId }, req, { id }) => {
  await findOwned(orgId, id)
  const raw = (await req.json().catch(() => {
    throw new HttpError(400, "JSON inválido")
  })) as Record<string, unknown>

  const data = companyUpdateSchema.parse(raw)
  if (Object.keys(data).length) await prisma.company.update({ where: { id }, data })

  if (raw.env && typeof raw.env === "object") {
    const env = companyEnvSchema.parse(raw.env)
    await prisma.companyEnv.upsert({ where: { companyId: id }, create: { ...env, companyId: id }, update: env })
  }
  if (raw.sentiment && typeof raw.sentiment === "object") {
    const sentiment = companySentimentSchema.parse(raw.sentiment)
    await prisma.companySentiment.upsert({ where: { companyId: id }, create: { ...sentiment, companyId: id }, update: sentiment })
  }
  if (raw.thesis && typeof raw.thesis === "object") {
    const thesis = companyThesisSchema.parse(raw.thesis)
    await prisma.companyThesis.upsert({ where: { companyId: id }, create: { ...thesis, companyId: id }, update: thesis })
  }

  if (raw.env || raw.sentiment) await recomputeValuation(id)
  const company = await prisma.company.findUniqueOrThrow({ where: { id }, include })
  return NextResponse.json(serialize({ ...company, analysis: analysisFor(company) }))
})

export const DELETE = withOrg(async ({ orgId }, _req, { id }) => {
  await findOwned(orgId, id)
  await prisma.company.delete({ where: { id } })
  return NextResponse.json({ success: true })
})
