"use client"

import { useState, useMemo } from "react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Label } from "@/components/ui/label"
import { formatCurrency } from "@/lib/utils"
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend, Line, ComposedChart,
} from "recharts"
import { PageHeader, Metric } from "@/components/finance/primitives"
import { CurrencyDisplay } from "@/components/finance/currency-display"
import { ChartCard, chartTooltipStyle, chartGridProps, chartAxisProps, C } from "@/components/finance/chart-theme"
import { useT } from "@/components/i18n-provider"

type ProjectionRow = {
  year: number
  balance: number
  contributed: number
  interest: number
  realValue: number
}

function compoundProjection(
  initial: number,
  monthly: number,
  rate: number,
  years: number,
  inflation: number,
): ProjectionRow[] {
  const monthlyRate = rate / 100 / 12
  const monthlyInflation = inflation / 100 / 12
  const rows: ProjectionRow[] = []
  let balance = initial
  let contributed = initial
  const totalMonths = years * 12

  for (let m = 0; m <= totalMonths; m++) {
    if (m > 0) {
      const interest = balance * monthlyRate
      balance += interest + monthly
      contributed += monthly
    }
    if (m % 12 === 0) {
      const yearsPassed = m / 12
      rows.push({
        year: yearsPassed,
        balance: Math.round(balance),
        contributed: Math.round(contributed),
        interest: Math.round(balance - contributed),
        realValue: Math.round(balance / Math.pow(1 + monthlyInflation, m)),
      })
    }
  }
  return rows
}

function debtProjection(
  debt: number,
  monthlyPayment: number,
  interestRate: number,
): { month: number; balance: number; paid: number; interestPaid: number }[] {
  const monthlyRate = interestRate / 100 / 12
  const rows: { month: number; balance: number; paid: number; interestPaid: number }[] = []
  let balance = debt
  let totalPaid = 0
  let totalInterest = 0
  let month = 0

  rows.push({ month: 0, balance, paid: 0, interestPaid: 0 })

  while (balance > 0 && month < 600) {
    month++
    const interest = balance * monthlyRate
    let principal = monthlyPayment - interest
    if (principal > balance) principal = balance
    balance -= principal
    totalPaid += monthlyPayment
    totalInterest += interest
    if (month % 12 === 0 || balance <= 0) {
      rows.push({
        month,
        balance: Math.round(Math.max(0, balance)),
        paid: Math.round(totalPaid),
        interestPaid: Math.round(totalInterest),
      })
    }
  }
  return rows
}

const sliderClass = "w-full accent-primary"

function SliderRow({ label, display, children }: { label: string; display: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <Label>{label}</Label>
        <span className="tnum text-sm font-medium">{display}</span>
      </div>
      {children}
    </div>
  )
}

const QuickProfile = ({ onSelect }: { onSelect: (v: { initial: number; monthly: number; rate: number; years: number; inflation: number }) => void }) => {
  const t = useT()
  return (
  <div className="grid grid-cols-2 gap-2 md:grid-cols-4" role="group" aria-label={t("sim.quickAria")}>
    {[
      { label: t("sim.profile.conservative"), initial: 10000, monthly: 2000, rate: 6, years: 20, inflation: 3 },
      { label: t("sim.profile.moderate"), initial: 25000, monthly: 5000, rate: 8, years: 20, inflation: 3 },
      { label: t("sim.profile.aggressive"), initial: 50000, monthly: 10000, rate: 12, years: 20, inflation: 3 },
      { label: t("sim.profile.fire"), initial: 0, monthly: 15000, rate: 8, years: 15, inflation: 3 },
    ].map((p) => (
      <button
        key={p.label}
        type="button"
        onClick={() => onSelect(p)}
        className="rounded-lg border border-line bg-surface p-3 text-center shadow-card transition-colors hover:border-muted"
      >
        <p className="text-xs font-medium">{p.label}</p>
        <p className="tnum text-[10px] text-muted">{p.rate}% / {p.years}a</p>
        <p className="tnum mt-1 text-xs font-bold text-income">
          {t("sim.perMonth", { amount: `$${p.monthly.toLocaleString("es-MX")}` })}
        </p>
      </button>
    ))}
  </div>
  )
}

export default function SimulatorPage() {
  const t = useT()
  const [activeTab, setActiveTab] = useState("compound")
  const [initial, setInitial] = useState(10000)
  const [monthly, setMonthly] = useState(5000)
  const [rate, setRate] = useState(8)
  const [years, setYears] = useState(20)
  const [inflation, setInflation] = useState(3)
  const [debt, setDebt] = useState(50000)
  const [debtPayment, setDebtPayment] = useState(3000)
  const [debtRate, setDebtRate] = useState(18)

  const projection = useMemo(
    () => compoundProjection(initial, monthly, rate, years, inflation),
    [initial, monthly, rate, years, inflation],
  )

  const debtData = useMemo(
    () => debtProjection(debt, debtPayment, debtRate),
    [debt, debtPayment, debtRate],
  )

  const lastRow = projection[projection.length - 1]
  const debtLast = debtData[debtData.length - 1]

  return (
    <div className="animate-rise space-y-4">
      <PageHeader
        title={t("sim.pageTitle")}
        description={t("sim.pageDesc")}
      />

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="compound">{t("sim.tab.compound")}</TabsTrigger>
          <TabsTrigger value="debt">{t("sim.tab.debt")}</TabsTrigger>
        </TabsList>

        <TabsContent value="compound" className="mt-4 space-y-4">
          <QuickProfile onSelect={(p) => { setInitial(p.initial); setMonthly(p.monthly); setRate(p.rate); setYears(p.years); setInflation(p.inflation) }} />

          <div className="grid gap-3 lg:grid-cols-3">
            <section aria-label={t("sim.params")} className="rounded-lg border border-line bg-surface p-4 shadow-card lg:col-span-1">
              <h2 className="text-sm font-semibold tracking-tight">{t("sim.params")}</h2>
              <p className="text-[13px] text-muted">{t("sim.paramsDesc")}</p>
              <div className="mt-4 space-y-5">
                <SliderRow label={t("sim.initialCapital")} display={`$${initial.toLocaleString("es-MX")}`}>
                  <input type="range" aria-label={t("sim.initialCapital")} value={initial} onChange={(e) => setInitial(Number(e.target.value))} min={0} max={500000} step={1000} className={sliderClass} />
                </SliderRow>
                <SliderRow label={t("sim.monthlyContribution")} display={`$${monthly.toLocaleString("es-MX")}`}>
                  <input type="range" aria-label={t("sim.monthlyContribution")} value={monthly} onChange={(e) => setMonthly(Number(e.target.value))} min={0} max={50000} step={500} className={sliderClass} />
                </SliderRow>
                <SliderRow label={t("sim.annualReturn")} display={`${rate}%`}>
                  <input type="range" aria-label={t("sim.annualReturn")} value={rate} onChange={(e) => setRate(Number(e.target.value))} min={1} max={30} step={0.5} className={sliderClass} />
                </SliderRow>
                <SliderRow label={t("sim.yearsLabel")} display={`${years}`}>
                  <input type="range" aria-label={t("sim.yearsLabel")} value={years} onChange={(e) => setYears(Number(e.target.value))} min={1} max={40} step={1} className={sliderClass} />
                </SliderRow>
                <SliderRow label={t("sim.annualInflation")} display={`${inflation}%`}>
                  <input type="range" aria-label={t("sim.annualInflation")} value={inflation} onChange={(e) => setInflation(Number(e.target.value))} min={0} max={15} step={0.5} className={sliderClass} />
                </SliderRow>
              </div>
            </section>

            <ChartCard
              title={t("sim.growthTitle")}
              description={t("sim.growthDesc")}
              className="lg:col-span-2"
              empty={projection.length === 0 ? t("sim.growthEmpty") : undefined}
            >
              {projection.length > 0 && (
                <ResponsiveContainer width="100%" height={320}>
                  <ComposedChart data={projection} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <CartesianGrid {...chartGridProps} />
                    <XAxis dataKey="year" {...chartAxisProps} tickFormatter={(v) => t("sim.yearTick", { n: v })} />
                    <YAxis {...chartAxisProps} width={64} tickFormatter={(v: number) => `$${Math.round(v / 1000)}k`} />
                    <Tooltip
                      formatter={(value) => formatCurrency(value as number)}
                      contentStyle={chartTooltipStyle}
                    />
                    <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
                    <Area type="monotone" dataKey="balance" name={t("sim.legendNominal")} fill={C.income} stroke={C.income} fillOpacity={0.12} strokeWidth={2} />
                    <Line type="monotone" dataKey="realValue" name={t("sim.legendReal")} stroke={C.warning} strokeWidth={2} strokeDasharray="5 5" dot={false} />
                    <Bar dataKey="contributed" name={t("sim.legendContributed")} fill={C.info} opacity={0.35} radius={[2, 2, 0, 0]} />
                  </ComposedChart>
                </ResponsiveContainer>
              )}
            </ChartCard>
          </div>

          {lastRow && (
            <section aria-label={t("sim.resultAria")} className="grid grid-cols-2 gap-4 rounded-lg border border-line bg-surface p-5 shadow-card lg:grid-cols-4">
              <Metric label={t("sim.totalAccumulated")} value={<CurrencyDisplay value={lastRow.balance} tone="income" />} />
              <Metric label={t("sim.totalContributed")} value={<CurrencyDisplay value={lastRow.contributed} />} />
              <Metric label={t("sim.interestGenerated")} value={<CurrencyDisplay value={lastRow.interest} tone="info" />} />
              <Metric label={t("sim.realValue")} value={<CurrencyDisplay value={lastRow.realValue} tone="warning" />} />
            </section>
          )}
        </TabsContent>

        <TabsContent value="debt" className="mt-4 space-y-4">
          <div className="grid gap-3 lg:grid-cols-3">
            <section aria-label={t("sim.debtParamsAria")} className="rounded-lg border border-line bg-surface p-4 shadow-card lg:col-span-1">
              <h2 className="text-sm font-semibold tracking-tight">{t("sim.debtParams")}</h2>
              <div className="mt-4 space-y-5">
                <SliderRow label={t("sim.totalDebt")} display={`$${debt.toLocaleString("es-MX")}`}>
                  <input type="range" aria-label={t("sim.totalDebt")} value={debt} onChange={(e) => setDebt(Number(e.target.value))} min={1000} max={500000} step={1000} className={sliderClass} />
                </SliderRow>
                <SliderRow label={t("sim.monthlyPayment")} display={`$${debtPayment.toLocaleString("es-MX")}`}>
                  <input type="range" aria-label={t("sim.monthlyPayment")} value={debtPayment} onChange={(e) => setDebtPayment(Number(e.target.value))} min={500} max={50000} step={500} className={sliderClass} />
                </SliderRow>
                <SliderRow label={t("sim.annualRate")} display={`${debtRate}%`}>
                  <input type="range" aria-label={t("sim.annualRate")} value={debtRate} onChange={(e) => setDebtRate(Number(e.target.value))} min={1} max={50} step={0.5} className={sliderClass} />
                </SliderRow>
              </div>
            </section>

            <ChartCard
              title={t("sim.paymentPlan")}
              description={t("sim.paymentPlanDesc")}
              className="lg:col-span-2"
              empty={debtData.length === 0 ? t("sim.paymentPlanEmpty") : undefined}
            >
              {debtData.length > 0 && (
                <ResponsiveContainer width="100%" height={320}>
                  <BarChart data={debtData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <CartesianGrid {...chartGridProps} />
                    <XAxis dataKey="month" {...chartAxisProps} tickFormatter={(v) => t("sim.monthTick", { n: v })} />
                    <YAxis {...chartAxisProps} width={64} tickFormatter={(v: number) => `$${Math.round(v / 1000)}k`} />
                    <Tooltip
                      formatter={(value) => formatCurrency(value as number)}
                      contentStyle={chartTooltipStyle}
                    />
                    <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="paid" name={t("sim.totalPaid")} fill={C.income} radius={[4, 4, 0, 0]} stackId="a" />
                    <Bar dataKey="balance" name={t("sim.remainingBalance")} fill={C.expense} radius={[4, 4, 0, 0]} stackId="a" />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </ChartCard>
          </div>

          {debtLast && (
            <section aria-label={t("sim.debtSummaryAria")} className="grid gap-4 rounded-lg border border-line bg-surface p-5 shadow-card md:grid-cols-3">
              <Metric label={t("sim.timeToPayoff")} value={<span>{t("sim.yearsUnit", { n: Math.ceil(debtLast.month / 12) })} <span className="text-sm font-normal text-muted">{t("sim.monthsUnit", { n: debtLast.month })}</span></span>} />
              <Metric label={t("sim.totalToPay")} value={<CurrencyDisplay value={debtLast.paid} tone="expense" />} />
              <Metric label={t("sim.totalInterest")} value={<CurrencyDisplay value={debtLast.interestPaid} tone="warning" />} />
            </section>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
