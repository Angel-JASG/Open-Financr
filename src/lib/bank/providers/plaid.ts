import { z } from "zod"
import { BankProvider, BankAccount, BankTransaction } from "./base"

// ponytail: Plaid provider for US, CA, UK, EU.
// To activate: set PLAID_CLIENT_ID, PLAID_SECRET, and PLAID_ENV env vars.
// Docs: https://plaid.com/docs

const PLAID_BASE: Record<string, string> = {
  sandbox: "https://sandbox.plaid.com",
  development: "https://development.plaid.com",
  production: "https://production.plaid.com",
}

const exchangeSchema = z.object({ access_token: z.string(), item_id: z.string().optional() })

const accountSchema = z.object({
  account_id: z.string(),
  name: z.string(),
  type: z.string(),
  balances: z
    .object({
      current: z.number().nullable().optional(),
      iso_currency_code: z.string().nullable().optional(),
    })
    .optional(),
  mask: z.string().nullable().optional(),
})
const accountsSchema = z.object({ accounts: z.array(accountSchema) })

const transactionSchema = z.object({
  transaction_id: z.string(),
  account_id: z.string(),
  amount: z.number(),
  name: z.string(),
  date: z.string(),
  category: z.array(z.string()).nullable().optional(),
})
const transactionsSchema = z.object({ transactions: z.array(transactionSchema) })

const institutionsSchema = z.object({
  institutions: z.array(
    z.object({
      institution_id: z.string(),
      name: z.string(),
      country_codes: z.array(z.string()).optional(),
    }),
  ),
})

const removeSchema = z.object({ removed: z.boolean().optional() }).passthrough()

export class PlaidProvider implements BankProvider {
  name = "plaid"

  private baseUrl() {
    const env = process.env.PLAID_ENV || "sandbox"
    return PLAID_BASE[env] || PLAID_BASE.sandbox
  }

  private async post<S extends z.ZodTypeAny>(path: string, body: object, schema: S): Promise<z.infer<S>> {
    const clientId = process.env.PLAID_CLIENT_ID
    const secret = process.env.PLAID_SECRET
    if (!clientId || !secret) throw new Error("Plaid credentials not configured")

    const res = await fetch(`${this.baseUrl()}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ client_id: clientId, secret, ...body }),
    })
    if (!res.ok) throw new Error(`Plaid ${path} failed: ${res.status}`)

    const json: unknown = await res.json()
    const parsed = schema.safeParse(json)
    if (!parsed.success) throw new Error(`Plaid ${path} returned an unexpected payload`)
    return parsed.data
  }

  async connect(institutionId: string, params?: Record<string, string>): Promise<{ accessToken: string; refreshToken?: string }> {
    // In production, this would exchange a public_token from Plaid Link frontend
    // Here we simulate the exchange for backend completion
    if (!params?.public_token) throw new Error("public_token required from Plaid Link")
    const data = await this.post("/item/public_token/exchange", { public_token: params.public_token }, exchangeSchema)
    return { accessToken: data.access_token, refreshToken: data.item_id }
  }

  async getAccounts(accessToken: string): Promise<BankAccount[]> {
    const data = await this.post("/accounts/get", { access_token: accessToken }, accountsSchema)
    return data.accounts.map((a) => ({
      id: a.account_id,
      name: a.name,
      type: a.type,
      balance: a.balances?.current ?? 0,
      currency: a.balances?.iso_currency_code ?? "USD",
      accountNumber: a.mask ? `****${a.mask}` : undefined,
    }))
  }

  async getTransactions(accessToken: string, _accountId: string, fromDate?: string, toDate?: string): Promise<BankTransaction[]> {
    const start = fromDate || new Date(Date.now() - 30 * 86400000).toISOString().split("T")[0]
    const end = toDate || new Date().toISOString().split("T")[0]
    const data = await this.post(
      "/transactions/get",
      { access_token: accessToken, start_date: start, end_date: end },
      transactionsSchema,
    )
    return data.transactions.map((t) => ({
      id: t.transaction_id,
      accountId: t.account_id,
      amount: Math.abs(t.amount),
      description: t.name,
      date: t.date,
      type: t.amount < 0 ? "income" : "expense",
      category: t.category?.[0],
    }))
  }

  async disconnect(accessToken: string): Promise<void> {
    await this.post("/item/remove", { access_token: accessToken }, removeSchema)
  }

  async getInstitutions(): Promise<{ id: string; name: string; country: string }[]> {
    // Plaid institutions list requires country_codes
    const data = await this.post(
      "/institutions/get",
      { count: 200, offset: 0, country_codes: ["US", "CA", "GB", "ES", "FR", "DE"] },
      institutionsSchema,
    )
    return data.institutions.map((i) => ({ id: i.institution_id, name: i.name, country: i.country_codes?.[0] || "" }))
  }
}
