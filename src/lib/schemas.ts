import { z } from "zod"

// ponytail: one schema file for all API bodies. Unknown keys are stripped by
// zod's default, so raw spreads into Prisma can't mass-assign org/id fields.
const id = z.string().min(1).max(64)
const optionalId = z.string().min(1).max(64).nullish()
const money = z.coerce.number().finite()
const date = z.coerce.date()

export const transactionSchema = z.object({
  type: z.enum(["income", "expense", "transfer"]),
  amount: money,
  description: z.string().max(500).nullish(),
  date: date.optional(),
  accountId: id,
  transferAccountId: optionalId,
  categoryId: optionalId,
  projectId: optionalId,
  tags: z.array(z.string().max(50)).max(20).optional(),
  isRecurring: z.boolean().optional(),
  recurringFrequency: z.string().max(30).nullish(),
}).refine((d) => d.type !== "transfer" || (!!d.transferAccountId && d.transferAccountId !== d.accountId), {
  message: "Una transferencia necesita una cuenta destino distinta",
  path: ["transferAccountId"],
})

export const accountSchema = z.object({
  name: z.string().min(1).max(120),
  type: z.string().min(1).max(40),
  balance: money.optional(),
  currency: z.string().length(3).optional(),
  debtType: z.enum(["productive", "consumption"]).nullish(),
  isActive: z.boolean().optional(),
})

export const categorySchema = z.object({
  name: z.string().min(1).max(80),
  type: z.string().min(1).max(20),
  color: z.string().max(20).optional(),
  icon: z.string().max(40).optional(),
  parentId: optionalId,
})

export const projectSchema = z.object({
  name: z.string().min(1).max(120),
  description: z.string().max(2000).nullish(),
  budget: money.optional(),
})

export const budgetSchema = z.object({
  amount: money,
  month: z.coerce.number().int().min(1).max(12),
  year: z.coerce.number().int().min(2000).max(2100),
  categoryId: optionalId,
})

export const goalSchema = z.object({
  name: z.string().min(1).max(120),
  targetAmount: money,
  currentAmount: money.optional(),
  deadline: z.coerce.date().nullish(),
  type: z.string().max(30).optional(),
})

export const eventSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(2000).nullish(),
  date,
  endDate: z.coerce.date().nullish(),
  type: z.string().max(30).optional(),
  amount: money.nullish(),
  isRecurring: z.boolean().optional(),
  recurringType: z.string().max(20).nullish(),
  categoryId: optionalId,
  status: z.enum(["pending", "paid", "cancelled"]).optional(),
  projectId: optionalId,
})

export const noteSchema = z.object({
  title: z.string().min(1).max(200),
  content: z.string().max(20000).optional(),
  color: z.string().max(20).optional(),
  position: z.coerce.number().int().optional(),
  noteX: z.coerce.number().optional(),
  noteY: z.coerce.number().optional(),
  projectId: optionalId,
})

export const taskSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(5000).nullish(),
  status: z.enum(["todo", "in_progress", "done"]).optional(),
  priority: z.enum(["low", "medium", "high"]).optional(),
  dueDate: z.coerce.date().nullish(),
  projectId: optionalId,
})

export const cryptoSchema = z.object({
  symbol: z.string().min(1).max(20),
  name: z.string().min(1).max(80),
  amount: money,
  purchasePrice: money,
  purchaseCurrency: z.string().length(3).optional(),
  notes: z.string().max(2000).nullish(),
})

export const companySchema = z.object({
  ticker: z.string().min(1).max(20),
  name: z.string().min(1).max(160).optional(),
  exchange: z.string().max(40).nullish(),
  sector: z.string().max(80).nullish(),
  country: z.string().length(2).optional(),
  currency: z.string().length(3).optional(),
  website: z.string().max(300).nullish(),
  description: z.string().max(2000).optional(),
  ceo: z.string().max(160).nullish(),
  employees: z.coerce.number().int().min(0).max(10_000_000).nullish(),
  moatScore: z.coerce.number().int().min(0).max(5).optional(),
  isWatchlist: z.boolean().optional(),
  sectorPe: money.nullish(),
})

export const companyUpdateSchema = companySchema.partial()

export const companyFinancialSchema = z.object({
  year: z.coerce.number().int().min(1900).max(2100),
  revenue: money.optional(),
  netIncome: money.optional(),
  fcf: money.optional(),
  ebitda: money.optional(),
  debt: money.optional(),
  cash: money.optional(),
  equity: money.optional(),
  currentAssets: money.optional(),
  currentLiabilities: money.optional(),
  shares: money.optional(),
  dividendPerShare: money.optional(),
  source: z.string().max(30).optional(),
})

export const companyEnvSchema = z.object({
  competitors: z.string().max(2000).nullish(),
  marketShare: money.nullish(),
  dependence: z.string().max(2000).nullish(),
  regulationRisk: z.coerce.number().int().min(0).max(5).optional(),
  keyInvestors: z.string().max(2000).nullish(),
  notes: z.string().max(5000).nullish(),
})

export const companySentimentSchema = z.object({
  glassdoor: z.coerce.number().min(0).max(5).nullish(),
  productScore: z.coerce.number().int().min(1).max(5).nullish(),
  analystBuyPct: z.coerce.number().int().min(0).max(100).nullish(),
  targetPrice: money.nullish(),
  hype: z.coerce.number().int().min(0).max(5).optional(),
  shortInterest: money.nullish(),
  notes: z.string().max(5000).nullish(),
})

export const companyThesisSchema = z.object({
  thesis: z.string().max(5000).optional(),
  risks: z.array(z.string().max(300)).max(10).optional(),
  invalidation: z.string().max(2000).nullish(),
  fairPrice: money.nullish(),
  entryPrice: money.nullish(),
  stopLoss: money.nullish(),
  takeProfit: money.nullish(),
  positionPct: money.nullish(),
  decision: z.enum(["buy", "watch", "reject"]).optional(),
  nextReviewAt: z.coerce.date().nullish(),
})

export const stockPositionSchema = z.object({
  companyId: id,
  accountId: optionalId,
  shares: money,
  purchasePrice: money,
  purchaseCurrency: z.string().length(3).optional(),
  notes: z.string().max(2000).nullish(),
})

export const companyReviewSchema = z.object({
  summary: z.string().min(1).max(5000),
  action: z.enum(["buy", "hold", "sell"]).optional(),
})

export const clientSchema = z.object({
  name: z.string().min(1).max(160),
  rfc: z.string().max(20).nullish(),
  email: z.string().max(160).nullish(),
  phone: z.string().max(40).nullish(),
  address: z.string().max(300).nullish(),
})

export const invoiceSchema = z.object({
  type: z.enum(["income", "expense"]).optional(),
  clientId: optionalId,
  clientName: z.string().max(200).optional(),
  clientRfc: z.string().max(20).nullish(),
  concept: z.string().min(1).max(500),
  subtotal: money,
  status: z.enum(["pending", "paid", "cancelled"]).optional(),
  issuedAt: date.optional(),
  dueAt: z.coerce.date().nullish(),
})

export const invoiceUpdateSchema = z.object({
  status: z.enum(["pending", "paid", "cancelled"]).optional(),
  clientName: z.string().min(1).max(200).optional(),
  clientRfc: z.string().max(20).nullish(),
  concept: z.string().min(1).max(500).optional(),
  subtotal: money.optional(),
  dueAt: z.coerce.date().nullish(),
})

export const taxTemplateSchema = z.object({
  name: z.string().min(1).max(120),
  country: z.string().length(2),
  config: z.record(z.string(), z.unknown()),
  isDefault: z.boolean().optional(),
})

export const notificationSchema = z.object({
  title: z.string().min(1).max(200),
  message: z.string().min(1).max(2000),
  type: z.enum(["info", "warning", "success"]).optional(),
  link: z.string().max(500).nullish(),
})

export const notificationUpdateSchema = z.object({ read: z.boolean() })

export const orgSettingsSchema = z.object({
  name: z.string().min(1).max(120).optional(),
  type: z.enum(["personal", "business"]).optional(),
  country: z.string().length(2).optional(),
  currency: z.string().length(3).optional(),
  fiscalYearStart: z.coerce.number().int().min(1).max(12).optional(),
  emergencyFundMonths: z.coerce.number().int().min(0).max(60).optional(),
  riskProfile: z.enum(["conservative", "moderate", "aggressive"]).nullish(),
  stockProvider: z.enum(["yahoo", "finnhub", "manual"]).nullish(),
  stockProviderKey: z.string().max(200).nullish(),
})

export const organizationSchema = z.object({
  name: z.string().min(1).max(120),
  type: z.enum(["personal", "business"]).optional(),
})

export const switchOrgSchema = z.object({ orgId: id })

export const invitationSchema = z.object({
  email: z.string().email().max(160),
  role: z.enum(["admin", "member"]).optional(),
})

export const memberUpdateSchema = z.object({
  memberId: id,
  role: z.enum(["admin", "member"]),
})

export const profileSchema = z.object({
  name: z.string().min(1).max(120),
  image: z.string().max(2000).nullish(),
})

export const deleteAccountSchema = z.object({
  password: z.string().min(1).max(200),
})

export const bankConnectionSchema = z.object({
  provider: z.string().min(1).max(30),
  institutionId: z.string().min(1).max(200),
  institutionName: z.string().max(200).optional(),
  params: z.record(z.string(), z.string()).optional(),
})

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)

export const bankSyncSchema = z.object({
  connectionId: id,
  accountId: z.string().min(1).max(200),
  fromDate: isoDate.optional(),
  toDate: isoDate.optional(),
})

export const registerSchema = z.object({
  name: z.string().min(1).max(120).optional(),
  email: z.string().email().max(160).transform((v) => v.trim().toLowerCase()),
  password: z.string().min(8).max(200),
  profileType: z.enum(["personal", "business"]).optional(),
})

export const recoverySchema = z.object({
  email: z.string().email().max(160).transform((v) => v.trim().toLowerCase()),
  code: z.string().min(1).max(64),
  newPassword: z.string().min(8).max(200),
})

export const twoFactorSchema = z.object({
  action: z.enum(["setup", "confirm", "disable"]),
  code: z.string().max(10).optional(),
})

export const demoSchema = z.object({
  action: z.enum(["generate_transactions", "reset_demo"]),
})

export const tokenSchema = z.object({ token: z.string().min(1).max(200) })

export const categoryRuleSchema = z.object({
  pattern: z.string().min(1).max(100),
  categoryId: id,
})

export const importSchema = z.object({
  accountId: id,
  defaultType: z.enum(["auto", "income", "expense"]).optional(),
  rows: z.array(z.object({
    date: z.coerce.date(),
    amount: money,
    description: z.string().max(500).nullish(),
  })).min(1).max(5000),
})
