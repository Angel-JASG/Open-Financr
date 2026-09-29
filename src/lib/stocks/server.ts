import { prisma } from "@/lib/prisma"
import { decrypt } from "@/lib/crypto"
import { getStockProvider, type StockDataProvider } from "./index"

/** Resolve the org's configured provider, decrypting a key-based provider. */
export async function getOrgProvider(orgId: string): Promise<StockDataProvider> {
  const org = await prisma.organization.findUnique({
    where: { id: orgId },
    select: { stockProvider: true, stockProviderKey: true },
  })
  let apiKey: string | undefined
  if (org?.stockProviderKey) {
    try {
      apiKey = decrypt(org.stockProviderKey)
    } catch {
      apiKey = undefined
    }
  }
  return getStockProvider(org?.stockProvider, apiKey)
}

const n = (v: unknown): number | null => {
  if (v == null) return null
  const x = Number(v)
  return Number.isFinite(x) ? x : null
}

/** Derive P/E and P/FCF from the latest year + last price. Keeps manual values when unavailable. */
export async function recomputeValuation(companyId: string): Promise<void> {
  const c = await prisma.company.findUnique({
    where: { id: companyId },
    include: { financials: { orderBy: { year: "asc" } } },
  })
  if (!c) return
  const latest = c.financials[c.financials.length - 1]
  const price = n(c.price)
  let pe = n(c.peRatio)
  let priceToFcf = n(c.priceToFcf)
  if (latest && price) {
    const netIncome = n(latest.netIncome) ?? 0
    const shares = n(latest.shares) ?? 0
    const fcf = n(latest.fcf) ?? 0
    if (shares > 0 && netIncome > 0) pe = (price * shares) / netIncome
    if (shares > 0 && fcf > 0) priceToFcf = (price * shares) / fcf
  }
  await prisma.company.update({ where: { id: companyId }, data: { peRatio: pe, priceToFcf } })
}

/** Pull quote/profile/fundamentals from the org's provider and persist them. */
export async function refreshCompany(orgId: string, id: string): Promise<{ notes: string[] }> {
  const company = await prisma.company.findFirst({ where: { id, organizationId: orgId } })
  if (!company) throw new Error("Empresa no encontrada")

  const provider = await getOrgProvider(orgId)
  const notes: string[] = []
  const ticker = company.ticker

  try {
    const quote = await provider.quote(ticker)
    await prisma.company.update({ where: { id }, data: { price: quote.price, lastQuoteAt: new Date() } })
  } catch (e) {
    notes.push(`cotización: ${e instanceof Error ? e.message : "sin datos"}`)
  }

  try {
    const profile = await provider.profile(ticker)
    await prisma.company.update({
      where: { id },
      data: {
        exchange: company.exchange ?? profile.exchange,
        sector: company.sector ?? profile.sector,
        website: company.website ?? profile.website,
        description: company.description || profile.description || "",
        ceo: company.ceo ?? profile.ceo,
        employees: company.employees ?? profile.employees,
      },
    })
  } catch {
    // profile is optional enrichment
  }

  try {
    const years = await provider.fundamentals(ticker)
    for (const f of years) {
      await prisma.companyFinancial.upsert({
        where: { companyId_year: { companyId: id, year: f.year } },
        create: { ...f, companyId: id, source: provider.name },
        update: { ...f, source: provider.name },
      })
    }
    if (years.length === 0) notes.push("fundamentales: el proveedor no devolvió serie anual")
  } catch (e) {
    notes.push(`fundamentales: ${e instanceof Error ? e.message : "sin datos"}`)
  }

  await recomputeValuation(id)
  return { notes }
}

