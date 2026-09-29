import { analyzeCompany, type FinancialYear, type StockAnalysis } from "./score"

type Decimal = { toString(): string } | number | null | undefined

export type CompanyAnalysisSource = {
  moatScore: number
  peRatio: Decimal
  sectorPe: Decimal
  priceToFcf: Decimal
  financials: {
    year: number
    revenue: Decimal
    netIncome: Decimal
    fcf: Decimal
    ebitda: Decimal
    debt: Decimal
    cash: Decimal
    equity: Decimal
    currentAssets: Decimal
    currentLiabilities: Decimal
    shares: Decimal
    dividendPerShare: Decimal
  }[]
  sentiment?: { analystBuyPct: number | null; hype: number } | null
}

const n = (v: Decimal): number => (v == null ? 0 : Number(v))

/** Build the pure-engine input from a Prisma company row and score it. */
export function analysisFor(company: CompanyAnalysisSource): StockAnalysis {
  const financials: FinancialYear[] = company.financials.map((f) => ({
    year: f.year,
    revenue: n(f.revenue),
    netIncome: n(f.netIncome),
    fcf: n(f.fcf),
    ebitda: n(f.ebitda),
    debt: n(f.debt),
    cash: n(f.cash),
    equity: n(f.equity),
    currentAssets: n(f.currentAssets),
    currentLiabilities: n(f.currentLiabilities),
    shares: n(f.shares),
    dividendPerShare: n(f.dividendPerShare),
  }))

  return analyzeCompany({
    financials,
    moat: company.moatScore,
    valuation: {
      pe: company.peRatio == null ? null : n(company.peRatio),
      sectorPe: company.sectorPe == null ? null : n(company.sectorPe),
      priceToFcf: company.priceToFcf == null ? null : n(company.priceToFcf),
    },
    sentiment: { analystBuyPct: company.sentiment?.analystBuyPct ?? null, hype: company.sentiment?.hype ?? null },
  })
}
