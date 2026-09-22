"use client"

import { useState, useMemo } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { formatCurrency } from "@/lib/utils"
import {
  Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ComposedChart,
} from "recharts"
import { CurrencyDisplay } from "@/components/finance/currency-display"
import { chartTooltipStyle, chartGridProps, chartAxisProps, C } from "@/components/finance/chart-theme"
import { useT } from "@/components/i18n-provider"

function compoundProjection(initial: number, monthly: number, rate: number, years: number, inflation: number) {
  const monthlyRate = rate / 100 / 12
  const monthlyInflation = inflation / 100 / 12
  const rows: { year: number; balance: number; contributed: number; interest: number; realValue: number }[] = []
  let balance = initial
  let contributed = initial
  const totalMonths = years * 12
  for (let m = 0; m <= totalMonths; m++) {
    if (m > 0) {
      balance += balance * monthlyRate + monthly
      contributed += monthly
    }
    if (m % 12 === 0) {
      rows.push({
        year: m / 12,
        balance: Math.round(balance),
        contributed: Math.round(contributed),
        interest: Math.round(balance - contributed),
        realValue: Math.round(balance / Math.pow(1 + monthlyInflation, m)),
      })
    }
  }
  return rows
}

export function SimulatorWidget() {
  const t = useT()
  const [initial, setInitial] = useState(10000)
  const [monthly, setMonthly] = useState(2000)
  const [rate, setRate] = useState(8)
  const [years, setYears] = useState(10)
  const [inflation, setInflation] = useState(3)

  const projection = useMemo(() => compoundProjection(initial, monthly, rate, years, inflation), [initial, monthly, rate, years, inflation])
  const last = projection[projection.length - 1]

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm">{t("sim.title")}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="space-y-1">
            <div className="flex justify-between"><Label className="text-[10px]">{t("sim.initial")}</Label><span className="tnum">{formatCurrency(initial)}</span></div>
            <input type="range" aria-label={t("sim.initialAria")} value={initial} onChange={(e) => setInitial(Number(e.target.value))} min={0} max={100000} step={1000} className="w-full accent-primary" />
          </div>
          <div className="space-y-1">
            <div className="flex justify-between"><Label className="text-[10px]">{t("sim.monthly")}</Label><span className="tnum">{formatCurrency(monthly)}</span></div>
            <input type="range" aria-label={t("sim.monthlyAria")} value={monthly} onChange={(e) => setMonthly(Number(e.target.value))} min={0} max={10000} step={100} className="w-full accent-primary" />
          </div>
          <div className="space-y-1">
            <div className="flex justify-between"><Label className="text-[10px]">{t("sim.rate")}</Label><span className="tnum">{rate}%</span></div>
            <input type="range" aria-label={t("sim.rateAria")} value={rate} onChange={(e) => setRate(Number(e.target.value))} min={1} max={20} step={0.5} className="w-full accent-primary" />
          </div>
          <div className="space-y-1">
            <div className="flex justify-between"><Label className="text-[10px]">{t("sim.years")}</Label><span className="tnum">{years}</span></div>
            <input type="range" aria-label={t("sim.yearsAria")} value={years} onChange={(e) => setYears(Number(e.target.value))} min={1} max={30} step={1} className="w-full accent-primary" />
          </div>
        </div>

        {last && (
          <div className="grid grid-cols-2 gap-2 text-center" role="status">
            <div className="rounded-md bg-income-soft p-2">
              <p className="text-[10px] text-muted">{t("sim.inYears", { n: years })}</p>
              <CurrencyDisplay value={last.balance} tone="income" className="text-sm font-bold" />
            </div>
            <div className="rounded-md bg-info-soft p-2">
              <p className="text-[10px] text-muted">{t("sim.interest")}</p>
              <CurrencyDisplay value={last.interest} tone="info" className="text-sm font-bold" />
            </div>
          </div>
        )}

        <ResponsiveContainer width="100%" height={180}>
          <ComposedChart data={projection} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid {...chartGridProps} />
            <XAxis dataKey="year" tickFormatter={(v) => `A${v}`} {...chartAxisProps} />
            <YAxis tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} {...chartAxisProps} />
            <Tooltip formatter={(v) => formatCurrency(v as number)} contentStyle={chartTooltipStyle} />
            <Area type="monotone" dataKey="balance" name={t("sim.balance")} fill={C.income} stroke={C.income} fillOpacity={0.12} strokeWidth={1.5} />
          </ComposedChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}
