// ponytail: tiny self-check for the security-critical pure logic (no DB needed).
// Run: npx tsx scripts/self-check.ts
import assert from "node:assert"
import { accountSchema, transactionSchema, registerSchema } from "../src/lib/schemas"
import { rateLimit } from "../src/lib/rate-limit"
import { computeHealthScore } from "../src/lib/finance"
import { parseCsv, parseAmount, parseDateValue } from "../src/lib/csv"
import { firstMatchingRule } from "../src/lib/category-rules"
import { convert } from "../src/lib/fx"
import { analyzeCompany } from "../src/lib/stocks/score"

// zod strips unknown keys → mass assignment is impossible.
const account = accountSchema.parse({ name: "A", type: "bank", organizationId: "attacker-org", id: "hacked" })
assert.deepStrictEqual(Object.keys(account).sort(), ["name", "type"])

// invalid refs / types are rejected.
assert.throws(() => transactionSchema.parse({ type: "income", amount: 5 }))
assert.throws(() => transactionSchema.parse({ type: "transfer", amount: 5, accountId: "a" }))
assert.throws(() => transactionSchema.parse({ type: "transfer", amount: 5, accountId: "a", transferAccountId: "a" }))
assert.throws(() => registerSchema.parse({ email: "a@b.com", password: "short" }))

// transfers need a distinct destination account.
const transfer = transactionSchema.parse({ type: "transfer", amount: 5, accountId: "a", transferAccountId: "b" })
assert.strictEqual(transfer.transferAccountId, "b")

// health score is bounded 0..100 and rewards a strong profile.
const healthy = computeHealthScore({ monthlyExpenses: 1000, liquidAssets: 6000, emergencyTarget: 3, liabilities: 0, incomeTotal: 10000, expenseTotal: 5000, netWorth: 10000 })
assert.strictEqual(healthy.score, 100)
const broke = computeHealthScore({ monthlyExpenses: 1000, liquidAssets: 0, emergencyTarget: 3, liabilities: 50000, incomeTotal: 10000, expenseTotal: 10000, netWorth: -1000 })
assert.strictEqual(broke.score, 0)
assert.ok(healthy.factors.reduce((s, f) => s + f.max, 0) === 100)

// CSV import parsing: quoted fields, LatAm/US number and date formats.
const csv = parseCsv('fecha,monto,desc\n2026-09-01,"1.234,56","Super ""mercado"""\n2026-09-02,-50,Café')
assert.strictEqual(csv.length, 3)
assert.deepStrictEqual(csv[1], ["2026-09-01", "1.234,56", 'Super "mercado"'])
assert.strictEqual(parseAmount("$1,234.56"), 1234.56)
assert.strictEqual(parseAmount("1.234,56"), 1234.56)
assert.strictEqual(parseAmount("-50"), -50)
assert.strictEqual(parseDateValue("22/09/2026")!.getDate(), 22)
assert.strictEqual(parseDateValue("2026-09-22")!.getUTCFullYear(), 2026)
assert.strictEqual(parseDateValue("nope"), null)

// category rules: case-insensitive substring, first match wins.
const rules = [{ pattern: "uber", categoryId: "transport" }, { pattern: "netflix", categoryId: "subs" }]
assert.strictEqual(firstMatchingRule(rules, "UBER TRIP 123"), "transport")
assert.strictEqual(firstMatchingRule(rules, "Café"), undefined)
assert.strictEqual(firstMatchingRule(rules, null), undefined)

// FX conversion via USD-based rates, with 1:1 fallback for unknown currencies.
assert.strictEqual(convert(100, "USD", "USD", { USD: 1 }), 100)
assert.strictEqual(convert(100, "USD", "MXN", { USD: 1, MXN: 20 }), 2000)
assert.strictEqual(convert(2000, "MXN", "USD", { USD: 1, MXN: 20 }), 100)
assert.strictEqual(convert(100, "XXX", "MXN", { USD: 1, MXN: 20 }), 100)

// stock engine: profitable, cheap, low-debt company clears the buy bar.
const strong = analyzeCompany({
  financials: [
    { year: 2023, revenue: 1000, netIncome: 150, fcf: 120, ebitda: 250, debt: 200, equity: 800, currentAssets: 500, currentLiabilities: 250, shares: 100 },
    { year: 2024, revenue: 1200, netIncome: 200, fcf: 180, ebitda: 300, debt: 180, equity: 1000, currentAssets: 600, currentLiabilities: 250, shares: 100 },
    { year: 2025, revenue: 1500, netIncome: 280, fcf: 250, ebitda: 380, debt: 150, equity: 1300, currentAssets: 700, currentLiabilities: 250, shares: 100 },
  ],
  moat: 4,
  valuation: { pe: 12, sectorPe: 18, priceToFcf: 14 },
  sentiment: { analystBuyPct: 40, hype: 1 },
})
assert.strictEqual(strong.verdict, "comprar")
assert.ok(strong.score !== null && strong.score >= 70)
assert.strictEqual(strong.dataComplete, true)

// debt over 4x EBITDA zeroes health and flags the gate.
const levered = analyzeCompany({
  financials: [
    { year: 2023, revenue: 1000, netIncome: 50, fcf: 20, ebitda: 100, debt: 600, shares: 100 },
    { year: 2024, revenue: 1000, netIncome: 50, fcf: 20, ebitda: 100, debt: 600, shares: 100 },
  ],
  moat: 2, valuation: { pe: 15, sectorPe: 15 }, sentiment: {},
})
assert.strictEqual(levered.dimensions.health, 0)
assert.ok(levered.gates.includes("debt_over_4"))

// three years of negative FCF is a hard reject regardless of other inputs.
const burning = analyzeCompany({
  financials: [
    { year: 2023, revenue: 1000, netIncome: 10, fcf: -50, ebitda: 100, debt: 10, shares: 100 },
    { year: 2024, revenue: 1100, netIncome: 10, fcf: -40, ebitda: 110, debt: 10, shares: 100 },
    { year: 2025, revenue: 1200, netIncome: 10, fcf: -30, ebitda: 120, debt: 10, shares: 100 },
  ],
  moat: 3, valuation: { pe: 10, sectorPe: 20 }, sentiment: {},
})
assert.strictEqual(burning.verdict, "descartar")
assert.ok(burning.gates.includes("fcf_negative_3y"))

// missing valuation blocks the final score (method requires knowing price).
const noPrice = analyzeCompany({
  financials: [
    { year: 2024, revenue: 1000, netIncome: 100, fcf: 90, ebitda: 150, debt: 50, shares: 100 },
    { year: 2025, revenue: 1100, netIncome: 120, fcf: 100, ebitda: 160, debt: 50, shares: 100 },
  ],
  moat: 3, valuation: {}, sentiment: {},
})
assert.strictEqual(noPrice.score, null)
assert.strictEqual(noPrice.verdict, "sin_datos")
assert.strictEqual(noPrice.dataComplete, false)

// fewer than two years cannot be scored.
const thin = analyzeCompany({
  financials: [{ year: 2025, revenue: 100, netIncome: 10, fcf: 5, ebitda: 20, debt: 0 }],
  moat: 1, valuation: { pe: 10, sectorPe: 10 }, sentiment: {},
})
assert.strictEqual(thin.verdict, "sin_datos")

// rate limiter blocks past the limit within the window.
const key = `selfcheck:${Date.now()}`
for (let i = 0; i < 3; i++) assert.strictEqual((await rateLimit(key, 3, 60_000)).ok, true)
assert.strictEqual((await rateLimit(key, 3, 60_000)).ok, false)

console.log("self-check ok")
