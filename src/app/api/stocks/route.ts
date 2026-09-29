import { NextResponse } from "next/server"
import { withOrg, parseBody } from "@/lib/api"
import { companySchema } from "@/lib/schemas"
import { prisma } from "@/lib/prisma"
import { serialize } from "@/lib/serialize"
import { analysisFor } from "@/lib/stocks/report"
import { getOrgProvider, recomputeValuation } from "@/lib/stocks/server"
import { cleanSymbol } from "@/lib/stocks/providers/yahoo"
import type { StockFundamentalYear } from "@/lib/stocks/providers/base"

const include = { financials: { orderBy: { year: "asc" } }, sentiment: true } as const

export const GET = withOrg(async ({ orgId }) => {
  const companies = await prisma.company.findMany({
    where: { organizationId: orgId },
    include,
    orderBy: { ticker: "asc" },
  })
  return NextResponse.json(serialize(companies.map((c) => ({ ...c, analysis: analysisFor(c) }))))
})

export const POST = withOrg(async ({ orgId }, req) => {
  const data = await parseBody(req, companySchema)
  const ticker = cleanSymbol(data.ticker)
  if (!ticker) return NextResponse.json({ error: "Ticker inválido" }, { status: 400 })

  let name = data.name || ""
  let patch: Record<string, unknown> = {
    exchange: data.exchange ?? undefined,
    sector: data.sector ?? undefined,
    country: data.country ?? undefined,
    currency: data.currency ?? undefined,
    website: data.website ?? undefined,
    description: data.description ?? "",
    ceo: data.ceo ?? undefined,
    employees: data.employees ?? undefined,
    moatScore: data.moatScore ?? 0,
    isWatchlist: data.isWatchlist ?? true,
    sectorPe: data.sectorPe ?? undefined,
  }
  let fundamentals: StockFundamentalYear[] = []
  let source = "manual"
  let price: number | undefined

  // Auto-enrich is best-effort: provider failure never blocks creation.
  try {
    const provider = await getOrgProvider(orgId)
    source = provider.name
    const [profile, quote, years] = await Promise.all([
      provider.profile(ticker).catch(() => null),
      provider.quote(ticker).catch(() => null),
      provider.fundamentals(ticker).catch(() => []),
    ])
    if (profile) {
      name = name || profile.name
      patch = { ...patch, exchange: patch.exchange ?? profile.exchange, sector: profile.sector ?? patch.sector, website: patch.website ?? profile.website, description: patch.description || profile.description || "", ceo: patch.ceo ?? profile.ceo, employees: patch.employees ?? profile.employees }
    }
    if (quote) price = quote.price
    fundamentals = years
  } catch {
    // provider not configured / unreachable → manual company
  }
  name = name || ticker

  const company = await prisma.company.create({
    data: {
      ...patch,
      ticker,
      name,
      organizationId: orgId,
      ...(price != null ? { price, lastQuoteAt: new Date() } : {}),
      financials: fundamentals.length
        ? { create: fundamentals.map((f) => ({ ...f, source })) }
        : undefined,
    },
    include,
  })
  if (fundamentals.length) await recomputeValuation(company.id)
  const fresh = fundamentals.length ? await prisma.company.findUnique({ where: { id: company.id }, include }) : company
  return NextResponse.json(serialize({ ...fresh, analysis: analysisFor(fresh!) }), { status: 201 })
})
