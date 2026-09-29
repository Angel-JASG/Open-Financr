import type { StockAnalysis } from "./score"

export type Verdict = StockAnalysis["verdict"]

export type CompanyFinancialRow = {
  id: string
  year: number
  revenue: number
  netIncome: number
  fcf: number
  ebitda: number
  debt: number
  cash: number
  equity: number
  currentAssets: number
  currentLiabilities: number
  shares: number
  dividendPerShare: number
  source: string
}

export type CompanyEnvRow = {
  competitors: string | null
  marketShare: number | null
  dependence: string | null
  regulationRisk: number
  keyInvestors: string | null
  notes: string | null
}

export type CompanySentimentRow = {
  glassdoor: number | null
  productScore: number | null
  analystBuyPct: number | null
  targetPrice: number | null
  hype: number
  shortInterest: number | null
  notes: string | null
}

export type CompanyThesisRow = {
  thesis: string
  risks: string[]
  invalidation: string | null
  fairPrice: number | null
  entryPrice: number | null
  stopLoss: number | null
  takeProfit: number | null
  positionPct: number | null
  decision: string
  nextReviewAt: string | null
}

export type CompanyReviewRow = {
  id: string
  date: string
  summary: string
  action: string
}

export type CompanyRow = {
  id: string
  ticker: string
  name: string
  exchange: string | null
  sector: string | null
  country: string
  currency: string
  website: string | null
  description: string
  ceo: string | null
  employees: number | null
  moatScore: number
  isWatchlist: boolean
  price: number | null
  peRatio: number | null
  sectorPe: number | null
  priceToFcf: number | null
  lastQuoteAt: string | null
  analysis: StockAnalysis
  financials?: CompanyFinancialRow[]
  env?: CompanyEnvRow | null
  sentiment?: CompanySentimentRow | null
  thesis?: CompanyThesisRow | null
  reviews?: CompanyReviewRow[]
}

export type PositionRow = {
  id: string
  shares: number
  purchasePrice: number
  purchaseCurrency: string
  notes: string | null
  company: { ticker: string; name: string; price: number | null; currency: string }
  account: { name: string } | null
}
