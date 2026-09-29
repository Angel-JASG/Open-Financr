import { fetchJson, num, ProviderUnavailableError, type StockDataProvider, type StockFundamentalYear, type StockProfile, type StockQuote } from "./base"

// Optional provider: the user supplies a Finnhub API key in Settings. It enriches
// quote/profile/valuation; the annual series stays manual unless Yahoo is used.
const BASE = "https://finnhub.io/api/v1"

type Quote = { c?: number; pc?: number; dp?: number }
type Profile = { name?: string; exchange?: string; finnhubIndustry?: string; country?: string; currency?: string; weburl?: string; employeeTotal?: number }
type Metrics = { metric?: Record<string, number> }

export class FinnhubProvider implements StockDataProvider {
  name = "finnhub"

  constructor(private apiKey?: string) {
    if (!apiKey) throw new ProviderUnavailableError("Finnhub requiere una API key (Configuración)")
  }

  private url(path: string, symbol: string) {
    return `${BASE}${path}?symbol=${encodeURIComponent(symbol.toUpperCase())}&token=${encodeURIComponent(this.apiKey!)}`
  }

  async quote(symbol: string): Promise<StockQuote> {
    const data = await fetchJson<Quote>(this.url("/quote", symbol))
    if (!data.c) throw new Error(`Sin cotización para ${symbol}`)
    return { symbol: symbol.toUpperCase(), price: num(data.c), currency: "USD", changePct: num(data.dp) }
  }

  async profile(symbol: string): Promise<StockProfile> {
    const [p, m] = await Promise.all([
      fetchJson<Profile>(this.url("/stock/profile2", symbol)),
      fetchJson<Metrics>(`${BASE}/stock/metric?symbol=${encodeURIComponent(symbol.toUpperCase())}&metric=all&token=${encodeURIComponent(this.apiKey!)}`).catch(() => ({ metric: {} as Record<string, number> })),
    ])
    const metric = (m as Metrics).metric ?? {}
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
