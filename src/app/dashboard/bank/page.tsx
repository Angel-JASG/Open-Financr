"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Building2, CreditCard, Wallet, ArrowUpRight, ArrowDownRight, RefreshCw } from "lucide-react"
import { formatCurrency, formatDate } from "@/lib/utils"

type BankAccount = { id: string; bank: string; name: string; type: string; balance: number; currency: string; lastSync: string }
type BankTx = { id: string; date: string; description: string; amount: number; type: string; bank: string }

const BANK_ICONS: Record<string, string> = { checking: "🏦", credit: "💳", investment: "📈", digital: "🌐" }

export default function BankPage() {
  const [data, setData] = useState<{ accounts: BankAccount[]; recentTransactions: BankTx[]; totalBalance: number } | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const isDemo = process.env.NEXT_PUBLIC_DEMO_MODE === "true"

  useEffect(() => {
    fetch("/api/bank")
      .then(async (r) => { if (r.ok) setData(await r.json()); else setError("Modo demo deshabilitado") })
      .catch(() => setError("Error de conexión"))
      .finally(() => setLoading(false))
  }, [])

  if (!isDemo) {
    return (
      <div className="space-y-6">
        <div><h1 className="text-2xl font-bold tracking-tight">Conexión Bancaria</h1><p className="text-muted-foreground">Conecta tus cuentas bancarias reales</p></div>
        <Card>
          <CardContent className="py-12 text-center space-y-4">
            <Building2 className="h-12 w-12 mx-auto text-muted-foreground" />
            <p className="text-muted-foreground">El modo demo está deshabilitado en este entorno.</p>
            <p className="text-sm text-muted-foreground">Para activarlo, configura <code className="bg-muted px-1 rounded">NEXT_PUBLIC_DEMO_MODE=true</code> en .env</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Conexión Bancaria</h1>
          <p className="text-muted-foreground">Panel de demostración — datos simulados</p>
        </div>
        <Badge variant="outline" className="gap-1"><RefreshCw className="h-3 w-3" /> Última sinc: {new Date().toLocaleTimeString("es-MX")}</Badge>
      </div>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-3">
          <Skeleton className="h-32" /><Skeleton className="h-32" /><Skeleton className="h-32" />
        </div>
      ) : error ? (
        <Card><CardContent className="py-8 text-center text-muted-foreground">{error}</CardContent></Card>
      ) : data ? (
        <>
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-xs text-muted-foreground">Balance total conectado</CardTitle></CardHeader>
              <CardContent><p className="text-2xl font-bold text-emerald-600">{formatCurrency(data.totalBalance)}</p></CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-xs text-muted-foreground">Cuentas conectadas</CardTitle></CardHeader>
              <CardContent><p className="text-2xl font-bold">{data.accounts.length}</p></CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-xs text-muted-foreground">Última sincronización</CardTitle></CardHeader>
              <CardContent><p className="text-sm font-medium">{formatDate(new Date())}</p></CardContent>
            </Card>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {data.accounts.map((acc) => (
              <Card key={acc.id}>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">{BANK_ICONS[acc.type] || "🏦"}</span>
                    <div>
                      <CardTitle className="text-sm">{acc.bank}</CardTitle>
                      <p className="text-xs text-muted-foreground">{acc.name}</p>
                    </div>
                  </div>
                  <Badge variant="outline" className="text-[10px] capitalize">{acc.type}</Badge>
                </CardHeader>
                <CardContent>
                  <p className={`text-lg font-bold ${acc.balance >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                    {acc.balance >= 0 ? formatCurrency(acc.balance, acc.currency) : `-${formatCurrency(Math.abs(acc.balance), acc.currency)}`}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card>
            <CardHeader><CardTitle>Últimos movimientos</CardTitle></CardHeader>
            <CardContent>
              <div className="space-y-2">
                {data.recentTransactions.map((tx) => (
                  <div key={tx.id} className="flex items-center justify-between border-b pb-2 last:border-0">
                    <div className="flex items-center gap-2">
                      {tx.type === "income" ? <ArrowUpRight className="h-4 w-4 text-emerald-500" /> : <ArrowDownRight className="h-4 w-4 text-red-500" />}
                      <div>
                        <p className="text-sm">{tx.description}</p>
                        <p className="text-xs text-muted-foreground">{tx.bank} · {formatDate(tx.date)}</p>
                      </div>
                    </div>
                    <span className={`text-sm font-semibold ${tx.type === "income" ? "text-emerald-600" : "text-red-600"}`}>
                      {tx.type === "income" ? "+" : "-"}{formatCurrency(tx.amount)}
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </>
      ) : null}
    </div>
  )
}
