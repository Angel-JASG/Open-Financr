"use client"

import { useCallback, useEffect, useState } from "react"
import { Briefcase } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { PageHeader, Metric, EmptyState } from "@/components/finance/primitives"
import { CurrencyDisplay } from "@/components/finance/currency-display"
import { FormField } from "@/components/finance/form-field"
import { NativeSelect } from "@/components/finance/native-select"
import { CreateDialog } from "@/components/finance/create-dialog"
import { ConfirmDelete } from "@/components/finance/confirm-delete"
import { useT } from "@/components/i18n-provider"
import { Disclaimer } from "@/components/finance/disclaimer"
import type { CompanyRow, PositionRow } from "@/lib/stocks/types"

type AccountOption = { id: string; name: string }

export default function PortfolioPage() {
  const t = useT()
  const [positions, setPositions] = useState<PositionRow[]>([])
  const [companies, setCompanies] = useState<CompanyRow[]>([])
  const [accounts, setAccounts] = useState<AccountOption[]>([])
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)

  const load = useCallback(() => {
    Promise.all([
      fetch("/api/portfolio").then((r) => r.json()),
      fetch("/api/stocks").then((r) => r.json()),
      fetch("/api/accounts").then((r) => r.json()),
    ])
      .then(([p, c, a]) => {
        setPositions(Array.isArray(p) ? p : [])
        setCompanies(Array.isArray(c) ? c : [])
        setAccounts(Array.isArray(a) ? a : [])
      })
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => { load() }, [load])

  async function addPosition(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSaving(true)
    const f = new FormData(e.currentTarget)
    const res = await fetch("/api/portfolio", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        companyId: f.get("companyId"),
        accountId: f.get("accountId") || undefined,
        shares: Number(f.get("shares")),
        purchasePrice: Number(f.get("purchasePrice")),
        notes: f.get("notes") || undefined,
      }),
    })
    setSaving(false)
    if (res.ok) { toast.success(t("portfolio.added")); setOpen(false); load() }
    else toast.error(t("portfolio.addError"))
  }

  const invested = positions.reduce((s, p) => s + Number(p.shares) * Number(p.purchasePrice), 0)
  const value = positions.reduce((s, p) => s + Number(p.shares) * Number(p.company.price ?? p.purchasePrice), 0)
  const pnl = value - invested
  const pnlPct = invested > 0 ? (pnl / invested) * 100 : 0

  return (
    <div className="animate-rise space-y-5">
      <Disclaimer textKey="disclaimer.financial" />
      <PageHeader
        title={t("portfolio.title")}
        description={t("portfolio.desc")}
        actions={
          <CreateDialog label={t("portfolio.add")} title={t("portfolio.addTitle")} open={open} onOpenChange={setOpen}>
            <form onSubmit={addPosition} className="space-y-4">
              <FormField label={t("portfolio.field.company")} htmlFor="pos-company">
                <NativeSelect id="pos-company" name="companyId" required>
                  {companies.map((c) => <option key={c.id} value={c.id}>{c.ticker} — {c.name}</option>)}
                </NativeSelect>
              </FormField>
              <div className="grid grid-cols-2 gap-4">
                <FormField label={t("portfolio.field.shares")} htmlFor="pos-shares">
                  <Input id="pos-shares" name="shares" type="number" step="any" required className="tnum border-line bg-surface" />
                </FormField>
                <FormField label={t("portfolio.field.price")} htmlFor="pos-price">
                  <Input id="pos-price" name="purchasePrice" type="number" step="0.01" required className="tnum border-line bg-surface" />
                </FormField>
              </div>
              <FormField label={t("portfolio.field.account")} htmlFor="pos-account">
                <NativeSelect id="pos-account" name="accountId" defaultValue="">
                  <option value="">—</option>
                  {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                </NativeSelect>
              </FormField>
              <FormField label={t("portfolio.field.notes")} htmlFor="pos-notes">
                <Textarea id="pos-notes" name="notes" rows={2} className="border-line bg-surface" />
              </FormField>
              <Button type="submit" className="w-full" disabled={saving}>{saving ? t("research.saving") : t("portfolio.add")}</Button>
            </form>
          </CreateDialog>
        }
      />

      {loading ? (
        <div className="h-40 animate-pulse rounded-lg bg-muted-faint" aria-busy="true" />
      ) : positions.length === 0 ? (
        <div className="rounded-lg border border-line bg-surface shadow-card">
          <EmptyState icon={Briefcase} title={t("portfolio.empty.title")} hint={t("portfolio.empty.hint")} />
        </div>
      ) : (
        <>
          <section className="grid grid-cols-3 gap-5 rounded-lg border border-line bg-surface p-5 shadow-card">
            <Metric label={t("portfolio.invested")} value={<CurrencyDisplay value={invested} currency="USD" />} />
            <Metric label={t("portfolio.value")} value={<CurrencyDisplay value={value} currency="USD" />} />
            <Metric
              label={t("portfolio.pnl")}
              value={<CurrencyDisplay value={pnl} currency="USD" signed tone={pnl >= 0 ? "income" : "expense"} />}
              sub={`${pnl >= 0 ? "+" : ""}${pnlPct.toFixed(2)}%`}
            />
          </section>

          <section className="overflow-hidden rounded-lg border border-line bg-surface shadow-card">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-line bg-muted-faint text-left text-[13px] text-muted">
                    <th scope="col" className="px-4 py-2 font-medium">{t("portfolio.col.company")}</th>
                    <th scope="col" className="hidden px-4 py-2 text-right font-medium sm:table-cell">{t("portfolio.col.shares")}</th>
                    <th scope="col" className="hidden px-4 py-2 text-right font-medium sm:table-cell">{t("portfolio.col.avg")}</th>
                    <th scope="col" className="hidden px-4 py-2 text-right font-medium md:table-cell">{t("portfolio.col.price")}</th>
                    <th scope="col" className="px-4 py-2 text-right font-medium">{t("portfolio.col.value")}</th>
                    <th scope="col" className="hidden px-4 py-2 text-right font-medium md:table-cell">{t("portfolio.col.pnl")}</th>
                    <th scope="col" className="w-10 px-2 py-2"><span className="sr-only">{t("research.col.company")}</span></th>
                  </tr>
                </thead>
                <tbody>
                  {positions.map((p) => {
                    const avg = Number(p.purchasePrice)
                    const price = Number(p.company.price ?? p.purchasePrice)
                    const posValue = Number(p.shares) * price
                    const posPnl = Number(p.shares) * (price - avg)
                    const posPnlPct = avg > 0 ? ((price - avg) / avg) * 100 : 0
                    return (
                      <tr key={p.id} className="border-b border-soft last:border-0">
                        <td className="px-4 py-3">
                          <span className="block font-medium">{p.company.ticker} <span className="text-[13px] font-normal text-muted">{p.company.name}</span></span>
                          {p.account && <span className="block text-xs text-muted">{p.account.name}</span>}
                        </td>
                        <td className="tnum hidden px-4 py-3 text-right sm:table-cell">{Number(p.shares)}</td>
                        <td className="hidden px-4 py-3 text-right sm:table-cell"><CurrencyDisplay value={avg} currency={p.purchaseCurrency} /></td>
                        <td className="hidden px-4 py-3 text-right md:table-cell"><CurrencyDisplay value={price} currency={p.company.currency} /></td>
                        <td className="px-4 py-3 text-right"><CurrencyDisplay value={posValue} currency={p.company.currency} className="font-semibold" /></td>
                        <td className="hidden px-4 py-3 text-right md:table-cell">
                          <span className={`tnum text-[13px] font-medium ${posPnl >= 0 ? "text-income" : "text-expense"}`}>
                            {posPnl >= 0 ? "+" : "−"}{Math.abs(posPnlPct).toFixed(1)}%
                          </span>
                        </td>
                        <td className="px-2 py-3 text-right">
                          <ConfirmDelete
                            name={`${p.company.ticker} × ${Number(p.shares)}`}
                            onConfirm={async () => {
                              const res = await fetch(`/api/portfolio/${p.id}`, { method: "DELETE" })
                              if (res.ok) load()
                              else toast.error(t("portfolio.deleteError"))
                              return res
                            }}
                          />
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  )
}
