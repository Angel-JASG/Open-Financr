import type { StockDataProvider } from "./providers/base"
import { ManualProvider } from "./providers/manual"
import { YahooProvider } from "./providers/yahoo"
import { FinnhubProvider } from "./providers/finnhub"

export * from "./providers/base"

export function getStockProvider(name: string | null | undefined, apiKey?: string | null): StockDataProvider {
  switch (name) {
    case "finnhub":
      return new FinnhubProvider(apiKey ?? undefined)
    case "manual":
      return new ManualProvider()
    case "yahoo":
    default:
      return new YahooProvider()
  }
}

export const AVAILABLE_PROVIDERS = [
  { id: "yahoo", name: "Yahoo Finance (sin API key)", requiresKey: false },
  { id: "finnhub", name: "Finnhub", requiresKey: true },
  { id: "manual", name: "Manual (sin conexión)", requiresKey: false },
] as const
