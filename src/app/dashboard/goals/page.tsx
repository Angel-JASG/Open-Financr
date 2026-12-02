"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Target, PiggyBank, TrendingUp, Pencil } from "lucide-react"
import { toast } from "sonner"
import { SimulatorWidget } from "@/components/simulator-widget"
import { PageHeader, EmptyState } from "@/components/finance/primitives"
import { CreateDialog } from "@/components/finance/create-dialog"
import { FormField } from "@/components/finance/form-field"
import { NativeSelect } from "@/components/finance/native-select"
import { ConfirmDelete } from "@/components/finance/confirm-delete"
import { CurrencyDisplay } from "@/components/finance/currency-display"
import { useT } from "@/components/i18n-provider"

interface Goal {
  id: string
  name: string
  targetAmount: number
  currentAmount: number
  deadline: string | null
  type: string
  createdAt: string
}

const GOAL_ICONS: Record<string, typeof Target> = { savings: PiggyBank, investment: TrendingUp, debt: Target }
const GOAL_LABEL_KEYS = {
  savings: "goals.type.savings",
  investment: "goals.type.investment",
  debt: "goals.type.debt",
} as const

export default function GoalsPage() {
  const t = useT()
  const [goals, setGoals] = useState<Goal[]>([])
  const [now, setNow] = useState(0)
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Goal | null>(null)

  const [form, setForm] = useState({ name: "", targetAmount: "", currentAmount: "", deadline: "", type: "savings" })

  useEffect(() => {
    fetch("/api/goals")
      .then((r) => r.json())
      .then((data) => {
        setGoals(data)
        setNow(Date.now())
      })
  }, [])

  function resetForm() {
    setForm({ name: "", targetAmount: "", currentAmount: "", deadline: "", type: "savings" })
    setEditing(null)
  }

  function openEdit(g: Goal) {
    setEditing(g)
    setForm({
      name: g.name,
      targetAmount: g.targetAmount.toString(),
      currentAmount: g.currentAmount.toString(),
      deadline: g.deadline ? g.deadline.slice(0, 10) : "",
      type: g.type,
    })
    setOpen(true)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const payload = {
      name: form.name,
      targetAmount: parseFloat(form.targetAmount),
      currentAmount: parseFloat(form.currentAmount || "0"),
      deadline: form.deadline || null,
      type: form.type,
    }
    const url = editing ? `/api/goals/${editing.id}` : "/api/goals"
    const method = editing ? "PUT" : "POST"
    const res = await fetch(url, { method, body: JSON.stringify(payload), headers: { "Content-Type": "application/json" } })
    if (res.ok) {
      toast.success(editing ? t("goals.updated") : t("goals.created"))
      setOpen(false)
      resetForm()
      const updated = await fetch("/api/goals").then((r) => r.json())
      setGoals(updated)
    } else toast.error(t("goals.error"))
  }

  async function deleteGoal(id: string) {
    const res = await fetch(`/api/goals/${id}`, { method: "DELETE" })
    if (res.ok) setGoals((p) => p.filter((g) => g.id !== id))
    return res
  }

  function daysUntil(dateStr: string | null) {
    if (!dateStr || now === 0) return null
    return Math.ceil((new Date(dateStr).getTime() - now) / 86400000)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("goals.title")}
        description={t("goals.desc")}
        actions={
          <CreateDialog
            label={t("goals.new")}
            title={editing ? t("goals.edit") : t("goals.new")}
            description={t("goals.newDesc")}
            open={open}
            onOpenChange={(v) => { setOpen(v); if (!v) resetForm() }}
          >
            <form onSubmit={handleSubmit} className="space-y-4">
              <FormField label={t("goals.field.name")} htmlFor="goal-name">
                <Input id="goal-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder={t("goals.field.namePlaceholder")} required className="border-line bg-surface" />
              </FormField>
              <div className="grid grid-cols-2 gap-4">
                <FormField label={t("goals.field.target")} htmlFor="goal-target">
                  <Input id="goal-target" value={form.targetAmount} onChange={(e) => setForm({ ...form, targetAmount: e.target.value })} type="number" step="0.01" placeholder="50,000" required className="border-line bg-surface" />
                </FormField>
                <FormField label={t("goals.field.current")} htmlFor="goal-current">
                  <Input id="goal-current" value={form.currentAmount} onChange={(e) => setForm({ ...form, currentAmount: e.target.value })} type="number" step="0.01" placeholder="0" required className="border-line bg-surface" />
                </FormField>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <FormField label={t("goals.field.type")} htmlFor="goal-type">
                  <NativeSelect id="goal-type" value={form.type} onChange={(v) => setForm({ ...form, type: v })}>
                    <option value="savings">{t("goals.type.savings")}</option>
                    <option value="investment">{t("goals.type.investment")}</option>
                    <option value="debt">{t("goals.type.debt")}</option>
                  </NativeSelect>
                </FormField>
                <FormField label={t("goals.field.deadline")} htmlFor="goal-deadline">
                  <Input id="goal-deadline" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} type="date" className="border-line bg-surface" />
                </FormField>
              </div>
              <Button type="submit" className="w-full">{editing ? t("goals.save") : t("goals.create")}</Button>
            </form>
          </CreateDialog>
        }
      />

      {goals.length === 0 ? (
        <div className="rounded-lg border border-line bg-surface shadow-card">
          <EmptyState
            icon={Target}
            title={t("goals.empty.title")}
            hint={t("goals.empty.hint")}
          />
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {goals.map((g) => {
            const progress = Math.min(100, (g.currentAmount / g.targetAmount) * 100)
            const remaining = g.targetAmount - g.currentAmount
            const dLeft = daysUntil(g.deadline)
            const Icon = GOAL_ICONS[g.type] || Target
            const complete = remaining <= 0
            const barTone = complete ? "bg-income" : progress > 80 ? "bg-warning" : "bg-income"
            const typeLabel = GOAL_LABEL_KEYS[g.type as keyof typeof GOAL_LABEL_KEYS]
            return (
              <article key={g.id} className="rounded-lg border border-line bg-surface p-4 shadow-card">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-primary-soft text-primary">
                      <Icon className="h-3.5 w-3.5" aria-hidden />
                    </span>
                    <h2 className="truncate text-sm font-medium">{g.name}</h2>
                  </div>
                  <Badge variant="outline" className="shrink-0 text-[10px]">{typeLabel ? t(typeLabel) : g.type}</Badge>
                </div>

                <div className="mt-3">
                  <div className="mb-1 flex items-baseline justify-between gap-2">
                    <CurrencyDisplay value={g.currentAmount} className="text-2xl font-semibold" />
                    <span className="tnum text-xs text-muted">{t("goals.of")} <CurrencyDisplay value={g.targetAmount} className="text-xs font-normal" /></span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-muted-faint" role="progressbar" aria-valuenow={Math.round(progress)} aria-valuemin={0} aria-valuemax={100} aria-label={t("goals.progressAria", { name: g.name })}>
                    <div className={`h-2 rounded-full transition-all ${barTone}`} style={{ width: `${progress}%` }} />
                  </div>
                  <div className="tnum mt-1 flex justify-between text-xs text-muted">
                    <span>{progress.toFixed(0)}%</span>
                    <span>{complete ? t("goals.done") : <>{t("goals.remaining")} <CurrencyDisplay value={remaining} className="text-xs font-normal" /></>}</span>
                  </div>
                </div>

                {dLeft !== null && (
                  <p className={`mt-2 text-xs ${dLeft < 0 ? "text-danger" : dLeft < 30 ? "text-warning" : "text-muted"}`}>
                    {dLeft < 0 ? t("goals.overdue", { n: Math.abs(dLeft) }) : dLeft === 0 ? t("goals.dueToday") : t("goals.daysLeft", { n: dLeft })}
                  </p>
                )}

                <div className="mt-2 flex items-center gap-1 border-t border-soft pt-2">
                  <Button variant="ghost" size="sm" className="h-8 gap-1.5" onClick={() => openEdit(g)} aria-label={t("goals.editAria", { name: g.name })}>
                    <Pencil className="h-3 w-3" aria-hidden /> {t("goals.edit")}
                  </Button>
                  <ConfirmDelete name={g.name} onConfirm={() => deleteGoal(g.id)} />
                </div>
              </article>
            )
          })}
        </div>
      )}

      <div className="pt-2">
        <SimulatorWidget />
      </div>
    </div>
  )
}
