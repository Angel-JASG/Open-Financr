"use client"

import { useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { FormField } from "@/components/finance/form-field"
import { NativeSelect } from "@/components/finance/native-select"
import { useT } from "@/components/i18n-provider"
import type { CompanyRow } from "@/lib/stocks/types"

export function ReviewsSection({ company, onSaved }: { company: CompanyRow; onSaved: () => void }) {
  const t = useT()
  const [saving, setSaving] = useState(false)
  const reviews = company.reviews ?? []

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSaving(true)
    const f = new FormData(e.currentTarget)
    const res = await fetch(`/api/stocks/${company.id}/reviews`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ summary: f.get("summary"), action: f.get("action") || "hold" }),
    })
    setSaving(false)
    if (res.ok) {
      toast.success(t("research.review.added"))
      ;(e.target as HTMLFormElement).reset()
      onSaved()
    } else {
      toast.error(t("research.error"))
    }
  }

  return (
    <section className="rounded-lg border border-line bg-surface p-4 shadow-card">
      <h2 className="mb-3 text-sm font-semibold tracking-tight">{t("research.review.title")}</h2>
      {reviews.length === 0 ? (
        <p className="mb-4 text-sm text-muted">{t("research.review.empty")}</p>
      ) : (
        <ul className="mb-4 space-y-2">
          {reviews.map((r) => (
            <li key={r.id} className="rounded-md border border-soft bg-background px-3 py-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-muted">{new Date(r.date).toLocaleDateString()}</span>
                <span className="text-xs font-medium text-muted">{t(`research.review.action.${r.action}` as "research.review.action.buy")}</span>
              </div>
              <p className="mt-1 text-sm">{r.summary}</p>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={submit} className="space-y-3">
        <FormField label={t("research.review.summary")} htmlFor="rev-summary">
          <Textarea id="rev-summary" name="summary" rows={2} required className="border-line bg-surface" />
        </FormField>
        <FormField label={t("research.review.action")} htmlFor="rev-action">
          <NativeSelect id="rev-action" name="action" defaultValue="hold">
            <option value="buy">{t("research.review.action.buy")}</option>
            <option value="hold">{t("research.review.action.hold")}</option>
            <option value="sell">{t("research.review.action.sell")}</option>
          </NativeSelect>
        </FormField>
        <Button type="submit" size="sm" disabled={saving}>{saving ? t("research.saving") : t("research.review.add")}</Button>
      </form>
    </section>
  )
}
