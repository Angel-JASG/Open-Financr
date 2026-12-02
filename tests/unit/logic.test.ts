import { describe, expect, it } from "vitest"
import { convert } from "@/lib/fx"
import { computeHealthScore } from "@/lib/finance"
import { parseCsv, parseAmount, parseDateValue } from "@/lib/csv"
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
})

describe("rate limiting", () => {
  it("allows up to the limit and then blocks", () => {
    const key = `test:${Math.random()}`
    for (let i = 0; i < 3; i++) expect(rateLimit(key, 3, 60_000).ok).toBe(true)
    expect(rateLimit(key, 3, 60_000).ok).toBe(false)
  })
})

describe("TOTP", () => {
  it("passes the RFC 6238 test vector", () => {
    expect(() => totpTest()).not.toThrow()
  })

  it("rejects the same code twice inside the window", () => {
    const user = `user:${Math.random()}`
    expect(isTOTPReplay(user, "123456")).toBe(false)
    expect(isTOTPReplay(user, "123456")).toBe(true)
    expect(isTOTPReplay(user, "654321")).toBe(false)
  })
})
