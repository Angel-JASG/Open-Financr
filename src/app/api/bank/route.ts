import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"

// ponytail: simulated bank connection for demo purposes
// In production, this would connect to real bank APIs (Plaid, Belvo, etc.)
// Disabled when NEXT_PUBLIC_DEMO_MODE is not set

const MOCK_ACCOUNTS = [
  { id: "mock-bbva", bank: "BBVA", name: "Cuenta Débito", type: "checking", balance: 45780.50, currency: "MXN", lastSync: new Date().toISOString() },
  { id: "mock-santander", bank: "Santander", name: "Crédito Oro", type: "credit", balance: -8500, currency: "MXN", lastSync: new Date().toISOString() },
  { id: "mock-banamex", bank: "Banamex", name: "Cuenta nómina", type: "checking", balance: 28000, currency: "MXN", lastSync: new Date().toISOString() },
  { id: "mock-paypal", bank: "PayPal", name: "Cuenta PayPal", type: "digital", balance: 1250.75, currency: "USD", lastSync: new Date().toISOString() },
  { id: "mock-cetes", bank: "CETES Directo", name: "Inversión a 28 días", type: "investment", balance: 25000, currency: "MXN", lastSync: new Date().toISOString() },
]

const MOCK_TRANSACTIONS = [
  { id: "tx1", date: new Date(Date.now() - 86400000).toISOString(), description: "Nómina recibida", amount: 28000, type: "income", bank: "Banamex" },
  { id: "tx2", date: new Date(Date.now() - 172800000).toISOString(), description: "Supermercado", amount: 2350.50, type: "expense", bank: "BBVA" },
  { id: "tx3", date: new Date(Date.now() - 259200000).toISOString(), description: "Pago de renta", amount: 8500, type: "expense", bank: "BBVA" },
  { id: "tx4", date: new Date(Date.now() - 345600000).toISOString(), description: "Cliente freelance", amount: 12000, type: "income", bank: "PayPal" },
  { id: "tx5", date: new Date(Date.now() - 432000000).toISOString(), description: "Netflix mensual", amount: 219, type: "expense", bank: "Santander" },
]

export async function GET() {
  if (process.env.NEXT_PUBLIC_DEMO_MODE !== "true") {
    return NextResponse.json({ error: "Demo mode disabled" }, { status: 404 })
  }

  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  return NextResponse.json({
    accounts: MOCK_ACCOUNTS,
    recentTransactions: MOCK_TRANSACTIONS,
    totalBalance: MOCK_ACCOUNTS.reduce((s, a) => s + a.balance, 0),
  })
}
