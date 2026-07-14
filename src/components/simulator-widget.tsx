"use client"

import { useState, useMemo } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Label } from "@/components/ui/label"
import { formatCurrency } from "@/lib/utils"
import {
  Area, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend, Line, ComposedChart,
} from "recharts"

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
        <CardTitle className="text-sm">Simulador de interés compuesto</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="space-y-1">
            <div className="flex justify-between"><Label className="text-[10px]">Inicial</Label><span>{formatCurrency(initial)}</span></div>
            <input type="range" value={initial} onChange={(e) => setInitial(Number(e.target.value))} min={0} max={100000} step={1000} className="w-full h-1.5 bg-muted rounded-lg appearance-none cursor-pointer accent-primary" />
          </div>
          <div className="space-y-1">
            <div className="flex justify-between"><Label className="text-[10px]">Mensual</Label><span>{formatCurrency(monthly)}</span></div>
            <input type="range" value={monthly} onChange={(e) => setMonthly(Number(e.target.value))} min={0} max={10000} step={100} className="w-full h-1.5 bg-muted rounded-lg appearance-none cursor-pointer accent-primary" />
          </div>
          <div className="space-y-1">
            <div className="flex justify-between"><Label className="text-[10px]">Rendimiento</Label><span>{rate}%</span></div>
            <input type="range" value={rate} onChange={(e) => setRate(Number(e.target.value))} min={1} max={20} step={0.5} className="w-full h-1.5 bg-muted rounded-lg appearance-none cursor-pointer accent-primary" />
          </div>
          <div className="space-y-1">
            <div className="flex justify-between"><Label className="text-[10px]">Años</Label><span>{years}</span></div>
            <input type="range" value={years} onChange={(e) => setYears(Number(e.target.value))} min={1} max={30} step={1} className="w-full h-1.5 bg-muted rounded-lg appearance-none cursor-pointer accent-primary" />
          </div>
        </div>

        {last && (
          <div className="grid grid-cols-2 gap-2 text-center">
            <div className="rounded-md bg-emerald-50 dark:bg-emerald-950/30 p-2">
              <p className="text-[10px] text-muted-foreground">En {years} años</p>
              <p className="text-sm font-bold text-emerald-600">{formatCurrency(last.balance)}</p>
            </div>
            <div className="rounded-md bg-blue-50 dark:bg-blue-950/30 p-2">
              <p className="text-[10px] text-muted-foreground">Intereses</p>
              <p className="text-sm font-bold text-blue-600">{formatCurrency(last.interest)}</p>
            </div>
          </div>
        )}

        <ResponsiveContainer width="100%" height={180}>
          <ComposedChart data={projection}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
            <XAxis dataKey="year" tickFormatter={(v) => `A${v}`} className="text-[10px]" />
            <YAxis tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} className="text-[10px]" />
            <Tooltip formatter={(v: any) => formatCurrency(v as number)} contentStyle={{ borderRadius: "6px", fontSize: "12px" }} />
            <Area type="monotone" dataKey="balance" fill="#10b981" stroke="#10b981" fillOpacity={0.1} strokeWidth={1.5} />
          </ComposedChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}
