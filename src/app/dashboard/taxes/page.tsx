"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { formatCurrency } from "@/lib/utils"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts"

export default function TaxesPage() {
  const [data, setData] = useState<any>({ months: [], totalIncome: 0, totalExpense: 0 })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch("/api/transactions")
      .then((r) => r.json())
      .then((tx) => {
        const monthly: Record<string, { income: number; expense: number }> = {}
        let totalIncome = 0, totalExpense = 0
        for (const t of tx) {
          const m = new Date(t.date).toLocaleDateString("es-MX", { year: "numeric", month: "short" })
          if (!monthly[m]) monthly[m] = { income: 0, expense: 0 }
          if (t.type === "income") { monthly[m].income += Number(t.amount); totalIncome += Number(t.amount) }
          else { monthly[m].expense += Number(t.amount); totalExpense += Number(t.amount) }
        }
        const months = Object.entries(monthly).sort((a, b) => a[0].localeCompare(b[0]))
        setData({ months, totalIncome, totalExpense })
        setLoading(false)
      })
  }, [])

  const ivaTrasladado = data.totalIncome * 0.16
  const ivaAcreditable = data.totalExpense * 0.16
  const ivaAPagar = ivaTrasladado - ivaAcreditable

  // ISR estimado (tabla simplificada México 2026)
  const monthlyAvg = data.months.length > 0 ? data.totalIncome / data.months.length : 0
  let isrRate = 0
  if (monthlyAvg > 350000) isrRate = 0.34
  else if (monthlyAvg > 180000) isrRate = 0.30
  else if (monthlyAvg > 100000) isrRate = 0.24
  else if (monthlyAvg > 50000) isrRate = 0.16
  else if (monthlyAvg > 15000) isrRate = 0.1
  const isrEstimado = data.totalIncome * isrRate

  const chartData = data.months.map(([m, d]: [string, any]) => ({
    month: m,
    ingresos: d.income,
    iva_trasladado: d.income * 0.16,
    iva_acreditable: d.expense * 0.16,
    iva_neto: (d.income - d.expense) * 0.16,
  }))

  if (loading) return <div className="space-y-4"><div className="h-8 w-48 bg-muted animate-pulse rounded" /><div className="h-64 bg-muted animate-pulse rounded" /></div>

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Impuestos</h1>
        <p className="text-muted-foreground">Estimación de IVA e ISR (México)</p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card><CardHeader className="pb-2"><CardTitle className="text-xs text-muted-foreground">IVA trasladado</CardTitle></CardHeader><CardContent><p className="text-xl font-bold text-red-600">{formatCurrency(ivaTrasladado)}</p><p className="text-xs text-muted-foreground">16% de ingresos</p></CardContent></Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-xs text-muted-foreground">IVA acreditable</CardTitle></CardHeader><CardContent><p className="text-xl font-bold text-emerald-600">{formatCurrency(ivaAcreditable)}</p><p className="text-xs text-muted-foreground">16% de gastos deducibles</p></CardContent></Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-xs text-muted-foreground">IVA a pagar</CardTitle></CardHeader><CardContent><p className={`text-xl font-bold ${ivaAPagar >= 0 ? "text-red-600" : "text-emerald-600"}`}>{formatCurrency(ivaAPagar)}</p></CardContent></Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card><CardHeader className="pb-2"><CardTitle className="text-xs text-muted-foreground">ISR estimado</CardTitle></CardHeader><CardContent><p className="text-xl font-bold text-red-600">{formatCurrency(isrEstimado)}</p><p className="text-xs text-muted-foreground">Tasa aprox: {(isrRate * 100).toFixed(0)}% sobre {formatCurrency(data.totalIncome)}</p></CardContent></Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-xs text-muted-foreground">Total a pagar (est.)</CardTitle></CardHeader><CardContent><p className="text-2xl font-bold text-red-600">{formatCurrency(ivaAPagar + isrEstimado)}</p><p className="text-xs text-muted-foreground">IVA + ISR estimados</p></CardContent></Card>
      </div>

      <Card>
        <CardHeader><CardTitle>Evolución mensual de IVA</CardTitle></CardHeader>
        <CardContent>
          {chartData.length === 0 ? <p className="text-sm text-muted-foreground text-center py-8">Sin datos</p> : (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis dataKey="month" className="text-xs" />
                <YAxis className="text-xs" />
                <Tooltip formatter={(v: any) => formatCurrency(v as number)} />
                <Bar dataKey="iva_trasladado" name="IVA trasladado" fill="#ef4444" radius={[4, 4, 0, 0]} />
                <Bar dataKey="iva_acreditable" name="IVA acreditable" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
