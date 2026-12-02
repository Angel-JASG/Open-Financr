import { z } from "zod"
import { fetchJson, num, type StockDataProvider, type StockFundamentalYear, type StockProfile, type StockQuote } from "./base"

// ponytail: Yahoo's v8 chart and fundamentals-timeseries endpoints work without
// a crumb; quoteSummary (price/summary) returns 401, so ratios are derived here.

const BASE = "https://query1.finance.yahoo.com"
const FUND_TYPES = [
  "annualTotalRevenue", "annualNetIncome", "annualFreeCashFlow", "annualEBITDA",
  "annualTotalDebt", "annualCashAndCashEquivalents", "annualStockholdersEquity",
  "annualCurrentAssets", "annualCurrentLiabilities", "annualDilutedAverageShares",
  "annualCashDividendsPaid",
]

export function cleanSymbol(symbol: string): string {
  return symbol.trim().toUpperCase().replace(/[^A-Z0-9.\-^]/g, "").slice(0, 12)
}

const chartSchema = z.object({
  chart: z
    .object({
      result: z.array(z.object({ meta: z.record(z.string(), z.unknown()) })).optional(),
    })
    .optional(),
})

const searchSchema = z.object({
  quotes: z
    .array(
      z
        .object({
          symbol: z.string().optional(),
          longname: z.string().optional(),
          shortname: z.string().optional(),
          exchDisp: z.string().optional(),
          sector: z.string().optional(),
          industry: z.string().optional(),
        })
        .passthrough(),
    )
    .optional(),
})

const timeseriesSchema = z.object({
  timeseries: z
    .object({
      result: z.array(z.record(z.string(), z.unknown())).optional(),
    })
    .optional(),
})

type TimeseriesPoint = { asOfDate?: string; reportedValue?: { raw?: number } | number }
type TimeseriesResult = { meta?: { type?: string[] }; [key: string]: unknown }

function rawValue(v: TimeseriesPoint["reportedValue"]): number {
  if (v && typeof v === "object") return num(v.raw)
  return num(v)
}

export class YahooProvider implements StockDataProvider {
  name = "yahoo"

  async quote(symbol: string): Promise<StockQuote> {
    const s = cleanSymbol(symbol)
    const data = await fetchJson(`${BASE}/v8/finance/chart/${s}?range=1d&interval=1d`, chartSchema)
    const meta = data.chart?.result?.[0]?.meta
    if (!meta) throw new Error(`Sin cotización para ${s}`)
    const price = num(meta.regularMarketPrice)
    if (!price) throw new Error(`Sin precio para ${s}`)
    return {
      symbol: s,
      price,
      currency: typeof meta.currency === "string" ? meta.currency : "USD",
      changePct: num(meta.regularMarketChangePercent),
    }
  }

  async profile(symbol: string): Promise<StockProfile> {
    const s = cleanSymbol(symbol)
    const data = await fetchJson(`${BASE}/v1/finance/search?q=${s}&quotesCount=1&newsCount=0`, searchSchema)
    const q = data.quotes?.find((x) => x.symbol === s) ?? data.quotes?.[0]
    if (!q) throw new Error(`Sin perfil para ${s}`)
    return {
      symbol: s,
      name: q.longname || q.shortname || s,
      exchange: q.exchDisp,
      sector: q.sector,
      currency: "USD",
      description: q.industry,
    }
  }

  async fundamentals(symbol: string): Promise<StockFundamentalYear[]> {
    const s = cleanSymbol(symbol)
    const now = Math.floor(Date.now() / 1000)
    const from = now - 6 * 365 * 24 * 3600
    const url = `${BASE}/ws/fundamentals-timeseries/v1/finance/timeseries/${s}?symbol=${s}&type=${FUND_TYPES.join(",")}&period1=${from}&period2=${now}`
    const data = await fetchJson(url, timeseriesSchema)
    const results = (data.timeseries?.result ?? []) as TimeseriesResult[]

    const byYear = new Map<number, Partial<StockFundamentalYear>>()
    const assign = (type: string, value: number, year: number) => {
      const row = byYear.get(year) ?? { year }
      row[type as keyof StockFundamentalYear] = value as never
      byYear.set(year, row)
    }
    const FIELD: Record<string, keyof StockFundamentalYear> = {
      annualTotalRevenue: "revenue",
      annualNetIncome: "netIncome",
      annualFreeCashFlow: "fcf",
      annualEBITDA: "ebitda",
      annualTotalDebt: "debt",
      annualCashAndCashEquivalents: "cash",
      annualStockholdersEquity: "equity",
      annualCurrentAssets: "currentAssets",
      annualCurrentLiabilities: "currentLiabilities",
      annualDilutedAverageShares: "shares",
    }

    for (const entry of results) {
      const type = entry.meta?.type?.[0]
      if (!type || !(type in FIELD)) continue
      const points = (entry[type] as TimeseriesPoint[] | undefined) ?? []
      for (const p of points) {
        const year = p.asOfDate ? parseInt(p.asOfDate.slice(0, 4), 10) : NaN
        if (!Number.isFinite(year)) continue
        assign(FIELD[type], rawValue(p.reportedValue), year)
      }
    }

    // cashDividendsPaid is total (negative) → per-share, using that year's shares.
    const divs = results.find((r) => r.meta?.type?.[0] === "annualCashDividendsPaid")
    for (const p of ((divs?.annualCashDividendsPaid as TimeseriesPoint[] | undefined) ?? [])) {
      const year = p.asOfDate ? parseInt(p.asOfDate.slice(0, 4), 10) : NaN
      if (!Number.isFinite(year)) continue
      const row = byYear.get(year)
      if (row?.shares && row.shares > 0) row.dividendPerShare = Math.abs(rawValue(p.reportedValue)) / row.shares
    }

    return [...byYear.values()]
      .map((r) => ({
        year: r.year as number,
        revenue: r.revenue ?? 0,
        netIncome: r.netIncome ?? 0,
        fcf: r.fcf ?? 0,
        ebitda: r.ebitda ?? 0,
        debt: r.debt ?? 0,
        cash: r.cash ?? 0,
        equity: r.equity ?? 0,
        currentAssets: r.currentAssets ?? 0,
        currentLiabilities: r.currentLiabilities ?? 0,
        shares: r.shares ?? 0,
        dividendPerShare: r.dividendPerShare ?? 0,
      }))
      .sort((a, b) => a.year - b.year)
  }
}
