import { z } from "zod"
import { fetchJson, num, ProviderUnavailableError, type StockDataProvider, type StockFundamentalYear, type StockProfile, type StockQuote } from "./base"

// Optional provider: the user supplies a Finnhub API key in Settings. It enriches
// quote/profile/valuation; the annual series stays manual unless Yahoo is used.
const BASE = "https://finnhub.io/api/v1"

const quoteSchema = z
  .object({ c: z.number().optional(), pc: z.number().optional(), dp: z.number().optional() })
  .passthrough()

const profileSchema = z
  .object({
    name: z.string().optional(),
    exchange: z.string().optional(),
    finnhubIndustry: z.string().optional(),
    country: z.string().optional(),
    currency: z.string().optional(),
    weburl: z.string().optional(),
    employeeTotal: z.number().optional(),
  })
  .passthrough()

const metricsSchema = z.object({ metric: z.record(z.string(), z.number()).optional() })

export class FinnhubProvider implements StockDataProvider {
  name = "finnhub"

  constructor(private apiKey?: string) {
    if (!apiKey) throw new ProviderUnavailableError("Finnhub requiere una API key (Configuración)")
  }

  private url(path: string, symbol: string) {
    return `${BASE}${path}?symbol=${encodeURIComponent(symbol.toUpperCase())}&token=${encodeURIComponent(this.apiKey!)}`
  }

  async quote(symbol: string): Promise<StockQuote> {
    const data = await fetchJson(this.url("/quote", symbol), quoteSchema)
    if (!data.c) throw new Error(`Sin cotización para ${symbol}`)
    return { symbol: symbol.toUpperCase(), price: num(data.c), currency: "USD", changePct: num(data.dp) }
  }

  async profile(symbol: string): Promise<StockProfile> {
    const [p, m] = await Promise.all([
      fetchJson(this.url("/stock/profile2", symbol), profileSchema),
      fetchJson(
        `${BASE}/stock/metric?symbol=${encodeURIComponent(symbol.toUpperCase())}&metric=all&token=${encodeURIComponent(this.apiKey!)}`,
        metricsSchema,
      ).catch(() => ({ metric: {} as Record<string, number> })),
    ])
    const metric = m.metric ?? {}
    return {
      symbol: symbol.toUpperCase(),
      name: p.name || symbol.toUpperCase(),
      exchange: p.exchange,
      sector: p.finnhubIndustry,
      country: p.country,
      currency: p.currency,
      website: p.weburl,
      employees: p.employeeTotal,
      description: metric.peTTM ? `P/E ${metric.peTTM}` : undefined,
    }
  }

  // ponytail: Finnhub's normalized annual series is a paid endpoint; return [] so
  // refresh keeps the user's manual years. Yahoo is the default source for series.
  async fundamentals(): Promise<StockFundamentalYear[]> {
    return []
  }
}
