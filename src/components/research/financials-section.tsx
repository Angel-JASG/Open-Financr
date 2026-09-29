"use client"

import { useState } from "react"
import { toast } from "sonner"
import { Pencil, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { FormField } from "@/components/finance/form-field"
import { useT } from "@/components/i18n-provider"
import type { MessageKey } from "@/lib/i18n"
import type { CompanyFinancialRow, CompanyRow } from "@/lib/stocks/types"

const FIELDS: { name: keyof CompanyFinancialRow; label: MessageKey }[] = [
  { name: "revenue", label: "research.fin.revenue" },
  { name: "netIncome", label: "research.fin.netIncome" },
  { name: "fcf", label: "research.fin.fcf" },
  { name: "ebitda", label: "research.fin.ebitda" },
  { name: "debt", label: "research.fin.debt" },
  { name: "cash", label: "research.fin.cash" },
  { name: "equity", label: "research.fin.equity" },
  { name: "currentAssets", label: "research.fin.currentAssets" },
  { name: "currentLiabilities", label: "research.fin.currentLiabilities" },
  { name: "shares", label: "research.fin.shares" },
  { name: "dividendPerShare", label: "research.fin.dividend" },
]

export function FinancialsSection({ company, onSaved }: { company: CompanyRow; onSaved: () => void }) {
  const t = useT()
  const [editing, setEditing] = useState<CompanyFinancialRow | null>(null)
  const [saving, setSaving] = useState(false)
  const rows = company.financials ?? []

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSaving(true)
    const f = new FormData(e.currentTarget)
    const body: Record<string, number> = { year: Number(f.get("year")) }
    for (const { name } of FIELDS) {
      const v = String(f.get(name) ?? "").trim()
      body[name] = v ? Number(v) : 0
    }
    const res = await fetch(`/api/stocks/${company.id}/financials`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
    setSaving(false)
    if (res.ok) {
      toast.success(t("research.fin.saved"))
      setEditing(null)
      onSaved()
    } else {
      toast.error(t("research.fin.error"))
    }
  }

  async function remove(year: number) {
    const res = await fetch(`/api/stocks/${company.id}/financials?year=${year}`, { method: "DELETE" })
    if (res.ok) onSaved()
    else toast.error(t("research.fin.error"))
  }

  return (
    <section className="rounded-lg border border-line bg-surface p-4 shadow-card">
      <h2 className="mb-3 text-sm font-semibold tracking-tight">{t("research.detail.financials")}</h2>

      {rows.length === 0 ? (
        <p className="mb-4 text-sm text-muted">{t("research.fin.empty")}</p>
      ) : (
        <div className="mb-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line text-left text-[13px] text-muted">
                <th scope="col" className="py-2 pr-3 font-medium">{t("research.fin.year")}</th>
                <th scope="col" className="py-2 pr-3 text-right font-medium">{t("research.fin.revenue")}</th>
                <th scope="col" className="py-2 pr-3 text-right font-medium">{t("research.fin.netIncome")}</th>
                <th scope="col" className="py-2 pr-3 text-right font-medium">{t("research.fin.fcf")}</th>
                <th scope="col" className="py-2 pr-3 text-right font-medium">{t("research.fin.debt")}</th>
                <th scope="col" className="w-16 py-2"><span className="sr-only">{t("research.col.company")}</span></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-b border-soft last:border-0">
                  <td className="tnum py-2 pr-3 font-medium">{r.year}</td>
                  <td className="tnum py-2 pr-3 text-right">{r.revenue.toLocaleString("en-US")}</td>
                  <td className="tnum py-2 pr-3 text-right">{r.netIncome.toLocaleString("en-US")}</td>
                  <td className="tnum py-2 pr-3 text-right">{r.fcf.toLocaleString("en-US")}</td>
                  <td className="tnum py-2 pr-3 text-right">{r.debt.toLocaleString("en-US")}</td>
                  <td className="py-2 text-right">
                    <span className="inline-flex gap-1">
                      <button type="button" onClick={() => setEditing(r)} aria-label={`edit ${r.year}`} className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted hover:bg-hover hover:text-foreground">
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button type="button" onClick={() => remove(r.year)} aria-label={`delete ${r.year}`} className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted hover:bg-danger-soft hover:text-danger">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <form key={editing?.year ?? "new"} onSubmit={submit} className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-3">
          <FormField label={t("research.fin.year")} htmlFor="fin-year">
            <Input id="fin-year" name="year" type="number" required min={1900} max={2100} defaultValue={editing?.year ?? new Date().getFullYear() - 1} className="tnum border-line bg-surface" />
          </FormField>
          {FIELDS.map(({ name, label }) => (
            <FormField key={name} label={t(label)} htmlFor={`fin-${name}`}>
              <Input id={`fin-${name}`} name={name} type="number" step="any" defaultValue={editing ? String(editing[name]) : ""} className="tnum border-line bg-surface" />
            </FormField>
          ))}
        </div>
        <div className="flex gap-2">
          <Button type="submit" size="sm" disabled={saving}>{saving ? t("research.saving") : t("research.fin.add")}</Button>
          {editing && <Button type="button" size="sm" variant="outline" onClick={() => setEditing(null)}>{t("confirm.cancel")}</Button>}
        </div>
      </form>
    </section>
  )
}
