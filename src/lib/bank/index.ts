import { BankProvider } from "./providers/base"
import { MockProvider } from "./providers/mock"
import { BelvoProvider } from "./providers/belvo"
import { PlaidProvider } from "./providers/plaid"

export * from "./providers/base"

export function getBankProvider(name: string): BankProvider {
  switch (name) {
    case "belvo":
      return new BelvoProvider()
    case "plaid":
      return new PlaidProvider()
    case "mock":
      return new MockProvider()
    default:
      throw new Error(`Unknown provider: ${name}`)
  }
}

export const AVAILABLE_PROVIDERS = [
  { id: "mock", name: "Modo desarrollo (simulado)", countries: ["*"] },
  { id: "belvo", name: "Belvo (LATAM)", countries: ["MX", "CO", "BR", "AR", "CL", "PE"] },
  { id: "plaid", name: "Plaid (US, CA, UK, EU)", countries: ["US", "CA", "GB", "ES", "FR", "DE"] },
]
