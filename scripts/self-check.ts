// ponytail: tiny self-check for the security-critical pure logic (no DB needed).
// Run: npx tsx scripts/self-check.ts
import assert from "node:assert"
import { accountSchema, transactionSchema, registerSchema } from "../src/lib/schemas"
import { rateLimit } from "../src/lib/rate-limit"
import { computeHealthScore } from "../src/lib/finance"
import { parseCsv, parseAmount, parseDateValue } from "../src/lib/csv"
import { firstMatchingRule } from "../src/lib/category-rules"
import { convert } from "../src/lib/fx"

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

// rate limiter blocks past the limit within the window.
const key = `selfcheck:${Date.now()}`
for (let i = 0; i < 3; i++) assert.strictEqual(rateLimit(key, 3, 60_000).ok, true)
assert.strictEqual(rateLimit(key, 3, 60_000).ok, false)

console.log("self-check ok")
