import { z } from "zod"
import { BankProvider, BankAccount, BankTransaction } from "./base"

// ponytail: Belvo provider for LATAM (MX, CO, BR, etc.)
// To activate: set BELVO_SECRET_ID and BELVO_SECRET_PASSWORD env vars.
// Docs: https://developers.belvo.com

const BELVO_BASE = process.env.BELVO_ENV === "production"
  ? "https://api.belvo.com"
  : "https://sandbox.belvo.com"

const linkSchema = z.object({ id: z.string(), refresh_token: z.string().optional() })

const accountSchema = z.object({
  id: z.string(),
  name: z.string(),
  type: z.object({ value: z.string().optional() }).optional(),
  balance: z.object({ current: z.number().optional() }).optional(),
  currency: z.string().optional(),
  number: z.string().optional(),
})

const transactionSchema = z.object({
  id: z.string(),
  amount: z.number(),
  description: z.string().optional(),
  merchant: z.object({ name: z.string().optional() }).optional(),
  value_date: z.string(),
  type: z.string().optional(),
  category: z.string().optional(),
})

const institutionListSchema = z.object({
  results: z.array(z.object({ name: z.string(), display_name: z.string(), country_code: z.string() })),
})

function parse<S extends z.ZodTypeAny>(schema: S, json: unknown, what: string): z.infer<S> {
  const result = schema.safeParse(json)
  if (!result.success) throw new Error(`Belvo ${what} returned an unexpected payload`)
  return result.data
}

export class BelvoProvider implements BankProvider {
  name = "belvo"

  private async authHeaders() {
    const id = process.env.BELVO_SECRET_ID
    const password = process.env.BELVO_SECRET_PASSWORD
    if (!id || !password) throw new Error("Belvo credentials not configured")
    const basic = Buffer.from(`${id}:${password}`).toString("base64")
    return { Authorization: `Basic ${basic}`, "Content-Type": "application/json" }
  }

  async connect(institutionId: string, params?: Record<string, string>): Promise<{ accessToken: string; refreshToken?: string }> {
    const headers = await this.authHeaders()
    // Belvo uses "links" — in production this would be an OAuth redirect flow
    // For server-side, you register a link with credentials
    const res = await fetch(`${BELVO_BASE}/api/links/`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        institution: institutionId,
        username: params?.username,
        password: params?.password,
        access_mode: "recurrent",
      }),
    })
    if (!res.ok) throw new Error(`Belvo connect failed: ${res.status}`)
    const data = parse(linkSchema, await res.json(), "connect")
    return { accessToken: data.id, refreshToken: data.refresh_token }
  }

  async getAccounts(accessToken: string): Promise<BankAccount[]> {
    const headers = await this.authHeaders()
    const res = await fetch(`${BELVO_BASE}/api/accounts/?link=${accessToken}`, { headers })
    if (!res.ok) throw new Error(`Belvo accounts failed: ${res.status}`)
    const data = parse(z.array(accountSchema), await res.json(), "accounts")
    return data.map((a) => ({
      id: a.id,
      name: a.name,
      type: a.type?.value || "checking",
      balance: a.balance?.current || 0,
      currency: a.currency ?? "USD",
      accountNumber: a.number,
    }))
  }

  async getTransactions(accessToken: string, accountId: string, fromDate?: string, toDate?: string): Promise<BankTransaction[]> {
    const headers = await this.authHeaders()
    const params = new URLSearchParams({ link: accessToken, account: accountId })
    if (fromDate) params.set("date_from", fromDate)
    if (toDate) params.set("date_to", toDate)
    const res = await fetch(`${BELVO_BASE}/api/transactions/?${params.toString()}`, { headers })
    if (!res.ok) throw new Error(`Belvo transactions failed: ${res.status}`)
    const data = parse(z.array(transactionSchema), await res.json(), "transactions")
    return data.map((t) => ({
      id: t.id,
      accountId,
      amount: Math.abs(t.amount),
      description: t.description || t.merchant?.name || "Sin descripción",
      date: t.value_date,
      type: t.type === "INFLOW" ? "income" : "expense",
      category: t.category,
    }))
  }

  async disconnect(accessToken: string): Promise<void> {
    const headers = await this.authHeaders()
    await fetch(`${BELVO_BASE}/api/links/${accessToken}/`, { method: "DELETE", headers })
  }

  async getInstitutions(): Promise<{ id: string; name: string; country: string }[]> {
    const headers = await this.authHeaders()
    const res = await fetch(`${BELVO_BASE}/api/institutions/?page_size=200`, { headers })
    if (!res.ok) return []
    const data = parse(institutionListSchema, await res.json(), "institutions")
    return data.results.map((i) => ({ id: i.name, name: i.display_name, country: i.country_code }))
  }
}
