"use client"

import { useState, useEffect, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Plus, Trash2, TrendingUp, TrendingDown, Bitcoin, RefreshCw } from "lucide-react"
import { toast } from "sonner"
import { PageHeader, Metric, EmptyState } from "@/components/finance/primitives"
import { CurrencyDisplay } from "@/components/finance/currency-display"
import { FormField } from "@/components/finance/form-field"
import { useT } from "@/components/i18n-provider"

const triggerClass = "inline-flex items-center justify-center gap-2 rounded-md bg-primary px-3 py-2 text-[13px] font-medium text-primary-foreground hover:bg-primary/90 h-8"

const ICONS: Record<string, string> = { BTC: "₿", ETH: "Ξ", SOL: "◎", USDT: "₮", USDC: "$", XRP: "✕", ADA: "₳" }

// CoinGecko ID mapping for common symbols
const SYMBOL_TO_COINGECKO: Record<string, string> = {
  btc: "bitcoin", eth: "ethereum", sol: "solana", usdt: "tether", usdc: "usd-coin",
  xrp: "ripple", ada: "cardano", dot: "polkadot", doge: "dogecoin", avax: "avalanche-2",
}

type CryptoPrice = { usd: number; mxn: number; usd_24h_change: number }
type Holding = {
  id: string
  symbol: string
  name: string
  amount: number | string
  purchasePrice: number | string
  purchaseCurrency?: string
}

interface CachedPrices {
  data: Record<string, CryptoPrice>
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

function setCachedPrices(data: Record<string, CryptoPrice>) {
  localStorage.setItem("of_crypto_prices", JSON.stringify({ data, ts: Date.now() }))
}

export default function CryptoPage() {
  const t = useT()
  const [holdings, setHoldings] = useState<Holding[]>([])
  const [prices, setPrices] = useState<Record<string, CryptoPrice>>({})
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [loadingPrices, setLoadingPrices] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    fetch("/api/crypto").then((r) => r.json()).then(setHoldings)
  }, [])

  const fetchPrices = useCallback(async (force = false) => {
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
        setError(t("crypto.errLimited"))
      } else {
        setPrices(data)
        setCachedPrices(data)
        setError("")
      }
    } catch {
      setError(t("crypto.errLoad"))
    } finally {
      setLoadingPrices(false)
    }
  }, [holdings, t])

  useEffect(() => {
    void (async () => {
      await Promise.resolve()
      void fetchPrices()
    })()
  }, [fetchPrices])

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
      toast.success(t("crypto.added"))
      setOpen(false)
      const updated = await fetch("/api/crypto").then((r) => r.json())
      setHoldings(updated)
    } else toast.error(t("crypto.error"))
  }

  async function deleteHolding(id: string) {
    const res = await fetch(`/api/crypto/${id}`, { method: "DELETE" })
    if (res.ok) { setHoldings((p) => p.filter((h) => h.id !== id)); toast.success(t("crypto.deleted")) }
    else toast.error(t("crypto.deleteError"))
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
      <PageHeader
        title={t("crypto.title")}
        description={t("crypto.desc")}
        actions={
          <>
            <Button variant="ghost" size="sm" className="gap-1.5 text-muted hover:text-foreground" onClick={() => fetchPrices(true)} disabled={loadingPrices} aria-label={t("crypto.refreshAria")}>
              <RefreshCw className={`h-3.5 w-3.5 ${loadingPrices ? "animate-spin" : ""}`} aria-hidden />
              {loadingPrices ? t("crypto.refreshing") : t("crypto.refresh")}
            </Button>
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger className={triggerClass} aria-label={t("crypto.addAria")}><Plus className="h-4 w-4" aria-hidden /> {t("crypto.add")}</DialogTrigger>
              <DialogContent className="border-line bg-elevated">
                <DialogHeader><DialogTitle>{t("crypto.addTitle")}</DialogTitle></DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <FormField label={t("crypto.field.symbol")} htmlFor="crypto-symbol">
                      <Input id="crypto-symbol" name="symbol" placeholder="BTC" required maxLength={10} className="border-line bg-surface" />
                    </FormField>
                    <FormField label={t("crypto.field.name")} htmlFor="crypto-name">
                      <Input id="crypto-name" name="name" placeholder="Bitcoin" required className="border-line bg-surface" />
                    </FormField>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <FormField label={t("crypto.field.amount")} htmlFor="crypto-amount">
                      <Input id="crypto-amount" name="amount" type="number" step="0.00000001" required placeholder="0.00" className="tnum border-line bg-surface" />
                    </FormField>
                    <FormField label={t("crypto.field.purchasePrice")} htmlFor="crypto-price">
                      <Input id="crypto-price" name="purchasePrice" type="number" step="0.01" required placeholder="0.00" className="tnum border-line bg-surface" />
                    </FormField>
                  </div>
                  <Button type="submit" className="w-full" disabled={loading}>{loading ? t("crypto.adding") : t("crypto.add")}</Button>
                </form>
              </DialogContent>
            </Dialog>
          </>
        }
      />

      {error && (
        <p role="alert" className="rounded-lg border border-line bg-warning-soft px-4 py-2 text-sm text-warning">{error}</p>
      )}

      <section aria-label={t("crypto.portfolio")} className="rounded-lg border border-line bg-surface p-5 shadow-card">
        {loadingPrices && totalCurrent === 0 && holdings.length > 0 ? (
          <div className="space-y-2" aria-label={t("crypto.loadingPortfolio")} aria-busy="true">
            <div className="h-4 w-32 animate-pulse rounded-md bg-muted-faint" />
            <div className="h-9 w-56 animate-pulse rounded-md bg-muted-faint" />
          </div>
        ) : (
          <Metric
            label={t("crypto.portfolio")}
            value={<CurrencyDisplay value={totalCurrent} currency="USD" tone="neutral" />}
            sub={
              <span className="tnum flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="text-muted">{t("crypto.invested")} <CurrencyDisplay value={totalInvested} currency="USD" tone="neutral" className="font-normal" /></span>
                <span className={totalPnl >= 0 ? "text-income" : "text-expense"}>
                  {totalPnl >= 0 ? "+" : "−"}${Math.abs(totalPnl).toLocaleString("en-US", { minimumFractionDigits: 2 })} ({totalPnlPercent.toFixed(2)}%)
                </span>
              </span>
            }
          />
        )}
      </section>

      {holdings.length === 0 ? (
        <div className="rounded-lg border border-line bg-surface shadow-card">
          <EmptyState icon={Bitcoin} title={t("crypto.empty.title")} hint={t("crypto.empty.hint")} />
        </div>
      ) : (
        <section aria-label={t("crypto.holdingsAria")} className="overflow-hidden rounded-lg border border-line bg-surface shadow-card">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line bg-muted-faint text-left text-[13px] text-muted">
                  <th scope="col" className="px-4 py-2 font-medium">{t("crypto.col.asset")}</th>
                  <th scope="col" className="hidden px-4 py-2 text-right font-medium md:table-cell">{t("crypto.col.price")}</th>
                  <th scope="col" className="hidden px-4 py-2 text-right font-medium lg:table-cell">{t("crypto.col.change24h")}</th>
                  <th scope="col" className="px-4 py-2 text-right font-medium">{t("crypto.col.value")}</th>
                  <th scope="col" className="hidden px-4 py-2 text-right font-medium sm:table-cell">{t("crypto.col.pnl")}</th>
                  <th scope="col" className="w-10 px-2 py-2"><span className="sr-only">{t("crypto.col.actions")}</span></th>
                </tr>
              </thead>
              <tbody>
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
                    <tr key={h.id} className="border-b border-soft last:border-0">
                      <td className="px-4 py-3">
                        <span className="flex items-center gap-3">
                          <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-sm font-bold text-primary">
                            {ICONS[h.symbol] || h.symbol[0]}
                          </span>
                          <span className="min-w-0">
                            <span className="block truncate font-medium">{h.name} <span className="text-[13px] text-muted">({h.symbol})</span></span>
                            <span className="tnum block text-xs text-muted">
                              {Number(h.amount)} {h.symbol} · {t("crypto.purchase")} ${Number(h.purchasePrice).toLocaleString("en-US")}
                            </span>
                            {!hasLivePrice && <span className="text-[11px] text-muted">{t("crypto.reference")}</span>}
                          </span>
                        </span>
                      </td>
                      <td className="hidden px-4 py-3 text-right md:table-cell">
                        {loadingPrices && !hasLivePrice ? (
                          <span className="ml-auto block h-5 w-20 animate-pulse rounded-md bg-muted-faint" aria-hidden />
                        ) : (
                          <CurrencyDisplay value={displayPrice} currency="USD" tone="neutral" />
                        )}
                      </td>
                      <td className="hidden px-4 py-3 text-right lg:table-cell">
                        {hasLivePrice && change24h !== undefined ? (
                          <span className={`tnum inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${change24h >= 0 ? "bg-income-soft text-income" : "bg-expense-soft text-expense"}`}>
                            {change24h >= 0 ? <TrendingUp className="h-3 w-3" aria-hidden /> : <TrendingDown className="h-3 w-3" aria-hidden />}
                            {change24h >= 0 ? "+" : ""}{change24h.toFixed(2)}%
                          </span>
                        ) : (
                          <span className="text-xs text-muted">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {loadingPrices && !hasLivePrice ? (
                          <span className="ml-auto block h-5 w-20 animate-pulse rounded-md bg-muted-faint" aria-hidden />
                        ) : (
                          <CurrencyDisplay value={value} currency="USD" tone="neutral" className="font-semibold" />
                        )}
                        <span className="tnum block text-xs text-muted md:hidden">
                          ${displayPrice.toLocaleString("en-US")}
                          {hasLivePrice && change24h !== undefined && (
                            <span className={change24h >= 0 ? "text-income" : "text-expense"}> ({change24h >= 0 ? "+" : ""}{change24h.toFixed(2)}%)</span>
                          )}
                        </span>
                      </td>
                      <td className="hidden px-4 py-3 text-right sm:table-cell">
                        <span className={`tnum text-[13px] font-medium ${pnlPercent >= 0 ? "text-income" : "text-expense"}`}>
                          {pnlPercent >= 0 ? "+" : ""}{pnlPercent.toFixed(1)}%
                        </span>
                      </td>
                      <td className="px-2 py-3 text-right">
                        <Button variant="ghost" size="icon" className="h-8 w-8 hover:text-danger" onClick={() => deleteHolding(h.id)} aria-label={t("crypto.deleteAria", { name: h.name })}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  )
}
