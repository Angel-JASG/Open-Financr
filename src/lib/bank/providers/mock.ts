import { BankProvider, BankAccount, BankTransaction } from "./base"

// ponytail: mock provider for development. Simulates a real bank connection without external APIs.
export class MockProvider implements BankProvider {
  name = "mock"

  async connect(institutionId: string): Promise<{ accessToken: string }> {
    const token = `mock_${institutionId}_${Date.now()}_${Math.random().toString(36).slice(2)}`
    return { accessToken: token }
  }

  async getAccounts(_accessToken: string): Promise<BankAccount[]> {
    void _accessToken
    return [
      { id: "mock-acc-1", name: "Cuenta corriente", type: "checking", balance: 45230.5, currency: "MXN", accountNumber: "****1234" },
      { id: "mock-acc-2", name: "Tarjeta de crédito", type: "credit", balance: -3200, currency: "MXN", accountNumber: "****5678" },
    ]
  }

  async getTransactions(_accessToken: string, accountId: string, fromDate?: string, toDate?: string): Promise<BankTransaction[]> {
    void _accessToken
    const txs: BankTransaction[] = []
    const start = fromDate ? new Date(fromDate) : new Date(Date.now() - 30 * 86400000)
    const end = toDate ? new Date(toDate) : new Date()
    const days = Math.ceil((end.getTime() - start.getTime()) / 86400000)
    const descriptions = ["Supermercado", "Nómina", "Netflix", "Uber", "Restaurante", "Gasolina", "Farmacia", "Transferencia"]

    for (let i = 0; i < Math.min(days, 20); i++) {
      const date = new Date(end.getTime() - i * 86400000)
      const isIncome = Math.random() > 0.7
      txs.push({
        id: `mock-tx-${accountId}-${i}`,
        accountId,
        amount: isIncome ? Math.round(Math.random() * 15000 + 5000) : Math.round(Math.random() * 800 + 50),
        description: descriptions[Math.floor(Math.random() * descriptions.length)],
        date: date.toISOString().split("T")[0],
        type: isIncome ? "income" : "expense",
      })
    }
    return txs.sort((a, b) => b.date.localeCompare(a.date))
  }

  async disconnect(_accessToken: string): Promise<void> {
    void _accessToken
    // noop
  }

  async getInstitutions(): Promise<{ id: string; name: string; country: string }[]> {
    return [
      { id: "mock-mx-bbva", name: "BBVA México", country: "MX" },
      { id: "mock-mx-santander", name: "Santander México", country: "MX" },
      { id: "mock-co-bancolombia", name: "Bancolombia", country: "CO" },
      { id: "mock-us-chase", name: "Chase", country: "US" },
      { id: "mock-es-bbva", name: "BBVA España", country: "ES" },
    ]
  }
}
