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
import { Plus, Trash2, TrendingUp, TrendingDown, Bitcoin, RefreshCw } from "lucide-react"
import { toast } from "sonner"

const triggerClass = "inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 h-9"

const ICONS: Record<string, string> = { BTC: "₿", ETH: "Ξ", SOL: "◎", USDT: "₮", USDC: "$", XRP: "✕", ADA: "₳" }

// CoinGecko ID mapping for common symbols
const SYMBOL_TO_COINGECKO: Record<string, string> = {
  btc: "bitcoin", eth: "ethereum", sol: "solana", usdt: "tether", usdc: "usd-coin",
  xrp: "ripple", ada: "cardano", dot: "polkadot", doge: "dogecoin", avax: "avalanche-2",
}

interface CachedPrices {
  data: Record<string, { usd: number; mxn: number; usd_24h_change: number }>
  ts: number
}

function getCachedPrices(): CachedPrices | null {
  try {
    const raw = localStorage.getItem("of_crypto_prices")
    if (!raw) return null
    const parsed = JSON.parse(raw) as CachedPrices
    // Cache válido por 5 minutos
    if (Date.now() - parsed.ts < 5 * 60 * 1000) return parsed
    return null
  } catch { return null }
}

function setCachedPrices(data: Record<string, any>) {
  localStorage.setItem("of_crypto_prices", JSON.stringify({ data, ts: Date.now() }))
}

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

  async function fetchPrices(force = false) {
    if (holdings.length === 0) return
    const cache = !force ? getCachedPrices() : null
    if (cache) {
      setPrices(cache.data)
      return
    }
    setLoadingPrices(true)
    setError("")
    const ids = [...new Set(holdings.map((h) => {
      const sym = h.symbol.toLowerCase()
      return SYMBOL_TO_COINGECKO[sym] || sym
    }))].join(",")
    try {
      const res = await fetch(`/api/market?type=crypto&ids=${ids}`)
      const data = await res.json()
      if (data.error) {
        setError("CoinGecko limitado. Mostrando precios de compra como referencia.")
      } else {
        setPrices(data)
        setCachedPrices(data)
        setError("")
      }
    } catch {
      setError("No se pudieron cargar precios. Mostrando precios de compra como referencia.")
    } finally {
      setLoadingPrices(false)
    }
  }

  useEffect(() => {
    fetchPrices()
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
    if (res.ok) {
      toast.success("Holding agregado")
      setOpen(false)
      const updated = await fetch("/api/crypto").then((r) => r.json())
      setHoldings(updated)
    } else toast.error("Error")
  }

  async function deleteHolding(id: string) {
    const res = await fetch(`/api/crypto/${id}`, { method: "DELETE" })
    if (res.ok) { setHoldings((p) => p.filter((h) => h.id !== id)); toast.success("Eliminado") }
    else toast.error("Error al eliminar")
  }

  const totalInvested = holdings.reduce((s, h) => s + Number(h.amount) * Number(h.purchasePrice), 0)
  const totalCurrent = holdings.reduce((s, h) => {
    const sym = h.symbol.toLowerCase()
    const cgId = SYMBOL_TO_COINGECKO[sym] || sym
    const price = prices[cgId]?.usd || 0
    return s + Number(h.amount) * price
  }, 0)
  const totalPnl = totalCurrent - totalInvested
  const totalPnlPercent = totalInvested > 0 ? ((totalPnl / totalInvested) * 100) : 0

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Crypto Portfolio</h1>
          <p className="text-muted-foreground">Seguimiento de tus criptomonedas</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="gap-1" onClick={() => fetchPrices(true)} disabled={loadingPrices}>
            <RefreshCw className={`h-4 w-4 ${loadingPrices ? "animate-spin" : ""}`} />
            Actualizar
          </Button>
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
      </div>

      {error && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 dark:bg-amber-950/30 px-4 py-2 text-sm text-amber-700 dark:text-amber-300">{error}</div>
      )}

      {holdings.length > 0 && (
        <div className="grid gap-4 md:grid-cols-3">
          <Card><CardHeader className="pb-2"><CardTitle className="text-xs text-muted-foreground">Total invertido</CardTitle></CardHeader>
            <CardContent><p className="text-xl font-bold">${totalInvested.toLocaleString("en-US", { minimumFractionDigits: 2 })} USD</p></CardContent>
          </Card>
          <Card><CardHeader className="pb-2"><CardTitle className="text-xs text-muted-foreground">Valor actual</CardTitle></CardHeader>
            <CardContent>
              {loadingPrices && totalCurrent === 0 ? <Skeleton className="h-7 w-24" /> : (
                <p className="text-xl font-bold">${totalCurrent.toLocaleString("en-US", { minimumFractionDigits: 2 })} USD</p>
              )}
            </CardContent>
          </Card>
          <Card><CardHeader className="pb-2"><CardTitle className="text-xs text-muted-foreground">Ganancia/Pérdida</CardTitle></CardHeader>
            <CardContent>
              {loadingPrices && totalCurrent === 0 ? <Skeleton className="h-7 w-24" /> : (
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
          const cgId = SYMBOL_TO_COINGECKO[sym] || sym
          const price = prices[cgId]?.usd
          const change24h = prices[cgId]?.usd_24h_change
          const fallbackPrice = Number(h.purchasePrice)
          const displayPrice = price || fallbackPrice
          const value = Number(h.amount) * displayPrice
          const invested = Number(h.amount) * Number(h.purchasePrice)
          const pnl = value - invested
          const pnlPercent = invested > 0 ? (pnl / invested) * 100 : 0
          const hasLivePrice = !!price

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
                  {loadingPrices && !hasLivePrice ? (
                    <Skeleton className="h-5 w-20 mb-1" />
                  ) : (
                    <>
                      <p className="font-semibold">${value.toLocaleString("en-US", { minimumFractionDigits: 2 })}</p>
                      <div className="flex items-center gap-2 justify-end">
                        <p className="text-xs text-muted-foreground">${displayPrice.toLocaleString("en-US")}{!hasLivePrice && " (compra)"}</p>
                        {hasLivePrice && change24h !== undefined && (
                          <Badge className={`text-[10px] ${change24h >= 0 ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"}`}>
                            {change24h >= 0 ? "+" : ""}{change24h.toFixed(2)}%
                          </Badge>
                        )}
                        <Badge className={`text-[10px] ${pnlPercent >= 0 ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"}`}>
                          {pnlPercent >= 0 ? "+" : ""}{pnlPercent.toFixed(1)}%
                        </Badge>
                      </div>
                    </>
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
          <Card>
            <CardContent className="py-16 text-center space-y-3">
              <Bitcoin className="h-12 w-12 mx-auto text-muted-foreground opacity-50" />
              <p className="text-muted-foreground">Sin criptomonedas.</p>
              <p className="text-sm text-muted-foreground">Agrega tu primer holding para empezar a trackear tu portfolio.</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
