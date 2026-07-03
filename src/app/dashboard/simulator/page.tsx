"use client"

import { useState, useMemo } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Label } from "@/components/ui/label"
import { formatCurrency } from "@/lib/utils"
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend, Line, ComposedChart,
} from "recharts"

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
  let totalMonths = years * 12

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

const QuickProfile = ({ onSelect }: { onSelect: (v: { initial: number; monthly: number; rate: number; years: number; inflation: number }) => void }) => (
  <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-4">
    {[
      { label: "Conservador", initial: 10000, monthly: 2000, rate: 6, years: 20, inflation: 3 },
      { label: "Moderado", initial: 25000, monthly: 5000, rate: 8, years: 20, inflation: 3 },
      { label: "Agresivo", initial: 50000, monthly: 10000, rate: 12, years: 20, inflation: 3 },
      { label: "FIRE básico", initial: 0, monthly: 15000, rate: 8, years: 15, inflation: 3 },
    ].map((p) => (
      <Card key={p.label} className="cursor-pointer hover:border-primary transition-colors" onClick={() => onSelect(p)}>
        <CardContent className="p-3 text-center">
          <p className="text-xs font-medium">{p.label}</p>
          <p className="text-[10px] text-muted-foreground">{p.rate}% / {p.years}a</p>
          <p className="text-xs font-bold text-emerald-600 mt-1">
            {formatCurrency(p.monthly)}/mes
          </p>
        </CardContent>
      </Card>
    ))}
  </div>
)

export default function SimulatorPage() {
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
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Simulador Financiero</h1>
        <p className="text-muted-foreground">Proyecta el futuro de tu dinero</p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="compound">Interés Compuesto</TabsTrigger>
          <TabsTrigger value="debt">Pago de Deudas</TabsTrigger>
        </TabsList>

        <TabsContent value="compound" className="space-y-6 mt-6">
          <QuickProfile onSelect={(p) => { setInitial(p.initial); setMonthly(p.monthly); setRate(p.rate); setYears(p.years); setInflation(p.inflation) }} />

          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-1">
              <CardHeader>
                <CardTitle>Parámetros</CardTitle>
                <CardDescription>Ajusta los valores para simular</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <div className="flex justify-between"><Label>Capital inicial</Label><span className="text-sm font-medium">{formatCurrency(initial)}</span></div>
                  <input type="range" value={initial} onChange={(e) => setInitial(Number(e.target.value))} min={0} max={500000} step={1000} className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer accent-primary" />
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between"><Label>Aporte mensual</Label><span className="text-sm font-medium">{formatCurrency(monthly)}</span></div>
                  <input type="range" value={monthly} onChange={(e) => setMonthly(Number(e.target.value))} min={0} max={50000} step={500} className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer accent-primary" />
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between"><Label>Rendimiento anual</Label><span className="text-sm font-medium">{rate}%</span></div>
                  <input type="range" value={rate} onChange={(e) => setRate(Number(e.target.value))} min={1} max={30} step={0.5} className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer accent-primary" />
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between"><Label>Años</Label><span className="text-sm font-medium">{years}</span></div>
                  <input type="range" value={years} onChange={(e) => setYears(Number(e.target.value))} min={1} max={40} step={1} className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer accent-primary" />
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between"><Label>Inflación anual</Label><span className="text-sm font-medium">{inflation}%</span></div>
                  <input type="range" value={inflation} onChange={(e) => setInflation(Number(e.target.value))} min={0} max={15} step={0.5} className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer accent-primary" />
                </div>
              </CardContent>
            </Card>

            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Proyección de crecimiento</CardTitle>
                <CardDescription>Valor nominal + ajustado por inflación</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={320}>
                  <ComposedChart data={projection}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis dataKey="year" className="text-xs" tickFormatter={(v) => `Año ${v}`} />
                    <YAxis className="text-xs" tickFormatter={(v) => formatCurrency(v).replace(",", "")} />
                    <Tooltip
                      formatter={(value: any) => formatCurrency(value as number)}
                      contentStyle={{ borderRadius: "8px", border: "1px solid hsl(var(--border))" }}
                    />
                    <Legend />
                    <Area type="monotone" dataKey="balance" name="Valor nominal" fill="#10b981" stroke="#10b981" fillOpacity={0.15} strokeWidth={2} />
                    <Line type="monotone" dataKey="realValue" name="Valor real" stroke="#f59e0b" strokeWidth={2} strokeDasharray="5 5" dot={false} />
                    <Bar dataKey="contributed" name="Aportado" fill="#3b82f6" opacity={0.3} radius={[2, 2, 0, 0]} />
                  </ComposedChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          {lastRow && (
            <div className="grid gap-4 md:grid-cols-4">
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-xs text-muted-foreground">Total acumulado</CardTitle></CardHeader>
                <CardContent><p className="text-xl font-bold text-emerald-600">{formatCurrency(lastRow.balance)}</p></CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-xs text-muted-foreground">Total aportado</CardTitle></CardHeader>
                <CardContent><p className="text-xl font-bold">{formatCurrency(lastRow.contributed)}</p></CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-xs text-muted-foreground">Intereses generados</CardTitle></CardHeader>
                <CardContent><p className="text-xl font-bold text-blue-600">{formatCurrency(lastRow.interest)}</p></CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-xs text-muted-foreground">Valor real (hoy)</CardTitle></CardHeader>
                <CardContent><p className="text-xl font-bold text-amber-600">{formatCurrency(lastRow.realValue)}</p></CardContent>
              </Card>
            </div>
          )}
        </TabsContent>

        <TabsContent value="debt" className="space-y-6 mt-6">
          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-1">
              <CardHeader>
                <CardTitle>Parámetros de deuda</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <div className="flex justify-between"><Label>Deuda total</Label><span className="text-sm font-medium">{formatCurrency(debt)}</span></div>
                  <input type="range" value={debt} onChange={(e) => setDebt(Number(e.target.value))} min={1000} max={500000} step={1000} className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer accent-primary" />
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between"><Label>Pago mensual</Label><span className="text-sm font-medium">{formatCurrency(debtPayment)}</span></div>
                  <input type="range" value={debtPayment} onChange={(e) => setDebtPayment(Number(e.target.value))} min={500} max={50000} step={500} className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer accent-primary" />
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between"><Label>Tasa de interés anual</Label><span className="text-sm font-medium">{debtRate}%</span></div>
                  <input type="range" value={debtRate} onChange={(e) => setDebtRate(Number(e.target.value))} min={1} max={50} step={0.5} className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer accent-primary" />
                </div>
              </CardContent>
            </Card>

            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Plan de pago</CardTitle>
                <CardDescription>Saldo restante y progreso de pago</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={320}>
                  <BarChart data={debtData}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis dataKey="month" className="text-xs" tickFormatter={(v) => `M ${v}`} />
                    <YAxis className="text-xs" tickFormatter={(v) => formatCurrency(v).replace(",", "")} />
                    <Tooltip
                      formatter={(value: any) => formatCurrency(value as number)}
                      contentStyle={{ borderRadius: "8px", border: "1px solid hsl(var(--border))" }}
                    />
                    <Legend />
                    <Bar dataKey="paid" name="Total pagado" fill="#10b981" radius={[4, 4, 0, 0]} stackId="a" />
                    <Bar dataKey="balance" name="Saldo restante" fill="#ef4444" radius={[4, 4, 0, 0]} stackId="a" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          {debtLast && (
            <div className="grid gap-4 md:grid-cols-3">
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-xs text-muted-foreground">Tiempo para liquidar</CardTitle></CardHeader>
                <CardContent><p className="text-xl font-bold">{Math.ceil(debtLast.month / 12)} años ({debtLast.month} meses)</p></CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-xs text-muted-foreground">Total a pagar</CardTitle></CardHeader>
                <CardContent><p className="text-xl font-bold text-red-600">{formatCurrency(debtLast.paid)}</p></CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-xs text-muted-foreground">Intereses totales</CardTitle></CardHeader>
                <CardContent><p className="text-xl font-bold text-amber-600">{formatCurrency(debtLast.interestPaid)}</p></CardContent>
              </Card>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
