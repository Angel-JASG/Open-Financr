"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { getCountryConfig, COUNTRIES } from "@/lib/countries"
import { Plus, Trash2, Edit2, Bot, Copy, Check } from "lucide-react"
import { toast } from "sonner"
import { PageHeader, Metric, SectionHeader, EmptyState } from "@/components/finance/primitives"
import { CurrencyDisplay } from "@/components/finance/currency-display"
import { FormField } from "@/components/finance/form-field"
import { NativeSelect } from "@/components/finance/native-select"
import { Calculator } from "lucide-react"
import { useT, useLocale } from "@/components/i18n-provider"
import { Disclaimer } from "@/components/finance/disclaimer"

interface TaxTemplate {
  id: string
  name: string
  country: string
  config: {
    type: "flat" | "progressive"
    rate?: number
    appliesTo?: "income" | "expense" | "net"
    brackets?: { limit: number; rate: number }[]
  }
  isDefault: boolean
}

type TaxTransaction = { id: string; type: string; amount: number | string; date: string }

const triggerClass = "inline-flex items-center justify-center gap-2 rounded-md bg-primary px-3 py-2 text-[13px] font-medium text-primary-foreground hover:bg-primary/90 h-8"

function calculateFlatTax(amount: number, rate: number) {
  return amount * rate
}

function calculateProgressiveTax(amount: number, brackets: { limit: number; rate: number }[]) {
  let tax = 0
  let remaining = amount
  let prevLimit = 0
  for (const bracket of brackets) {
    const taxable = Math.min(remaining, bracket.limit - prevLimit)
    if (taxable <= 0) break
    tax += taxable * bracket.rate
    remaining -= taxable
    prevLimit = bracket.limit
  }
  if (remaining > 0 && brackets.length > 0) {
    tax += remaining * brackets[brackets.length - 1].rate
  }
  return tax
}

function calculateTax(amount: number, config: TaxTemplate["config"]) {
  if (config.type === "flat" && config.rate !== undefined) {
    return calculateFlatTax(amount, config.rate)
  }
  if (config.type === "progressive" && config.brackets) {
    return calculateProgressiveTax(amount, config.brackets)
  }
  return 0
}

export default function TaxesPage() {
  const t = useT()
  const locale = useLocale()
  const [templates, setTemplates] = useState<TaxTemplate[]>([])
  const [transactions, setTransactions] = useState<TaxTransaction[]>([])
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<TaxTemplate | null>(null)
  const [copied, setCopied] = useState(false)

  const [form, setForm] = useState({
    name: "",
    country: "MX",
    type: "flat" as "flat" | "progressive",
    rate: "0.16",
    appliesTo: "income" as "income" | "expense" | "net",
    brackets: [{ limit: "", rate: "" }],
  })

  useEffect(() => {
    Promise.all([
      fetch("/api/tax-templates").then((r) => r.json()),
      fetch("/api/transactions").then((r) => r.json()),
    ])
      .then(([taxData, txData]) => {
        setTemplates(taxData)
        setTransactions(txData)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [])

  const monthlyData: Record<string, { income: number; expense: number; label: string }> = {}
  for (const t of transactions) {
    const d = new Date(t.date)
    const key = `${d.getFullYear()}-${String(d.getMonth()).padStart(2, "0")}`
    if (!monthlyData[key]) monthlyData[key] = { income: 0, expense: 0, label: d.toLocaleDateString(locale, { year: "numeric", month: "short" }) }
    if (t.type === "income") monthlyData[key].income += Number(t.amount)
    else monthlyData[key].expense += Number(t.amount)
  }
  const months = Object.entries(monthlyData).sort((a, b) => a[0].localeCompare(b[0]))
  const totalIncome = transactions.filter((t) => t.type === "income").reduce((s, t) => s + Number(t.amount), 0)
  const totalExpense = transactions.filter((t) => t.type === "expense").reduce((s, t) => s + Number(t.amount), 0)
  const netIncome = totalIncome - totalExpense

  function resetForm() {
    setForm({ name: "", country: "MX", type: "flat", rate: "0.16", appliesTo: "income", brackets: [{ limit: "", rate: "" }] })
    setEditing(null)
  }

  function openEdit(t: TaxTemplate) {
    setEditing(t)
    setForm({
      name: t.name,
      country: t.country,
      type: t.config.type,
      rate: t.config.rate?.toString() || "0",
      appliesTo: t.config.appliesTo || "income",
      brackets: t.config.brackets?.map((b) => ({ limit: b.limit.toString(), rate: b.rate.toString() })) || [{ limit: "", rate: "" }],
    })
    setOpen(true)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const config =
      form.type === "flat"
        ? { type: "flat" as const, rate: parseFloat(form.rate), appliesTo: form.appliesTo }
        : {
            type: "progressive" as const,
            brackets: form.brackets
              .filter((b) => b.limit && b.rate)
              .map((b) => ({ limit: parseFloat(b.limit), rate: parseFloat(b.rate) }))
              .sort((a, b) => a.limit - b.limit),
          }

    const payload = { name: form.name, country: form.country, config }

    const url = editing ? `/api/tax-templates/${editing.id}` : "/api/tax-templates"
    const method = editing ? "PUT" : "POST"

    const res = await fetch(url, { method, body: JSON.stringify(payload), headers: { "Content-Type": "application/json" } })
    if (res.ok) {
      toast.success(editing ? t("taxes.updated") : t("taxes.created"))
      setOpen(false)
      resetForm()
      const updated = await fetch("/api/tax-templates").then((r) => r.json())
      setTemplates(updated)
    } else {
      toast.error(t("taxes.saveError"))
    }
  }

  async function deleteTemplate(id: string) {
    const res = await fetch(`/api/tax-templates/${id}`, { method: "DELETE" })
    if (res.ok) {
      toast.success(t("taxes.deleted"))
      setTemplates((p) => p.filter((t) => t.id !== id))
    } else toast.error(t("taxes.deleteError"))
  }

  function estimateTax(t: TaxTemplate) {
    const base =
      t.config.appliesTo === "income"
        ? totalIncome
        : t.config.appliesTo === "expense"
          ? totalExpense
          : netIncome
    return calculateTax(base, t.config)
  }

  function copyPrompt() {
    navigator.clipboard.writeText(t("taxes.ai.prompt"))
    setCopied(true)
    toast.success(t("taxes.promptCopied"))
    setTimeout(() => setCopied(false), 2000)
  }

  if (loading) {
    return (
      <div className="space-y-4" aria-label={t("taxes.loading")} aria-busy="true">
        <div className="h-8 w-48 animate-pulse rounded-md bg-muted-faint" />
        <div className="grid gap-4 md:grid-cols-3">
          <div className="h-24 animate-pulse rounded-lg bg-muted-faint" />
          <div className="h-24 animate-pulse rounded-lg bg-muted-faint" />
          <div className="h-24 animate-pulse rounded-lg bg-muted-faint" />
        </div>
        <div className="h-40 animate-pulse rounded-lg bg-muted-faint" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <Disclaimer textKey="disclaimer.tax" />
      <PageHeader
        title={t("taxes.title")}
        description={t("taxes.desc")}
        actions={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger className={triggerClass} onClick={() => { resetForm(); setOpen(true) }} aria-label={t("taxes.addAria")}><Plus className="h-4 w-4" aria-hidden /> {t("taxes.add")}</DialogTrigger>
            <DialogContent className="border-line bg-elevated sm:max-w-[520px]">
              <DialogHeader><DialogTitle>{editing ? t("taxes.edit") : t("taxes.new")}</DialogTitle></DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <FormField label={t("taxes.field.name")} htmlFor="tax-name">
                    <Input id="tax-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder={t("taxes.field.namePlaceholder")} required className="border-line bg-surface" />
                  </FormField>
                  <FormField label={t("taxes.field.country")} htmlFor="tax-country">
                    <NativeSelect id="tax-country" value={form.country} onChange={(v) => setForm({ ...form, country: v })}>
                      {COUNTRIES.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
                    </NativeSelect>
                  </FormField>
                </div>
                <FormField label={t("taxes.field.type")}>
                  <div className="flex gap-2" role="group" aria-label={t("taxes.typeAria")}>
                    <Button type="button" size="sm" variant={form.type === "flat" ? "default" : "outline"} onClick={() => setForm({ ...form, type: "flat" })}>{t("taxes.type.flat")}</Button>
                    <Button type="button" size="sm" variant={form.type === "progressive" ? "default" : "outline"} onClick={() => setForm({ ...form, type: "progressive" })}>{t("taxes.type.progressive")}</Button>
                  </div>
                </FormField>
                {form.type === "flat" ? (
                  <div className="grid grid-cols-2 gap-4">
                    <FormField label={t("taxes.field.rate")} htmlFor="tax-rate">
                      <Input id="tax-rate" value={form.rate} onChange={(e) => setForm({ ...form, rate: e.target.value })} type="number" step="0.001" required className="tnum border-line bg-surface" />
                    </FormField>
                    <FormField label={t("taxes.field.applies")} htmlFor="tax-applies">
                      <NativeSelect id="tax-applies" value={form.appliesTo} onChange={(v) => setForm({ ...form, appliesTo: v as "income" | "expense" | "net" })}>
                        <option value="income">{t("taxes.applies.income")}</option>
                        <option value="expense">{t("taxes.applies.expense")}</option>
                        <option value="net">{t("taxes.applies.net")}</option>
                      </NativeSelect>
                    </FormField>
                  </div>
                ) : (
                  <FormField label={t("taxes.field.brackets")}>
                    <div className="space-y-2">
                      {form.brackets.map((b, i) => (
                        <div key={i} className="flex gap-2">
                          <Input placeholder={t("taxes.bracket.limitPlaceholder")} value={b.limit} onChange={(e) => { const nb = [...form.brackets]; nb[i].limit = e.target.value; setForm({ ...form, brackets: nb }) }} type="number" className="tnum border-line bg-surface" aria-label={t("taxes.bracket.limitAria", { n: i + 1 })} />
                          <Input placeholder={t("taxes.bracket.ratePlaceholder")} value={b.rate} onChange={(e) => { const nb = [...form.brackets]; nb[i].rate = e.target.value; setForm({ ...form, brackets: nb }) }} type="number" step="0.001" className="tnum border-line bg-surface" aria-label={t("taxes.bracket.rateAria", { n: i + 1 })} />
                          <Button type="button" variant="ghost" size="icon" onClick={() => setForm({ ...form, brackets: form.brackets.filter((_, idx) => idx !== i) })} disabled={form.brackets.length <= 1} aria-label={t("taxes.bracket.removeAria", { n: i + 1 })}>-</Button>
                        </div>
                      ))}
                      <Button type="button" variant="outline" size="sm" onClick={() => setForm({ ...form, brackets: [...form.brackets, { limit: "", rate: "" }] })}>{t("taxes.bracket.add")}</Button>
                    </div>
                  </FormField>
                )}
                <Button type="submit" className="w-full">{editing ? t("taxes.save") : t("taxes.create")}</Button>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      <Tabs defaultValue="overview">
        <TabsList aria-label={t("taxes.tabsAria")}>
          <TabsTrigger value="overview">{t("taxes.tab.overview")}</TabsTrigger>
          <TabsTrigger value="ai">{t("taxes.tab.ai")}</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-4 space-y-4">
          {templates.length === 0 ? (
            <div className="rounded-lg border border-line bg-surface shadow-card">
              <EmptyState icon={Calculator} title={t("taxes.empty.title")} hint={t("taxes.empty.hint")} />
            </div>
          ) : (
            <>
              <div className="grid gap-4 md:grid-cols-3">
                <section aria-label={t("taxes.totalIncome")} className="rounded-lg border border-line bg-surface p-4 shadow-card">
                  <Metric label={t("taxes.totalIncome")} value={<CurrencyDisplay value={totalIncome} tone="income" />} />
                </section>
                <section aria-label={t("taxes.totalExpense")} className="rounded-lg border border-line bg-surface p-4 shadow-card">
                  <Metric label={t("taxes.totalExpense")} value={<CurrencyDisplay value={totalExpense} tone="expense" />} />
                </section>
                <section aria-label={t("taxes.netIncome")} className="rounded-lg border border-line bg-surface p-4 shadow-card">
                  <Metric label={t("taxes.netIncome")} value={<CurrencyDisplay value={netIncome} tone="neutral" />} />
                </section>
              </div>

              <section aria-label={t("taxes.configuredAria")} className="space-y-2">
                <SectionHeader title={t("taxes.yours")} description={templates.length === 1 ? t("taxes.countOne", { n: templates.length }) : t("taxes.countMany", { n: templates.length })} />
                {templates.map((tpl) => {
                  const est = estimateTax(tpl)
                  const cfg = getCountryConfig(tpl.country)
                  return (
                    <article key={tpl.id} className="rounded-lg border border-line bg-surface p-4 shadow-card">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="text-sm font-semibold">{tpl.name}</p>
                            <span className="rounded-full bg-muted-faint px-2 py-0.5 text-[11px] font-medium text-muted">{cfg.name}</span>
                            <span className="rounded-full bg-primary-soft px-2 py-0.5 text-[11px] font-medium text-primary">{tpl.config.type === "flat" ? t("taxes.type.flat") : t("taxes.type.progressive")}</span>
                          </div>
                          <p className="tnum mt-1 text-[13px] text-muted">
                            {tpl.config.type === "flat"
                              ? t("taxes.flatDetail", { rate: (tpl.config.rate! * 100).toFixed(1), applies: tpl.config.appliesTo === "income" ? t("taxes.applies.income") : tpl.config.appliesTo === "expense" ? t("taxes.applies.expense") : t("taxes.applies.net") })
                              : t("taxes.bracketsCount", { n: tpl.config.brackets?.length || 0 })}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="text-right">
                            <CurrencyDisplay value={est} currency={cfg.currency} tone="expense" className="font-semibold" />
                            <p className="text-xs text-muted">{t("taxes.estimated")}</p>
                          </div>
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(tpl)} aria-label={t("taxes.editAria", { name: tpl.name })}><Edit2 className="h-4 w-4" /></Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 hover:text-danger" onClick={() => deleteTemplate(tpl.id)} aria-label={t("taxes.deleteAria", { name: tpl.name })}><Trash2 className="h-4 w-4" /></Button>
                        </div>
                      </div>
                    </article>
                  )
                })}
              </section>

              <section aria-label={t("taxes.monthlyAria")} className="rounded-lg border border-line bg-surface shadow-card">
                <div className="px-4 pt-4 pb-2">
                  <SectionHeader title={t("taxes.monthly")} description={t("taxes.monthlyDesc")} />
                </div>
                {months.length === 0 ? (
                  <p className="px-4 py-8 text-center text-sm text-muted">{t("taxes.noTransactions")}</p>
                ) : (
                  <div className="overflow-hidden">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-y border-line bg-muted-faint text-left text-[13px] text-muted">
                          <th scope="col" className="px-4 py-2 font-medium">{t("taxes.col.month")}</th>
                          <th scope="col" className="hidden px-4 py-2 text-right font-medium md:table-cell">{t("taxes.col.base")}</th>
                          <th scope="col" className="px-4 py-2 text-right font-medium">{t("taxes.col.tax")}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {months.slice(-6).map(([m, d]) => {
                          const monthTaxes = templates.reduce((sum, tpl) => {
                            const base = tpl.config.appliesTo === "income" ? d.income : tpl.config.appliesTo === "expense" ? d.expense : d.income - d.expense
                            return sum + calculateTax(base, tpl.config)
                          }, 0)
                          return (
                            <tr key={m} className="border-b border-soft last:border-0">
                              <td className="px-4 py-2.5 font-medium capitalize">{d.label}</td>
                              <td className="hidden px-4 py-2.5 text-right md:table-cell">
                                <CurrencyDisplay value={d.income - d.expense} tone="neutral" className="text-[13px]" />
                              </td>
                              <td className="px-4 py-2.5 text-right">
                                <CurrencyDisplay value={monthTaxes} tone="expense" className="font-semibold" />
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </>
          )}
        </TabsContent>

        <TabsContent value="ai" className="mt-4 space-y-4">
          <section aria-label={t("taxes.aiAria")} className="rounded-lg border border-line bg-surface shadow-card">
            <div className="px-4 pt-4 pb-2">
              <SectionHeader title={t("taxes.ai.title")} description={t("taxes.ai.desc")} />
            </div>
            <div className="space-y-4 px-4 pb-4">
              <p className="flex items-start gap-2 text-sm text-muted">
                <Bot className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                {t("taxes.ai.body")}
              </p>
              <div className="relative">
                <pre className="max-h-[400px] overflow-y-auto rounded-lg border border-line bg-muted-faint p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap">
                  {t("taxes.ai.prompt")}
                </pre>
                <Button size="sm" variant="outline" className="absolute top-2 right-2 gap-1 border-line bg-surface" onClick={copyPrompt} aria-label={t("taxes.copyAria")}>
                  {copied ? <><Check className="h-3 w-3" aria-hidden /> {t("taxes.copied")}</> : <><Copy className="h-3 w-3" aria-hidden /> {t("taxes.copy")}</>}
                </Button>
              </div>
            </div>
          </section>
        </TabsContent>
      </Tabs>
    </div>
  )
}
