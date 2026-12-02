import { z } from "zod"

// ponytail: pluggable stock data source, mirrors src/lib/bank/providers/base.ts.
// Every method is best-effort: callers keep manual data when a provider fails.

export type StockQuote = {
  symbol: string
  price: number
  currency: string
  changePct?: number
  marketCap?: number
  peRatio?: number
  dividendYield?: number
}

export type StockFundamentalYear = {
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
}

export type StockProfile = {
  symbol: string
  name: string
  exchange?: string
  sector?: string
  country?: string
  currency?: string
  website?: string
  description?: string
  ceo?: string
  employees?: number
}

export interface StockDataProvider {
  name: string
  quote(symbol: string): Promise<StockQuote>
  profile(symbol: string): Promise<StockProfile>
  fundamentals(symbol: string): Promise<StockFundamentalYear[]>
}

export class ProviderUnavailableError extends Error {}

export async function fetchJson<S extends z.ZodTypeAny>(
  url: string,
  schema: S,
  headers?: Record<string, string>,
): Promise<z.infer<S>> {
  const res = await fetch(url, {
    headers: { "User-Agent": "Mozilla/5.0 (compatible; OpenFinancr/0.1)", ...headers },
    signal: AbortSignal.timeout(9000),
    next: { revalidate: 300 },
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)

  const json: unknown = await res.json()
  const parsed = schema.safeParse(json)
  if (!parsed.success) {
    throw new ProviderUnavailableError(`Unexpected response from ${new URL(url).host}`)
  }
  return parsed.data
}

export const num = (v: unknown): number => {
  const n = typeof v === "string" ? parseFloat(v) : typeof v === "number" ? v : NaN
  return Number.isFinite(n) ? n : 0
}
