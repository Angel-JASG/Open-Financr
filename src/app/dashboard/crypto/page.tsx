"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { Plus, Trash2, TrendingUp, TrendingDown, Bitcoin } from "lucide-react"
import { toast } from "sonner"

const triggerClass = "inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 h-9"

const ICONS: Record<string, string> = { BTC: "₿", ETH: "Ξ", SOL: "◎", USDT: "₮", USDC: "$", XRP: "✕", ADA: "₳" }

export default function CryptoPage() {
  const router = useRouter()
  const [holdings, setHoldings] = useState<any[]>([])
  const [prices, setPrices] = useState<Record<string, { usd: number; mxn: number; usd_24h_change: number }>>({})
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [loadingPrices, setLoadingPrices] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    fetch("/api/crypto").then((r) => r.json()).then(setHoldings)
  }, [])

  useEffect(() => {
    if (holdings.length === 0) return
    setLoadingPrices(true)
    setError("")
    const symbols = [...new Set(holdings.map((h) => h.symbol.toLowerCase()))].join(",")
    fetch(`/api/market?type=crypto&ids=${symbols}`)
      .then(async (r) => {
        const data = await r.json()
        if (data.error) { setError(data.error); return }
        setPrices(data)
      })
      .catch(() => setError("No se pudieron cargar precios. Reintenta."))
      .finally(() => setLoadingPrices(false))
  }, [holdings])

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setLoading(true)
    const form = new FormData(e.currentTarget)
    const res = await fetch("/api/crypto", {
      method: "POST",
      body: JSON.stringify({
        symbol: (form.get("symbol") as string).toUpperCase(),
        name: form.get("name"),
        amount: parseFloat(form.get("amount") as string),
        purchasePrice: parseFloat(form.get("purchasePrice") as string),
      }),
      headers: { "Content-Type": "application/json" },
    })
    setLoading(false)
    if (res.ok) { toast.success("Holding agregado"); setOpen(false); router.refresh() } else toast.error("Error")
  }

  async function deleteHolding(id: string) {
    const res = await fetch(`/api/crypto/${id}`, { method: "DELETE" })
    if (res.ok) { setHoldings((p) => p.filter((h) => h.id !== id)); toast.success("Eliminado") }
    else toast.error("Error al eliminar")
  }

  const totalInvested = holdings.reduce((s, h) => s + Number(h.amount) * Number(h.purchasePrice), 0)
  const totalCurrent = holdings.reduce((s, h) => {
    const price = prices[h.symbol.toLowerCase()]?.usd || 0
    return s + Number(h.amount) * price
  }, 0)
  const totalPnl = totalCurrent - totalInvested
  const totalPnlPercent = totalInvested > 0 ? ((totalPnl / totalInvested) * 100) : 0

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Crypto Portfolio</h1>
          <p className="text-muted-foreground">Precios en tiempo real vía CoinGecko</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger className={triggerClass}><Plus className="h-4 w-4" /> Agregar</DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Agregar criptomoneda</DialogTitle></DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2"><Label>Símbolo</Label><Input name="symbol" placeholder="BTC" required maxLength={10} /></div>
                <div className="space-y-2"><Label>Nombre</Label><Input name="name" placeholder="Bitcoin" required /></div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2"><Label>Cantidad</Label><Input name="amount" type="number" step="0.00000001" required placeholder="0.00" /></div>
                <div className="space-y-2"><Label>Precio prom. compra (USD)</Label><Input name="purchasePrice" type="number" step="0.01" required placeholder="0.00" /></div>
              </div>
              <Button type="submit" className="w-full" disabled={loading}>{loading ? "Agregando..." : "Agregar"}</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {error && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 dark:bg-amber-950/30 px-4 py-2 text-sm text-amber-700 dark:text-amber-300">{error}</div>
      )}

      {holdings.length > 0 && (
        <div className="grid gap-4 md:grid-cols-3">
          <Card><CardHeader className="pb-2"><CardTitle className="text-xs text-muted-foreground">Total invertido</CardTitle></CardHeader>
            <CardContent>{loadingPrices ? <Skeleton className="h-7 w-24" /> : <p className="text-xl font-bold">${totalInvested.toLocaleString("en-US", { minimumFractionDigits: 2 })} USD</p>}</CardContent>
          </Card>
          <Card><CardHeader className="pb-2"><CardTitle className="text-xs text-muted-foreground">Valor actual</CardTitle></CardHeader>
            <CardContent>{loadingPrices ? <Skeleton className="h-7 w-24" /> : <p className="text-xl font-bold">${totalCurrent.toLocaleString("en-US", { minimumFractionDigits: 2 })} USD</p>}</CardContent>
          </Card>
          <Card><CardHeader className="pb-2"><CardTitle className="text-xs text-muted-foreground">Ganancia/Pérdida</CardTitle></CardHeader>
            <CardContent>
              {loadingPrices ? <Skeleton className="h-7 w-24" /> : (
                <div className="flex items-center gap-2">
                  <p className={`text-xl font-bold ${totalPnl >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                    {totalPnl >= 0 ? "+" : "-"}${Math.abs(totalPnl).toLocaleString("en-US", { minimumFractionDigits: 2 })}
                  </p>
                  <Badge className={totalPnl >= 0 ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"}>
                    {totalPnl >= 0 ? <TrendingUp className="h-3 w-3 mr-1" /> : <TrendingDown className="h-3 w-3 mr-1" />}
                    {totalPnlPercent.toFixed(2)}%
                  </Badge>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      <div className="space-y-3">
        {holdings.map((h) => {
          const sym = h.symbol.toLowerCase()
          const price = prices[sym]?.usd
          const change24h = prices[sym]?.usd_24h_change
          const value = price ? Number(h.amount) * price : null
          const invested = Number(h.amount) * Number(h.purchasePrice)
          const pnl = value !== null ? value - invested : null
          const pnlPercent = invested > 0 && pnl !== null ? (pnl / invested) * 100 : null

          return (
            <Card key={h.id}>
              <CardContent className="flex items-center justify-between p-4">
                <div className="flex items-center gap-4 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-950 text-lg font-bold text-amber-700">
                    {ICONS[h.symbol] || h.symbol[0]}
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold truncate">{h.name} <span className="text-muted-foreground text-sm">({h.symbol})</span></p>
                    <p className="text-xs text-muted-foreground">
                      {Number(h.amount)} {h.symbol} · Compra: ${Number(h.purchasePrice).toLocaleString("en-US")}
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0 ml-4">
                  {loadingPrices ? (
                    <Skeleton className="h-5 w-20 mb-1" />
                  ) : price ? (
                    <>
                      <p className="font-semibold">${(Number(h.amount) * price).toLocaleString("en-US", { minimumFractionDigits: 2 })}</p>
                      <div className="flex items-center gap-2 justify-end">
                        <p className="text-xs text-muted-foreground">${price.toLocaleString("en-US")}</p>
                        {change24h !== undefined && (
                          <Badge className={`text-[10px] ${change24h >= 0 ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"}`}>
                            {change24h >= 0 ? "+" : ""}{change24h.toFixed(2)}%
                          </Badge>
                        )}
                        {pnlPercent !== null && (
                          <Badge className={`text-[10px] ${pnlPercent >= 0 ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"}`}>
                            {pnlPercent >= 0 ? "+" : ""}{pnlPercent.toFixed(1)}%
                          </Badge>
                        )}
                      </div>
                    </>
                  ) : (
                    <p className="text-sm text-muted-foreground">Sin precio</p>
                  )}
                </div>
                <Button variant="ghost" size="icon" className="h-8 w-8 ml-2 shrink-0" onClick={() => deleteHolding(h.id)}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </CardContent>
            </Card>
          )
        })}
        {holdings.length === 0 && (
          <Card><CardContent className="py-16 text-center text-muted-foreground">Sin criptomonedas. Agrega tu portafolio para ver precios en tiempo real.</CardContent></Card>
        )}
      </div>
    </div>
  )
}
