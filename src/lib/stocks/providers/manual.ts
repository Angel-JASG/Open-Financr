import { ProviderUnavailableError, type StockDataProvider, type StockFundamentalYear, type StockProfile, type StockQuote } from "./base"

// Manual: no network. The user types everything; refresh just says so.
export class ManualProvider implements StockDataProvider {
  name = "manual"

  async quote(symbol: string): Promise<StockQuote> {
    throw new ProviderUnavailableError(`El proveedor manual no trae precios (${symbol})`)
  }

  async profile(symbol: string): Promise<StockProfile> {
    throw new ProviderUnavailableError(`El proveedor manual no trae perfil (${symbol})`)
  }

  async fundamentals(symbol: string): Promise<StockFundamentalYear[]> {
    throw new ProviderUnavailableError(`El proveedor manual no trae fundamentales (${symbol})`)
  }
}
