import type { MessageKey } from "./i18n"

export type HealthInput = {
  monthlyExpenses: number
  liquidAssets: number
  emergencyTarget: number
  liabilities: number
  incomeTotal: number
  expenseTotal: number
  netWorth: number
}

export type HealthFactor = {
  labelKey: MessageKey
  hintKey: MessageKey
  hintVars?: Record<string, string | number>
  pts: number
  max: number
}

/**
 * Financial health score (0-100) from four weighted factors:
 * emergency fund /40, debt /20, savings rate /25, positive net worth /15.
 * Returns i18n keys; translate at render.
 */
export function computeHealthScore(i: HealthInput): { score: number; factors: HealthFactor[] } {
  const emergencyMonths = i.monthlyExpenses > 0 ? i.liquidAssets / i.monthlyExpenses : 0
  const emergencyScore = Math.min(40, (emergencyMonths / i.emergencyTarget) * 40)
  const debtRatio = i.incomeTotal > 0 ? (i.liabilities / i.incomeTotal) * 12 : 0
  const debtScore = Math.max(0, 20 - (debtRatio > 1 ? 20 : debtRatio * 20))
  const savingsRate = i.incomeTotal > 0 ? ((i.incomeTotal - i.expenseTotal) / i.incomeTotal) * 100 : 0
  const savingsScore = Math.min(25, Math.max(0, savingsRate) * 1.25)
  const trendScore = i.netWorth >= 0 ? 15 : 0

  const score = Math.round(Math.min(100, emergencyScore + debtScore + savingsScore + trendScore))
  const factors: HealthFactor[] = [
    { labelKey: "health.emergency", hintKey: "health.emergencyHint", hintVars: { months: emergencyMonths.toFixed(1), target: i.emergencyTarget }, pts: Math.round(emergencyScore), max: 40 },
    { labelKey: "health.debt", hintKey: debtRatio > 1 ? "health.debtHigh" : "health.debtOk", pts: Math.round(debtScore), max: 20 },
    { labelKey: "health.savings", hintKey: "health.savingsHint", hintVars: { rate: savingsRate.toFixed(0) }, pts: Math.round(savingsScore), max: 25 },
    { labelKey: "health.netWorth", hintKey: i.netWorth >= 0 ? "health.netWorthOk" : "health.netWorthBad", pts: trendScore, max: 15 },
  ]

  return { score, factors }
}
