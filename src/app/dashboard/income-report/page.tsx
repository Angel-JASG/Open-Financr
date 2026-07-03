"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { formatCurrency } from "@/lib/utils"
import { TrendingUp, BarChart3, ArrowUpRight } from "lucide-react"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts"

const COLORS = ["#10b981", "#3b82f6", "#6366f1", "#f59e0b", "#8b5cf6"]

export default function IncomeReportPage() {
  const [tx, setTx] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch("/api/transactions")
      .then((r) => r.json())
      .then((data) => { setTx(data); setLoading(false) })
      .catch(() => setLoading(false))
  }, [])

  const incomeTx = tx.filter((t: any) => t.type === "income")
  const totalIncome = incomeTx.reduce((s: number, t: any) => s + Number(t.amount), 0)

  // Group by category
  const byCategory: Record<string, number> = {}
  const byMonth: Record<string, number> = {}
  for (const t of incomeTx) {
    const cat = t.category?.name || "Sin categoría"
    byCategory[cat] = (byCategory[cat] || 0) + Number(t.amount)
    const month = new Date(t.date).toLocaleDateString("es-MX", { year: "numeric", month: "short" })
    byMonth[month] = (byMonth[month] || 0) + Number(t.amount)
  }

  const categoryData = Object.entries(byCategory).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value)
  const monthData = Object.entries(byMonth).sort((a, b) => a[0].localeCompare(b[0])).map(([month, ingresos]) => ({ month, ingresos }))

  if (loading) return <div className="space-y-4"><Skeleton className="h-8 w-48" /><Skeleton className="h-64" /></div>

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Reporte de Ingresos</h1>
        <p className="text-muted-foreground">Análisis automático de tus fuentes de ingreso</p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-xs text-muted-foreground">Ingresos totales</CardTitle></CardHeader>
          <CardContent><p className="text-2xl font-bold text-emerald-600">{formatCurrency(totalIncome)}</p></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-xs text-muted-foreground">Fuentes de ingreso</CardTitle></CardHeader>
          <CardContent><p className="text-2xl font-bold">{Object.keys(byCategory).length}</p></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-xs text-muted-foreground">Promedio mensual</CardTitle></CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-blue-600">
              {Object.keys(byMonth).length > 0 ? formatCurrency(totalIncome / Object.keys(byMonth).length) : "N/A"}
            </p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="chart">
        <TabsList>
          <TabsTrigger value="chart"><BarChart3 className="h-3.5 w-3.5 mr-1" />Tendencia</TabsTrigger>
          <TabsTrigger value="sources">Fuentes</TabsTrigger>
          <TabsTrigger value="list">Lista</TabsTrigger>
        </TabsList>

        <TabsContent value="chart" className="mt-4">
          <Card>
            <CardHeader><CardTitle>Ingresos mensuales</CardTitle></CardHeader>
            <CardContent>
              {monthData.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-12">Sin datos de ingresos</p>
              ) : (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={monthData}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis dataKey="month" className="text-xs" />
                    <YAxis className="text-xs" />
                    <Tooltip formatter={(v: any) => formatCurrency(v as number)} />
                    <Bar dataKey="ingresos" name="Ingresos" fill="#10b981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="sources" className="mt-4">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader><CardTitle>Distribución por fuente</CardTitle></CardHeader>
              <CardContent>
                {categoryData.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-12">Sin datos</p>
                ) : (
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie data={categoryData} cx="50%" cy="50%" outerRadius={100} dataKey="value" label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}>
                        {categoryData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                      </Pie>
                      <Tooltip formatter={(v: any) => formatCurrency(v as number)} />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle>Top fuentes</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                {categoryData.map((c, i) => (
                  <div key={c.name} className="flex items-center justify-between border-b pb-2 last:border-0">
                    <div className="flex items-center gap-2">
                      <div className="h-3 w-3 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                      <span className="text-sm">{c.name}</span>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold text-emerald-600">{formatCurrency(c.value)}</p>
                      <p className="text-xs text-muted-foreground">{((c.value / totalIncome) * 100).toFixed(1)}%</p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="list" className="mt-4">
          <Card>
            <CardContent className="p-0">
              <div className="divide-y">
                {incomeTx.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-12">Sin ingresos registrados</p>
                ) : incomeTx.slice(0, 30).map((t: any) => (
                  <div key={t.id} className="flex items-center justify-between p-4">
                    <div className="flex items-center gap-3">
                      <ArrowUpRight className="h-4 w-4 text-emerald-500" />
                      <div>
                        <p className="text-sm font-medium">{t.description || t.category?.name || "Ingreso"}</p>
                        <p className="text-xs text-muted-foreground">{t.category?.name} · {t.account?.name} · {new Date(t.date).toLocaleDateString("es-MX")}</p>
                      </div>
                    </div>
                    <span className="text-sm font-semibold text-emerald-600">+{formatCurrency(Number(t.amount))}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
