// ponytail: pure stock-analysis engine. Plain numbers in/out, no DB or network,
// so it lives in scripts/self-check.ts as a runnable assert.

export type FinancialYear = {
  year: number
  revenue: number
  netIncome: number
  fcf: number
  ebitda: number
  debt: number
  cash?: number
  equity?: number
  currentAssets?: number
  currentLiabilities?: number
  shares?: number
  dividendPerShare?: number
}

export type Valuation = {
  pe?: number | null
  sectorPe?: number | null
  priceToFcf?: number | null
}

export type Sentiment = {
  analystBuyPct?: number | null // 0..100
  hype?: number | null // 0..5
}

export type StockGate =
  | "insufficient_data"
  | "no_valuation"
  | "fcf_negative_3y"
  | "debt_over_4"
  | "negative_margin_2y"

export type StockVerdict = "comprar" | "vigilar" | "descartar" | "sin_datos"

export type StockDerived = {
  revenueCagr: number | null
  netMargin: number | null
  roe: number | null
  debtToEbitda: number | null
  currentRatio: number | null
  eps: number | null
  epsCagr: number | null
  sharesChangePct: number | null
  fcfPositiveYears: number
  negativeMarginYears: number
}

export type StockDimensions = {
  profitability: number | null
  health: number | null
  moat: number | null
  valuation: number | null
  sentiment: number | null
}

export type StockAnalysis = {
  score: number | null
  verdict: StockVerdict
  dimensions: StockDimensions
  derived: StockDerived
  penalties: number
  gates: StockGate[]
  dataComplete: boolean
}

export type StockAnalysisInput = {
  financials: FinancialYear[]
  moat: number // 0..5
  valuation: Valuation
  sentiment: Sentiment
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))

function cagr(first: number | null, latest: number | null, years: number): number | null {
  if (first == null || latest == null || years <= 0 || first <= 0 || latest <= 0) return null
  return (Math.pow(latest / first, 1 / years) - 1) * 100
}

/** Derived ratios from the year series. Missing inputs yield null, never NaN. */
export function computeDerived(financials: FinancialYear[]): StockDerived {
  const ys = [...financials].sort((a, b) => a.year - b.year)
  const empty: StockDerived = {
    revenueCagr: null, netMargin: null, roe: null, debtToEbitda: null, currentRatio: null,
    eps: null, epsCagr: null, sharesChangePct: null, fcfPositiveYears: 0, negativeMarginYears: 0,
  }
  if (ys.length === 0) return empty

  const first = ys[0]
  const latest = ys[ys.length - 1]
  const spans = latest.year - first.year
  const epsOf = (y: FinancialYear) => (y.shares && y.shares > 0 ? y.netIncome / y.shares : null)

  let consecutiveNegative = 0
  for (let i = ys.length - 1; i >= 0; i--) {
    const margin = ys[i].revenue > 0 ? ys[i].netIncome / ys[i].revenue : ys[i].netIncome < 0 ? -1 : null
    if (margin != null && margin < 0) consecutiveNegative++
    else break
  }

  return {
    revenueCagr: cagr(first.revenue, latest.revenue, spans),
    netMargin: latest.revenue > 0 ? (latest.netIncome / latest.revenue) * 100 : null,
    roe: latest.equity && latest.equity > 0 ? (latest.netIncome / latest.equity) * 100 : null,
    debtToEbitda: latest.ebitda > 0 ? latest.debt / latest.ebitda : latest.debt > 0 ? 99 : 0,
    currentRatio:
      latest.currentAssets != null && latest.currentLiabilities && latest.currentLiabilities > 0
        ? latest.currentAssets / latest.currentLiabilities
        : null,
    eps: epsOf(latest),
    epsCagr: cagr(epsOf(first), epsOf(latest), spans),
    sharesChangePct:
      first.shares && first.shares > 0 && latest.shares && latest.shares > 0
        ? ((latest.shares - first.shares) / first.shares) * 100
        : null,
    fcfPositiveYears: ys.filter((y) => y.fcf > 0).length,
    negativeMarginYears: consecutiveNegative,
  }
}

function scoreProfitability(d: StockDerived, latest: FinancialYear): number | null {
  if (d.roe == null && d.netMargin == null && latest.fcf === 0) return null
  let s = 0
  if (d.roe != null) s += clamp(d.roe / 15, 0, 1) * 40
  s += (latest.fcf > 0 ? 1 : 0) * 30
  if (d.netMargin != null) s += clamp(d.netMargin / 20, 0, 1) * 30
  return Math.round(clamp(s, 0, 100))
}

function scoreHealth(d: StockDerived): number | null {
  if (d.debtToEbitda == null) return null
  let s = clamp((4 - d.debtToEbitda) / 3, 0, 1) * 50 // <=1 full, >=4 zero
  s += d.currentRatio != null ? clamp((d.currentRatio - 1) / 0.5, 0, 1) * 30 : 15
  s += d.sharesChangePct != null ? clamp(1 - d.sharesChangePct / 20, 0, 1) * 20 : 10
  return Math.round(clamp(s, 0, 100))
}

function scoreValuation(v: Valuation): number | null {
  const parts: number[] = []
  if (v.pe != null && v.sectorPe != null && v.sectorPe > 0 && v.pe > 0) {
    const ratio = v.pe / v.sectorPe
    parts.push(clamp((1.6 - ratio) / 0.6, 0, 1)) // at/below sector full, 1.6x zero
  }
  if (v.priceToFcf != null && v.priceToFcf > 0) {
    parts.push(clamp((30 - v.priceToFcf) / 15, 0, 1)) // <=15 full, >=30 zero
  }
  if (parts.length === 0) return null
  return Math.round((parts.reduce((a, b) => a + b, 0) / parts.length) * 100)
}

// Contrarian: cheap when the crowd is scared, penalised when it is euphoric.
function scoreSentiment(s: Sentiment): number | null {
  if (s.analystBuyPct == null && s.hype == null) return null
  const buy = s.analystBuyPct ?? 50
  const hype = s.hype ?? 0
  return Math.round(clamp(50 + (50 - buy) * 0.6 - hype * 12, 0, 100))
}

/**
 * Stock score 0-100. Valuation is a multiplier (overpaying caps the score) and
 * sentiment is contrarian, per the research method. Hard gates can veto.
 */
export function analyzeCompany(input: StockAnalysisInput): StockAnalysis {
  const ys = [...input.financials].sort((a, b) => a.year - b.year)
  const derived = computeDerived(ys)
  const latest = ys[ys.length - 1]
  const gates: StockGate[] = []

  if (ys.length < 2 || !latest) {
    return {
      score: null, verdict: "sin_datos",
      dimensions: { profitability: null, health: null, moat: null, valuation: null, sentiment: null },
      derived, penalties: 0, gates: ["insufficient_data"], dataComplete: false,
    }
  }

  const last3 = ys.slice(-3)
  const fcfNegative3y = last3.length === 3 && last3.every((y) => y.fcf < 0)
  if (fcfNegative3y) gates.push("fcf_negative_3y")
  if (derived.debtToEbitda != null && derived.debtToEbitda > 4) gates.push("debt_over_4")
  if (derived.negativeMarginYears >= 2) gates.push("negative_margin_2y")

  const valuation = scoreValuation(input.valuation)
  if (valuation == null) gates.push("no_valuation")

  const dimensions: StockDimensions = {
    profitability: scoreProfitability(derived, latest),
    health: derived.debtToEbitda != null && derived.debtToEbitda > 4 ? 0 : scoreHealth(derived),
    moat: Math.round(clamp(input.moat, 0, 5) / 5 * 100),
    valuation,
    sentiment: scoreSentiment(input.sentiment),
  }

  const penalties = derived.negativeMarginYears >= 2 ? 10 : 0

  let score: number | null = null
  if (valuation != null) {
    const base =
      (dimensions.profitability ?? 0) * 0.35 +
      (dimensions.health ?? 0) * 0.3 +
      (dimensions.moat ?? 0) * 0.2 +
      (dimensions.sentiment ?? 50) * 0.15
    const multiplier = clamp(0.5 + (valuation / 100) * 0.65, 0.5, 1.15)
    score = Math.round(clamp(base * multiplier - penalties, 0, 100))
  }

  const verdict: StockVerdict = fcfNegative3y
    ? "descartar"
    : score == null
      ? "sin_datos"
      : score >= 70
        ? "comprar"
        : score >= 45
          ? "vigilar"
          : "descartar"

  return {
    score, verdict, dimensions, derived, penalties, gates,
    dataComplete: gates.every((g) => g !== "insufficient_data" && g !== "no_valuation"),
  }
}
