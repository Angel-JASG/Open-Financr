import { BankProvider, BankAccount, BankTransaction } from "./base"

// ponytail: Belvo provider for LATAM (MX, CO, BR, etc.)
// To activate: set BELVO_SECRET_ID and BELVO_SECRET_PASSWORD env vars.
// Docs: https://developers.belvo.com

const BELVO_BASE = process.env.BELVO_ENV === "production"
  ? "https://api.belvo.com"
  : "https://sandbox.belvo.com"

type BelvoLink = { id: string; refresh_token?: string }
type BelvoAccount = {
  id: string
  name: string
  type?: { value?: string }
  balance?: { current?: number }
  currency?: string
  number?: string
}
type BelvoTransaction = {
  id: string
  amount: number
  description?: string
  merchant?: { name?: string }
  value_date: string
  type?: string
  category?: string
}
type BelvoInstitutionList = {
  results: { name: string; display_name: string; country_code: string }[]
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
    const data = (await res.json()) as BelvoLink
    return { accessToken: data.id, refreshToken: data.refresh_token }
  }

  async getAccounts(accessToken: string): Promise<BankAccount[]> {
    const headers = await this.authHeaders()
    const res = await fetch(`${BELVO_BASE}/api/accounts/?link=${accessToken}`, { headers })
    if (!res.ok) throw new Error(`Belvo accounts failed: ${res.status}`)
    const data = (await res.json()) as BelvoAccount[]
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
    const data = (await res.json()) as BelvoTransaction[]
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
    const data = (await res.json()) as BelvoInstitutionList
    return data.results.map((i) => ({ id: i.name, name: i.display_name, country: i.country_code }))
  }
}
