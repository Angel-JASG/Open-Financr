"use client"

import { useState, useEffect } from "react"
import { formatCurrency } from "@/lib/utils"
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts"
import { Metric, SectionHeader } from "@/components/finance/primitives"
import { CurrencyDisplay } from "@/components/finance/currency-display"
import { ChartCard, C, chartTooltipStyle, chartGridProps, chartAxisProps } from "@/components/finance/chart-theme"
import { CartesianGrid } from "recharts"
import { convert, missingRateCurrencies } from "@/lib/fx"
import { useT, useLocale } from "@/components/i18n-provider"
import { AlertTriangle } from "lucide-react"

type IncomeTx = {
  id: string
  type: string
  amount: number | string
  date: string
  description?: string | null
  account?: { currency?: string }
  category?: { name?: string }
}

export function IncomeReportTab() {
  const t = useT()
  const locale = useLocale()
  const [tx, setTx] = useState<IncomeTx[]>([])
  const [loading, setLoading] = useState(true)
  const [base, setBase] = useState("MXN")
  const [rates, setRates] = useState<Record<string, number>>({})

  useEffect(() => {
    Promise.all([
      fetch("/api/transactions").then((r) => r.json()),
      fetch("/api/market?type=rates").then((r) => r.json()).catch(() => ({})),
      fetch("/api/organizations").then((r) => r.json()).catch(() => ({})),
    ])
      .then(([data, market, org]) => {
        setTx(data)
        setRates(market?.rates ?? { USD: 1 })
        setBase(org?.active?.currency ?? "MXN")
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [])

  const toBase = (amount: number, from: string) => convert(amount, from, base, rates)
  const missingCurrencies = missingRateCurrencies(rates, tx.map((x) => x.account?.currency)).filter((c) => c !== base)
  const incomeTx = tx.filter((x) => x.type === "income")
  const totalIncome = incomeTx.reduce((s, x) => s + toBase(Number(x.amount), x.account?.currency ?? base), 0)

  const byCategory: Record<string, number> = {}
  const byMonth: Record<string, { total: number; label: string }> = {}
  for (const x of incomeTx) {
    const amount = toBase(Number(x.amount), x.account?.currency ?? base)
    const cat = x.category?.name || "—"
    byCategory[cat] = (byCategory[cat] || 0) + amount
    const d = new Date(x.date)
    const key = `${d.getFullYear()}-${String(d.getMonth()).padStart(2, "0")}`
    if (!byMonth[key]) byMonth[key] = { total: 0, label: d.toLocaleDateString(locale, { year: "numeric", month: "short" }) }
    byMonth[key].total += amount
  }

  const categoryData = Object.entries(byCategory).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value)
  const monthData = Object.entries(byMonth).sort((a, b) => a[0].localeCompare(b[0])).map(([, d]) => ({ month: d.label, ingresos: d.total }))

  if (loading) {
    return (
      <div className="space-y-4" aria-label={t("ir.loading")} aria-busy="true">
        <div className="grid gap-4 md:grid-cols-3">
          <div className="h-24 animate-pulse rounded-lg bg-muted-faint" />
          <div className="h-24 animate-pulse rounded-lg bg-muted-faint" />
          <div className="h-24 animate-pulse rounded-lg bg-muted-faint" />
        </div>
        <div className="h-72 animate-pulse rounded-lg bg-muted-faint" />
      </div>
    )
  }

  const avgMonthly = Object.keys(byMonth).length > 0 ? totalIncome / Object.keys(byMonth).length : 0

  return (
    <div className="space-y-6">
      {missingCurrencies.length > 0 && (
        <div role="status" className="flex items-start gap-2.5 rounded-lg border border-warning/30 bg-warning-soft px-4 py-3">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden />
          <p className="text-sm text-muted">{t("fx.missing", { currencies: missingCurrencies.join(", ") })}</p>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        <section aria-label={t("ir.totalIncome")} className="rounded-lg border border-line bg-surface p-4 shadow-card">
          <Metric label={t("ir.totalIncome")} value={<CurrencyDisplay value={totalIncome} currency={base} tone="income" />} />
        </section>
        <section aria-label={t("ir.sources")} className="rounded-lg border border-line bg-surface p-4 shadow-card">
          <Metric label={t("ir.sources")} value={<span>{Object.keys(byCategory).length}</span>} sub={Object.keys(byCategory).length === 1 ? t("ir.sourceOne") : t("ir.sourceMany", { n: Object.keys(byCategory).length })} />
        </section>
        <section aria-label={t("ir.avgMonthly")} className="rounded-lg border border-line bg-surface p-4 shadow-card">
          <Metric
            label={t("ir.avgMonthly")}
            value={Object.keys(byMonth).length > 0 ? <CurrencyDisplay value={avgMonthly} currency={base} tone="info" /> : <span className="text-muted">N/A</span>}
          />
        </section>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard
          title={t("ir.monthlyTitle")}
          description={monthData.length > 0 ? t("ir.monthlyDesc") : undefined}
          empty={monthData.length === 0 ? t("ir.monthlyEmpty") : undefined}
        >
          {monthData.length > 0 && (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={monthData}>
                <CartesianGrid {...chartGridProps} />
                <XAxis dataKey="month" {...chartAxisProps} />
                <YAxis {...chartAxisProps} />
                <Tooltip contentStyle={chartTooltipStyle} formatter={(v: unknown) => formatCurrency(Number(v), base)} />
                <Bar dataKey="ingresos" name={t("reports.tab.income")} fill={C.income} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
        <ChartCard
          title={t("ir.distributionTitle")}
          description={categoryData.length > 0 ? t("ir.distributionDesc") : undefined}
          empty={categoryData.length === 0 ? t("ir.distributionEmpty") : undefined}
        >
          {categoryData.length > 0 && (
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie data={categoryData} cx="50%" cy="50%" outerRadius={90} dataKey="value" label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}>
                  {categoryData.map((_, i) => <Cell key={i} fill={C.palette[i % C.palette.length]} />)}
                </Pie>
                <Tooltip contentStyle={chartTooltipStyle} formatter={(v: unknown) => formatCurrency(Number(v), base)} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </div>

      <section aria-label={t("ir.topSources")} className="rounded-lg border border-line bg-surface shadow-card">
        <div className="px-4 pt-4 pb-2">
          <SectionHeader title={t("ir.topSources")} description={categoryData.length > 0 ? t("ir.topSourcesDesc") : undefined} />
        </div>
        {categoryData.length === 0 ? (
          <p className="px-4 py-10 text-center text-sm text-muted">{t("ir.noIncome")}</p>
        ) : (
          <ul className="divide-y divide-[var(--line-soft)]">
            {categoryData.map((c, i) => (
              <li key={c.name} className="flex items-center justify-between gap-3 px-4 py-2.5">
                <span className="flex min-w-0 items-center gap-2">
                  <span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: C.palette[i % C.palette.length] }} />
                  <span className="truncate text-sm">{c.name}</span>
                </span>
                <span className="shrink-0 text-right">
                  <CurrencyDisplay value={c.value} currency={base} tone="income" className="text-sm font-semibold" />
                  <span className="tnum block text-xs text-muted">{((c.value / totalIncome) * 100).toFixed(1)}%</span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
