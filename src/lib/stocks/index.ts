import type { StockDataProvider } from "./providers/base"
import { ManualProvider } from "./providers/manual"
import { YahooProvider } from "./providers/yahoo"
import { FinnhubProvider } from "./providers/finnhub"

export * from "./providers/base"

export function getStockProvider(name: string | null | undefined, apiKey?: string | null): StockDataProvider {
  switch (name) {
    case "finnhub":
      return new FinnhubProvider(apiKey ?? undefined)
    case "yahoo":
      return new YahooProvider()
    case "manual":
    default:
      // Manual is the safe default: Yahoo's terms do not allow automated access,
      // so it must be enabled explicitly by the operator.
      return new ManualProvider()
  }
}

export const AVAILABLE_PROVIDERS = [
  { id: "yahoo", name: "Yahoo Finance (sin API key)", requiresKey: false },
  { id: "finnhub", name: "Finnhub", requiresKey: true },
  { id: "manual", name: "Manual (sin conexión)", requiresKey: false },
] as const
