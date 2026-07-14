"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { formatCurrency } from "@/lib/utils"
import { getCountryConfig, COUNTRIES } from "@/lib/countries"
import { Plus, Trash2, Edit2, Bot, Copy, Check } from "lucide-react"
import { toast } from "sonner"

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

const triggerClass = "inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 h-9"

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

const AI_IMPORT_PROMPT = `Actúa como un asistente fiscal experto. El usuario te va a describir el sistema de impuestos de su país. Tu tarea es convertir esa descripción en un JSON válido con la configuración fiscal para Open Financr.

Responde ÚNICAMENTE con un JSON válido (sin markdown, sin explicaciones) con este formato:

{
  "taxes": [
    {
      "name": "Nombre del impuesto",
      "country": "Código ISO del país (ej: MX, CO, AR)",
      "config": {
        "type": "flat",
        "rate": 0.16,
        "appliesTo": "income"
      }
    }
  ]
}

O para impuestos progresivos:
{
  "taxes": [
    {
      "name": "ISR",
      "country": "MX",
      "config": {
        "type": "progressive",
        "brackets": [
          { "limit": 50000, "rate": 0.10 },
          { "limit": 100000, "rate": 0.20 },
          { "limit": 200000, "rate": 0.30 }
        ]
      }
    }
  ]
}

Pídele al usuario que describa los impuestos de su país (tasa, si es flat o progresivo, a qué aplica).`

export default function TaxesPage() {
  const router = useRouter()
  const [templates, setTemplates] = useState<TaxTemplate[]>([])
  const [transactions, setTransactions] = useState<any[]>([])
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

  const monthlyData: Record<string, { income: number; expense: number }> = {}
  for (const t of transactions) {
    const m = new Date(t.date).toLocaleDateString("en-CA", { year: "numeric", month: "short" })
    if (!monthlyData[m]) monthlyData[m] = { income: 0, expense: 0 }
    if (t.type === "income") monthlyData[m].income += Number(t.amount)
    else monthlyData[m].expense += Number(t.amount)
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
      appliesTo: (t.config.appliesTo as any) || "income",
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
      toast.success(editing ? "Impuesto actualizado" : "Impuesto creado")
      setOpen(false)
      resetForm()
      const updated = await fetch("/api/tax-templates").then((r) => r.json())
      setTemplates(updated)
    } else {
      toast.error("Error al guardar")
    }
  }

  async function deleteTemplate(id: string) {
    const res = await fetch(`/api/tax-templates/${id}`, { method: "DELETE" })
    if (res.ok) {
      toast.success("Eliminado")
      setTemplates((p) => p.filter((t) => t.id !== id))
    } else toast.error("Error al eliminar")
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
    navigator.clipboard.writeText(AI_IMPORT_PROMPT)
    setCopied(true)
    toast.success("Prompt copiado")
    setTimeout(() => setCopied(false), 2000)
  }

  if (loading) return <div className="space-y-4"><div className="h-8 w-48 bg-muted animate-pulse rounded" /><div className="h-64 bg-muted animate-pulse rounded" /></div>

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Impuestos</h1>
          <p className="text-muted-foreground">Configura y estima tus impuestos de cualquier país</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger className={triggerClass} onClick={() => { resetForm(); setOpen(true) }}><Plus className="h-4 w-4" /> Agregar impuesto</DialogTrigger>
          <DialogContent className="sm:max-w-[520px]">
            <DialogHeader><DialogTitle>{editing ? "Editar impuesto" : "Nuevo impuesto"}</DialogTitle></DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2"><Label>Nombre</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="IVA, ISR, etc." required /></div>
                <div className="space-y-2"><Label>País</Label>
                  <select className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })}>
                    {COUNTRIES.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Tipo</Label>
                <div className="flex gap-2">
                  <Button type="button" variant={form.type === "flat" ? "default" : "outline"} onClick={() => setForm({ ...form, type: "flat" })}>Tasa fija</Button>
                  <Button type="button" variant={form.type === "progressive" ? "default" : "outline"} onClick={() => setForm({ ...form, type: "progressive" })}>Progresivo</Button>
                </div>
              </div>
              {form.type === "flat" ? (
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2"><Label>Tasa (decimal)</Label><Input value={form.rate} onChange={(e) => setForm({ ...form, rate: e.target.value })} type="number" step="0.001" required /></div>
                  <div className="space-y-2"><Label>Aplica a</Label>
                    <select className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={form.appliesTo} onChange={(e) => setForm({ ...form, appliesTo: e.target.value as any })}>
                      <option value="income">Ingresos</option>
                      <option value="expense">Gastos</option>
                      <option value="net">Ingreso neto</option>
                    </select>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <Label>Tramos progresivos</Label>
                  {form.brackets.map((b, i) => (
                    <div key={i} className="flex gap-2">
                      <Input placeholder="Hasta (monto)" value={b.limit} onChange={(e) => { const nb = [...form.brackets]; nb[i].limit = e.target.value; setForm({ ...form, brackets: nb }) }} type="number" />
                      <Input placeholder="Tasa %" value={b.rate} onChange={(e) => { const nb = [...form.brackets]; nb[i].rate = e.target.value; setForm({ ...form, brackets: nb }) }} type="number" step="0.001" />
                      <Button type="button" variant="ghost" size="icon" onClick={() => setForm({ ...form, brackets: form.brackets.filter((_, idx) => idx !== i) })} disabled={form.brackets.length <= 1}>-</Button>
                    </div>
                  ))}
                  <Button type="button" variant="outline" size="sm" onClick={() => setForm({ ...form, brackets: [...form.brackets, { limit: "", rate: "" }] })}>+ Agregar tramo</Button>
                </div>
              )}
              <Button type="submit" className="w-full">{editing ? "Guardar cambios" : "Crear impuesto"}</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Resumen</TabsTrigger>
          <TabsTrigger value="ai">Asistente de IA</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          {templates.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center text-muted-foreground">
                <p>Sin impuestos configurados.</p>
                <p className="text-sm mt-1">Agrega tu primer impuesto para ver estimaciones.</p>
              </CardContent>
            </Card>
          ) : (
            <>
              <div className="grid gap-4 md:grid-cols-3">
                <Card><CardHeader className="pb-2"><CardTitle className="text-xs text-muted-foreground">Ingresos totales</CardTitle></CardHeader><CardContent><p className="text-xl font-bold text-emerald-600">{formatCurrency(totalIncome)}</p></CardContent></Card>
                <Card><CardHeader className="pb-2"><CardTitle className="text-xs text-muted-foreground">Gastos totales</CardTitle></CardHeader><CardContent><p className="text-xl font-bold text-red-600">{formatCurrency(totalExpense)}</p></CardContent></Card>
                <Card><CardHeader className="pb-2"><CardTitle className="text-xs text-muted-foreground">Ingreso neto</CardTitle></CardHeader><CardContent><p className="text-xl font-bold">{formatCurrency(netIncome)}</p></CardContent></Card>
              </div>

              <div className="space-y-2">
                {templates.map((t) => {
                  const est = estimateTax(t)
                  const cfg = getCountryConfig(t.country)
                  return (
                    <Card key={t.id}>
                      <CardContent className="flex items-center justify-between p-4">
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="font-semibold">{t.name}</p>
                            <Badge variant="outline" className="text-[10px]">{cfg.name}</Badge>
                            <Badge variant="secondary" className="text-[10px]">{t.config.type === "flat" ? "Tasa fija" : "Progresivo"}</Badge>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {t.config.type === "flat" ? `Tasa: ${(t.config.rate! * 100).toFixed(1)}% · Aplica a: ${t.config.appliesTo}` : `${t.config.brackets?.length || 0} tramos`}
                          </p>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="text-right">
                            <p className="font-semibold text-red-600">{formatCurrency(est, cfg.currency, cfg.locale)}</p>
                            <p className="text-xs text-muted-foreground">Estimado</p>
                          </div>
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(t)}><Edit2 className="h-4 w-4" /></Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => deleteTemplate(t.id)}><Trash2 className="h-4 w-4" /></Button>
                        </div>
                      </CardContent>
                    </Card>
                  )
                })}
              </div>

              <Card>
                <CardHeader><CardTitle>Estimación mensual</CardTitle></CardHeader>
                <CardContent>
                  {months.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">Sin transacciones</p>
                  ) : (
                    <div className="space-y-2">
                      {months.slice(-6).map(([m, d]) => {
                        const monthTaxes = templates.reduce((sum, t) => {
                          const base = t.config.appliesTo === "income" ? d.income : t.config.appliesTo === "expense" ? d.expense : d.income - d.expense
                          return sum + calculateTax(base, t.config)
                        }, 0)
                        return (
                          <div key={m} className="flex items-center justify-between border-b pb-2 last:border-0">
                            <span className="text-sm font-medium">{m}</span>
                            <span className="text-sm text-red-600 font-semibold">{formatCurrency(monthTaxes)}</span>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            </>
          )}
        </TabsContent>

        <TabsContent value="ai" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Bot className="h-5 w-5" /> Configurar impuestos con IA</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                ¿No sabes cómo configurar los impuestos de tu país? Copia este prompt y pégalo en ChatGPT, Claude o tu IA favorita. Describe tu situación fiscal y la IA te devolverá un JSON listo para importar.
              </p>
              <div className="relative">
                <pre className="whitespace-pre-wrap text-xs bg-muted rounded-lg p-4 max-h-[400px] overflow-y-auto font-mono leading-relaxed">
                  {AI_IMPORT_PROMPT}
                </pre>
                <Button size="sm" variant="outline" className="absolute top-2 right-2 gap-1" onClick={copyPrompt}>
                  {copied ? <><Check className="h-3 w-3" /> Copiado</> : <><Copy className="h-3 w-3" /> Copiar</>}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
