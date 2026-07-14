export interface BankAccount {
  id: string
  name: string
  type: string
  balance: number
  currency: string
  accountNumber?: string
}

export interface BankTransaction {
  id: string
  accountId: string
  amount: number
  description: string
  date: string
  type: "income" | "expense"
  category?: string
}

export interface BankProvider {
  name: string
  connect(institutionId: string, params?: Record<string, string>): Promise<{ accessToken: string; refreshToken?: string }>
  getAccounts(accessToken: string): Promise<BankAccount[]>
  getTransactions(accessToken: string, accountId: string, fromDate?: string, toDate?: string): Promise<BankTransaction[]>
  disconnect(accessToken: string): Promise<void>
  getInstitutions?(): Promise<{ id: string; name: string; country: string }[]>
}
