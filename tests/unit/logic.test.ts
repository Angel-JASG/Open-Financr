import { describe, expect, it } from "vitest"
import { convert, convertDetailed, missingRateCurrencies } from "@/lib/fx"
import { computeHealthScore } from "@/lib/finance"
import { parseCsv, parseAmount, parseDateValue, keepUnseenRows } from "@/lib/csv"
import { rateLimit } from "@/lib/rate-limit"
import { isTOTPReplay } from "@/lib/totp-guard"
import { totpTest } from "@/lib/totp"

describe("fx.convert", () => {
  const rates = { USD: 1, MXN: 20, EUR: 0.9 }

  it("converts through the USD base", () => {
    expect(convert(10, "USD", "MXN", rates)).toBeCloseTo(200)
    expect(convert(180, "MXN", "EUR", rates)).toBeCloseTo(8.1)
  })

  it("is a no-op for the same currency or zero amounts", () => {
    expect(convert(50, "MXN", "MXN", rates)).toBe(50)
    expect(convert(0, "USD", "MXN", rates)).toBe(0)
  })

  it("returns the amount unchanged when a rate is missing (documented fallback)", () => {
    expect(convert(50, "XYZ", "MXN", rates)).toBe(50)
  })

  it("reports missing rates instead of converting silently", () => {
    expect(convertDetailed(10, "USD", "MXN", rates)).toEqual({ value: 200, missingRate: false })
    expect(convertDetailed(10, "XYZ", "MXN", rates)).toEqual({ value: 10, missingRate: true })
    expect(missingRateCurrencies(rates, ["MXN", "XYZ", "MXN", null])).toEqual(["XYZ"])
  })
})

describe("finance.computeHealthScore", () => {
  it("is bounded between 0 and 100", () => {
    const healthy = computeHealthScore({
      monthlyExpenses: 1000, liquidAssets: 6000, emergencyTarget: 3, liabilities: 0,
      incomeTotal: 10000, expenseTotal: 5000, netWorth: 10000,
    })
    const broke = computeHealthScore({
      monthlyExpenses: 1000, liquidAssets: 0, emergencyTarget: 3, liabilities: 50000,
      incomeTotal: 10000, expenseTotal: 10000, netWorth: -1000,
    })
    expect(healthy.score).toBe(100)
    expect(broke.score).toBe(0)
  })

  it("never exceeds the factor maximums", () => {
    const { factors } = computeHealthScore({
      monthlyExpenses: 1000, liquidAssets: 100000, emergencyTarget: 3, liabilities: 0,
      incomeTotal: 10000, expenseTotal: 0, netWorth: 10000,
    })
    for (const factor of factors) {
      expect(factor.pts).toBeLessThanOrEqual(factor.max)
      expect(factor.pts).toBeGreaterThanOrEqual(0)
    }
  })
})

describe("csv parsing", () => {
  it("handles quoted fields, commas and CRLF", () => {
    const rows = parseCsv('date,amount,description\r\n2026-01-01,"1,200.50","Coffee, beans"\r\n')
    expect(rows).toEqual([
      ["date", "amount", "description"],
      ["2026-01-01", "1,200.50", "Coffee, beans"],
    ])
  })

  it("parses both decimal separators", () => {
    expect(parseAmount("1.234,56")).toBeCloseTo(1234.56)
    expect(parseAmount("1,234.56")).toBeCloseTo(1234.56)
    expect(parseAmount("$ 900")).toBe(900)
    expect(Number.isNaN(parseAmount("not a number"))).toBe(true)
  })

  it("parses LatAm and ISO dates", () => {
    expect(parseDateValue("31/12/2026")?.getFullYear()).toBe(2026)
    expect(parseDateValue("2026-12-31")?.getMonth()).toBe(11)
    expect(parseDateValue("")).toBeNull()
  })

  it("dedupes against stored rows but keeps legitimate duplicates in the payload", () => {
    const row = (date: string, amount: number, description: string | null) => ({
      date: new Date(date),
      amount,
      description,
    })
    const existing = [row("2026-01-01", 10, "Coffee")]
    const incoming = [row("2026-01-01", 10, "Coffee"), row("2026-01-01", 10, "Coffee")]
    expect(keepUnseenRows(incoming, existing)).toHaveLength(1)
    expect(keepUnseenRows([row("2026-01-02", 5, "Tea")], existing)).toHaveLength(1)
  })
})

describe("rate limiting", () => {
  it("allows up to the limit and then blocks", async () => {
    const key = `test:${Math.random()}`
    for (let i = 0; i < 3; i++) expect((await rateLimit(key, 3, 60_000)).ok).toBe(true)
    expect((await rateLimit(key, 3, 60_000)).ok).toBe(false)
  })
})

describe("TOTP", () => {
  it("passes the RFC 6238 test vector", () => {
    expect(() => totpTest()).not.toThrow()
  })

  it("rejects the same code twice inside the window", async () => {
    const user = `user:${Math.random()}`
    expect(await isTOTPReplay(user, "123456")).toBe(false)
    expect(await isTOTPReplay(user, "123456")).toBe(true)
    expect(await isTOTPReplay(user, "654321")).toBe(false)
  })
})
