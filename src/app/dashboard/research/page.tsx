"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { RefreshCw, LineChart, Plus } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { PageHeader, EmptyState } from "@/components/finance/primitives"
import { CurrencyDisplay } from "@/components/finance/currency-display"
import { FormField } from "@/components/finance/form-field"
import { CreateDialog } from "@/components/finance/create-dialog"
import { VerdictBadge } from "@/components/research/verdict-badge"
import { useT } from "@/components/i18n-provider"
import { Disclaimer } from "@/components/finance/disclaimer"
import type { CompanyRow } from "@/lib/stocks/types"

const pct = (n: number | null) => (n == null ? "—" : `${n >= 0 ? "+" : ""}${n.toFixed(1)}%`)
const ratio = (n: number | null) => (n == null ? "—" : n.toFixed(1))

export default function ResearchPage() {
  const t = useT()
  const [companies, setCompanies] = useState<CompanyRow[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)

  const load = useCallback(() => {
    fetch("/api/stocks")
      .then((r) => r.json())
      .then((data) => setCompanies(Array.isArray(data) ? data : []))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => { load() }, [load])

  async function addCompany(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSaving(true)
    const form = new FormData(e.currentTarget)
    const res = await fetch("/api/stocks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ticker: form.get("ticker"),
        name: (form.get("name") as string) || undefined,
        moatScore: Number(form.get("moatScore") || 0),
        sectorPe: form.get("sectorPe") ? Number(form.get("sectorPe")) : undefined,
      }),
    })
    setSaving(false)
    if (res.ok) {
      toast.success(t("research.added"))
      setOpen(false)
      load()
    } else {
      toast.error(t("research.addError"))
    }
  }

  async function refreshAll() {
    setBusy(true)
    const res = await fetch("/api/stocks/refresh-all", { method: "POST" })
    setBusy(false)
    if (res.ok) { toast.success(t("research.refreshed")); load() }
    else toast.error(t("research.refreshError"))
  }

  return (
    <div className="animate-rise space-y-5">
      <Disclaimer textKey="disclaimer.financial" />
      <PageHeader
        title={t("research.title")}
        description={t("research.desc")}
        actions={
          <>
            <Button variant="ghost" size="sm" className="gap-1.5 text-muted hover:text-foreground" onClick={refreshAll} disabled={busy}>
              <RefreshCw className={`h-3.5 w-3.5 ${busy ? "animate-spin" : ""}`} aria-hidden />
              {busy ? t("research.refreshing") : t("research.refreshAll")}
            </Button>
            <CreateDialog label={t("research.add")} title={t("research.addTitle")} open={open} onOpenChange={setOpen}>
              <form onSubmit={addCompany} className="space-y-4">
                <FormField label={t("research.field.ticker")} htmlFor="research-ticker">
                  <Input id="research-ticker" name="ticker" placeholder="AAPL" required maxLength={20} className="border-line bg-surface uppercase" />
                </FormField>
                <FormField label={t("research.field.name")} htmlFor="research-name">
                  <Input id="research-name" name="name" placeholder="Apple Inc." className="border-line bg-surface" />
                </FormField>
                <div className="grid grid-cols-2 gap-4">
                  <FormField label={t("research.field.moat")} htmlFor="research-moat">
                    <Input id="research-moat" name="moatScore" type="number" min={0} max={5} defaultValue={3} className="tnum border-line bg-surface" />
                  </FormField>
                  <FormField label={t("research.field.sectorPe")} htmlFor="research-sector-pe">
                    <Input id="research-sector-pe" name="sectorPe" type="number" step="0.1" className="tnum border-line bg-surface" />
                  </FormField>
                </div>
                <Button type="submit" className="w-full" disabled={saving}>
                  {saving ? t("research.adding") : t("research.add")}
                </Button>
              </form>
            </CreateDialog>
          </>
        }
      />

      {loading ? (
        <div className="h-40 animate-pulse rounded-lg bg-muted-faint" aria-busy="true" />
      ) : companies.length === 0 ? (
        <div className="rounded-lg border border-line bg-surface shadow-card">
          <EmptyState icon={LineChart} title={t("research.empty.title")} hint={t("research.empty.hint")} />
        </div>
      ) : (
        <section aria-label={t("research.title")} className="overflow-hidden rounded-lg border border-line bg-surface shadow-card">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line bg-muted-faint text-left text-[13px] text-muted">
                  <th scope="col" className="px-4 py-2 font-medium">{t("research.col.company")}</th>
                  <th scope="col" className="hidden px-4 py-2 text-right font-medium sm:table-cell">{t("research.col.price")}</th>
                  <th scope="col" className="hidden px-4 py-2 text-right font-medium md:table-cell">{t("research.col.growth")}</th>
                  <th scope="col" className="hidden px-4 py-2 text-right font-medium md:table-cell">{t("research.col.margin")}</th>
                  <th scope="col" className="hidden px-4 py-2 text-right font-medium lg:table-cell">{t("research.col.debt")}</th>
                  <th scope="col" className="hidden px-4 py-2 text-right font-medium lg:table-cell">{t("research.col.pe")}</th>
                  <th scope="col" className="px-4 py-2 text-right font-medium">{t("research.col.score")}</th>
                  <th scope="col" className="px-4 py-2 font-medium">{t("research.col.verdict")}</th>
                </tr>
              </thead>
              <tbody>
                {companies.map((c) => (
                  <tr key={c.id} className="border-b border-soft last:border-0 hover:bg-hover">
                    <td className="px-4 py-3">
                      <Link href={`/dashboard/research/${c.id}`} className="group block">
                        <span className="block font-medium group-hover:text-primary">{c.ticker} <span className="text-[13px] font-normal text-muted">{c.name}</span></span>
                        <span className="block text-xs text-muted">{c.sector || c.exchange || "—"}</span>
                      </Link>
                    </td>
                    <td className="hidden px-4 py-3 text-right sm:table-cell">
                      {c.price == null ? <span className="text-muted">—</span> : <CurrencyDisplay value={c.price} currency={c.currency} />}
                    </td>
                    <td className="tnum hidden px-4 py-3 text-right md:table-cell">{pct(c.analysis.derived.revenueCagr)}</td>
                    <td className="tnum hidden px-4 py-3 text-right md:table-cell">{c.analysis.derived.netMargin == null ? "—" : `${c.analysis.derived.netMargin.toFixed(1)}%`}</td>
                    <td className="tnum hidden px-4 py-3 text-right lg:table-cell">{ratio(c.analysis.derived.debtToEbitda)}</td>
                    <td className="tnum hidden px-4 py-3 text-right lg:table-cell">{c.peRatio == null ? "—" : c.peRatio.toFixed(1)}</td>
                    <td className="tnum px-4 py-3 text-right font-semibold">{c.analysis.score ?? "—"}</td>
                    <td className="px-4 py-3"><VerdictBadge verdict={c.analysis.verdict} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <p className="flex items-center gap-1.5 text-xs text-muted">
        <Plus className="h-3 w-3" aria-hidden />
        {t("research.providerHint")}
      </p>
    </div>
  )
}
