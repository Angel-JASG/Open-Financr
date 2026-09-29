"use client"

import { useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { FormField } from "@/components/finance/form-field"
import { NativeSelect } from "@/components/finance/native-select"
import { useT } from "@/components/i18n-provider"
import type { CompanyRow } from "@/lib/stocks/types"

type Props = { company: CompanyRow; onSaved: () => void }

const numOrNull = (v: FormDataEntryValue | null) => {
  const s = String(v ?? "").trim()
  if (!s) return null
  const n = Number(s)
  return Number.isFinite(n) ? n : null
}
const strOrNull = (v: FormDataEntryValue | null) => {
  const s = String(v ?? "").trim()
  return s ? s : null
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-lg border border-line bg-surface p-4 shadow-card">
      <h2 className="mb-3 text-sm font-semibold tracking-tight">{title}</h2>
      {children}
    </section>
  )
}

async function put(id: string, body: unknown) {
  const res = await fetch(`/api/stocks/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  })
  if (!res.ok) throw new Error("save failed")
}

export function CompanySettingsForm({ company, onSaved }: Props) {
  const t = useT()
  const [saving, setSaving] = useState(false)

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSaving(true)
    const f = new FormData(e.currentTarget)
    try {
      await put(company.id, {
        name: f.get("name") || company.name,
        sector: strOrNull(f.get("sector")),
        ceo: strOrNull(f.get("ceo")),
        employees: numOrNull(f.get("employees")),
        moatScore: Number(f.get("moatScore") || 0),
        sectorPe: numOrNull(f.get("sectorPe")),
        description: String(f.get("description") ?? ""),
      })
      toast.success(t("research.saved"))
      onSaved()
    } catch {
      toast.error(t("research.error"))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Panel title={t("research.company.title")}>
      <form onSubmit={submit} className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <FormField label={t("research.field.name")} htmlFor="co-name"><Input id="co-name" name="name" defaultValue={company.name} className="border-line bg-surface" /></FormField>
          <FormField label="Sector" htmlFor="co-sector"><Input id="co-sector" name="sector" defaultValue={company.sector ?? ""} className="border-line bg-surface" /></FormField>
          <FormField label="CEO" htmlFor="co-ceo"><Input id="co-ceo" name="ceo" defaultValue={company.ceo ?? ""} className="border-line bg-surface" /></FormField>
          <FormField label={t("research.field.moat")} htmlFor="co-moat"><Input id="co-moat" name="moatScore" type="number" min={0} max={5} defaultValue={company.moatScore} className="tnum border-line bg-surface" /></FormField>
          <FormField label={t("research.field.sectorPe")} htmlFor="co-sectorpe"><Input id="co-sectorpe" name="sectorPe" type="number" step="0.1" defaultValue={company.sectorPe ?? ""} className="tnum border-line bg-surface" /></FormField>
        </div>
        <FormField label={t("research.thesis.thesis")} htmlFor="co-desc"><Textarea id="co-desc" name="description" rows={2} defaultValue={company.description} className="border-line bg-surface" /></FormField>
        <Button type="submit" size="sm" disabled={saving}>{saving ? t("research.saving") : t("research.save")}</Button>
      </form>
    </Panel>
  )
}

export function EnvForm({ company, onSaved }: Props) {
  const t = useT()
  const [saving, setSaving] = useState(false)
  const env = company.env

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSaving(true)
    const f = new FormData(e.currentTarget)
    try {
      await put(company.id, {
        env: {
          competitors: strOrNull(f.get("competitors")),
          marketShare: numOrNull(f.get("marketShare")),
          dependence: strOrNull(f.get("dependence")),
          regulationRisk: Number(f.get("regulationRisk") || 0),
          keyInvestors: strOrNull(f.get("keyInvestors")),
          notes: strOrNull(f.get("notes")),
        },
      })
      toast.success(t("research.saved"))
      onSaved()
    } catch {
      toast.error(t("research.error"))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Panel title={t("research.env.title")}>
      <form onSubmit={submit} className="space-y-3">
        <FormField label={t("research.env.competitors")} htmlFor="env-comp"><Input id="env-comp" name="competitors" defaultValue={env?.competitors ?? ""} className="border-line bg-surface" /></FormField>
        <div className="grid gap-3 sm:grid-cols-2">
          <FormField label={t("research.env.marketShare")} htmlFor="env-share"><Input id="env-share" name="marketShare" type="number" step="0.1" defaultValue={env?.marketShare ?? ""} className="tnum border-line bg-surface" /></FormField>
          <FormField label={t("research.env.regulationRisk")} htmlFor="env-risk"><Input id="env-risk" name="regulationRisk" type="number" min={0} max={5} defaultValue={env?.regulationRisk ?? 0} className="tnum border-line bg-surface" /></FormField>
        </div>
        <FormField label={t("research.env.dependence")} htmlFor="env-dep"><Input id="env-dep" name="dependence" defaultValue={env?.dependence ?? ""} className="border-line bg-surface" /></FormField>
        <FormField label={t("research.env.keyInvestors")} htmlFor="env-inv"><Input id="env-inv" name="keyInvestors" defaultValue={env?.keyInvestors ?? ""} className="border-line bg-surface" /></FormField>
        <FormField label={t("research.env.notes")} htmlFor="env-notes"><Textarea id="env-notes" name="notes" rows={2} defaultValue={env?.notes ?? ""} className="border-line bg-surface" /></FormField>
        <Button type="submit" size="sm" disabled={saving}>{saving ? t("research.saving") : t("research.save")}</Button>
      </form>
    </Panel>
  )
}

export function SentimentForm({ company, onSaved }: Props) {
  const t = useT()
  const [saving, setSaving] = useState(false)
  const s = company.sentiment

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSaving(true)
    const f = new FormData(e.currentTarget)
    try {
      await put(company.id, {
        sentiment: {
          glassdoor: numOrNull(f.get("glassdoor")),
          productScore: numOrNull(f.get("productScore")),
          analystBuyPct: numOrNull(f.get("analystBuyPct")),
          targetPrice: numOrNull(f.get("targetPrice")),
          hype: Number(f.get("hype") || 0),
          shortInterest: numOrNull(f.get("shortInterest")),
          notes: strOrNull(f.get("notes")),
        },
      })
      toast.success(t("research.saved"))
      onSaved()
    } catch {
      toast.error(t("research.error"))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Panel title={t("research.sent.title")}>
      <form onSubmit={submit} className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <FormField label={t("research.sent.glassdoor")} htmlFor="sent-glass"><Input id="sent-glass" name="glassdoor" type="number" step="0.1" min={0} max={5} defaultValue={s?.glassdoor ?? ""} className="tnum border-line bg-surface" /></FormField>
          <FormField label={t("research.sent.product")} htmlFor="sent-prod"><Input id="sent-prod" name="productScore" type="number" min={1} max={5} defaultValue={s?.productScore ?? ""} className="tnum border-line bg-surface" /></FormField>
          <FormField label={t("research.sent.analystBuy")} htmlFor="sent-buy"><Input id="sent-buy" name="analystBuyPct" type="number" min={0} max={100} defaultValue={s?.analystBuyPct ?? ""} className="tnum border-line bg-surface" /></FormField>
          <FormField label={t("research.sent.targetPrice")} htmlFor="sent-target"><Input id="sent-target" name="targetPrice" type="number" step="0.01" defaultValue={s?.targetPrice ?? ""} className="tnum border-line bg-surface" /></FormField>
          <FormField label={t("research.sent.hype")} htmlFor="sent-hype"><Input id="sent-hype" name="hype" type="number" min={0} max={5} defaultValue={s?.hype ?? 0} className="tnum border-line bg-surface" /></FormField>
          <FormField label={t("research.sent.shortInterest")} htmlFor="sent-short"><Input id="sent-short" name="shortInterest" type="number" step="0.1" defaultValue={s?.shortInterest ?? ""} className="tnum border-line bg-surface" /></FormField>
        </div>
        <FormField label={t("research.sent.notes")} htmlFor="sent-notes"><Textarea id="sent-notes" name="notes" rows={2} defaultValue={s?.notes ?? ""} className="border-line bg-surface" /></FormField>
        <Button type="submit" size="sm" disabled={saving}>{saving ? t("research.saving") : t("research.save")}</Button>
      </form>
    </Panel>
  )
}

export function ThesisForm({ company, onSaved }: Props) {
  const t = useT()
  const [saving, setSaving] = useState(false)
  const th = company.thesis

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSaving(true)
    const f = new FormData(e.currentTarget)
    const risks = String(f.get("risks") ?? "").split("\n").map((r) => r.trim()).filter(Boolean).slice(0, 10)
    try {
      await put(company.id, {
        thesis: {
          thesis: String(f.get("thesis") ?? ""),
          risks,
          invalidation: strOrNull(f.get("invalidation")),
          fairPrice: numOrNull(f.get("fairPrice")),
          entryPrice: numOrNull(f.get("entryPrice")),
          stopLoss: numOrNull(f.get("stopLoss")),
          takeProfit: numOrNull(f.get("takeProfit")),
          positionPct: numOrNull(f.get("positionPct")),
          decision: f.get("decision") || "watch",
          nextReviewAt: f.get("nextReviewAt") ? new Date(String(f.get("nextReviewAt"))).toISOString() : null,
        },
      })
      toast.success(t("research.saved"))
      onSaved()
    } catch {
      toast.error(t("research.error"))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Panel title={t("research.thesis.title")}>
      <form onSubmit={submit} className="space-y-3">
        <FormField label={t("research.thesis.thesis")} htmlFor="th-thesis"><Textarea id="th-thesis" name="thesis" rows={3} defaultValue={th?.thesis ?? ""} className="border-line bg-surface" /></FormField>
        <FormField label={t("research.thesis.risks")} htmlFor="th-risks"><Textarea id="th-risks" name="risks" rows={3} defaultValue={(th?.risks ?? []).join("\n")} className="border-line bg-surface" /></FormField>
        <FormField label={t("research.thesis.invalidation")} htmlFor="th-inv"><Textarea id="th-inv" name="invalidation" rows={2} defaultValue={th?.invalidation ?? ""} className="border-line bg-surface" /></FormField>
        <div className="grid gap-3 sm:grid-cols-3">
          <FormField label={t("research.thesis.fairPrice")} htmlFor="th-fair"><Input id="th-fair" name="fairPrice" type="number" step="0.01" defaultValue={th?.fairPrice ?? ""} className="tnum border-line bg-surface" /></FormField>
          <FormField label={t("research.thesis.entryPrice")} htmlFor="th-entry"><Input id="th-entry" name="entryPrice" type="number" step="0.01" defaultValue={th?.entryPrice ?? ""} className="tnum border-line bg-surface" /></FormField>
          <FormField label={t("research.thesis.positionPct")} htmlFor="th-pos"><Input id="th-pos" name="positionPct" type="number" step="0.1" defaultValue={th?.positionPct ?? ""} className="tnum border-line bg-surface" /></FormField>
          <FormField label={t("research.thesis.stopLoss")} htmlFor="th-stop"><Input id="th-stop" name="stopLoss" type="number" step="0.01" defaultValue={th?.stopLoss ?? ""} className="tnum border-line bg-surface" /></FormField>
          <FormField label={t("research.thesis.takeProfit")} htmlFor="th-take"><Input id="th-take" name="takeProfit" type="number" step="0.01" defaultValue={th?.takeProfit ?? ""} className="tnum border-line bg-surface" /></FormField>
          <FormField label={t("research.thesis.nextReview")} htmlFor="th-review"><Input id="th-review" name="nextReviewAt" type="date" defaultValue={th?.nextReviewAt ? th.nextReviewAt.slice(0, 10) : ""} className="border-line bg-surface" /></FormField>
        </div>
        <FormField label={t("research.thesis.decision")} htmlFor="th-dec">
          <NativeSelect id="th-dec" name="decision" defaultValue={th?.decision ?? "watch"}>
            <option value="buy">{t("research.thesis.decision.buy")}</option>
            <option value="watch">{t("research.thesis.decision.watch")}</option>
            <option value="reject">{t("research.thesis.decision.reject")}</option>
          </NativeSelect>
        </FormField>
        <Button type="submit" size="sm" disabled={saving}>{saving ? t("research.saving") : t("research.save")}</Button>
      </form>
    </Panel>
  )
}
