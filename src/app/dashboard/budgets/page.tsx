"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Wallet } from "lucide-react"
import { toast } from "sonner"
import { PageHeader, SectionHeader, EmptyState } from "@/components/finance/primitives"
import { CreateDialog } from "@/components/finance/create-dialog"
import { FormField } from "@/components/finance/form-field"
import { NativeSelect } from "@/components/finance/native-select"
import { ConfirmDelete } from "@/components/finance/confirm-delete"
import { CurrencyDisplay } from "@/components/finance/currency-display"
import { useT, useLocale } from "@/components/i18n-provider"

type Budget = { id: string; amount: string; month: number; year: number; categoryId: string | null; category: { id: string; name: string; color: string } | null; actual: number }
type Category = { id: string; name: string; type: string }

export default function BudgetsPage() {
  const router = useRouter()
  const t = useT()
  const locale = useLocale()
  const [budgets, setBudgets] = useState<Budget[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const now = new Date()

  const months = Array.from({ length: 12 }, (_, i) => {
    const name = new Intl.DateTimeFormat(locale, { month: "long" }).format(new Date(2020, i, 1))
    return name.charAt(0).toUpperCase() + name.slice(1)
  })

  useEffect(() => {
    fetch("/api/budgets").then((r) => r.json()).then(setBudgets)
    fetch("/api/categories").then((r) => r.json()).then(setCategories)
  }, [])

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setLoading(true)
    const form = new FormData(e.currentTarget)
    const res = await fetch("/api/budgets", {
      method: "POST",
      body: JSON.stringify({
        amount: parseFloat(form.get("amount") as string),
        month: parseInt(form.get("month") as string),
        year: parseInt(form.get("year") as string),
        categoryId: form.get("categoryId") || null,
      }),
      headers: { "Content-Type": "application/json" },
    })
    setLoading(false)
    if (res.ok) { toast.success(t("budgets.created")); setOpen(false); router.refresh() } else toast.error(t("budgets.error"))
  }

  async function deleteBudget(id: string) { return fetch(`/api/budgets/${id}`, { method: "DELETE" }) }

  const expenseCats = categories.filter((c) => c.type === "expense")
  const currentMonthBudgets = budgets.filter((b) => b.month === now.getMonth() + 1 && b.year === now.getFullYear())
  const monthLabel = now.toLocaleDateString(locale, { month: "long", year: "numeric" })

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("budgets.title")}
        description={t("budgets.desc")}
        actions={
          <CreateDialog
            label={t("budgets.new")}
            title={t("budgets.new")}
            description={t("budgets.newDesc")}
            open={open}
            onOpenChange={setOpen}
          >
            <form onSubmit={handleSubmit} className="space-y-4">
              <FormField label={t("budgets.field.amount")} htmlFor="budget-amount">
                <Input id="budget-amount" name="amount" type="number" step="0.01" placeholder="5,000" required className="border-line bg-surface" />
              </FormField>
              <div className="grid grid-cols-2 gap-4">
                <FormField label={t("budgets.field.month")} htmlFor="budget-month">
                  <NativeSelect id="budget-month" name="month" defaultValue={String(now.getMonth() + 1)}>
                    {months.map((n, i) => <option key={i} value={i + 1}>{n}</option>)}
                  </NativeSelect>
                </FormField>
                <FormField label={t("budgets.field.year")} htmlFor="budget-year">
                  <Input id="budget-year" name="year" type="number" defaultValue={now.getFullYear()} required className="border-line bg-surface" />
                </FormField>
              </div>
              <FormField label={t("budgets.field.category")} htmlFor="budget-category">
                <NativeSelect id="budget-category" name="categoryId" defaultValue="">
                  <option value="">{t("budgets.field.general")}</option>
                  {expenseCats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </NativeSelect>
              </FormField>
              <Button type="submit" className="w-full" disabled={loading}>{loading ? t("budgets.creating") : t("budgets.create")}</Button>
            </form>
          </CreateDialog>
        }
      />

      <section className="rounded-lg border border-line bg-surface shadow-card">
        <div className="px-4 pt-4">
          <SectionHeader
            title={t("budgets.section", { month: monthLabel })}
            description={currentMonthBudgets.length > 0 ? (currentMonthBudgets.length === 1 ? t("budgets.countOne", { n: currentMonthBudgets.length }) : t("budgets.countMany", { n: currentMonthBudgets.length })) : undefined}
          />
        </div>
        {currentMonthBudgets.length === 0 ? (
          <EmptyState
            icon={Wallet}
            title={t("budgets.empty.title")}
            hint={t("budgets.empty.hint")}
          />
        ) : (
          <ul className="mt-2 divide-y divide-soft px-4 pb-2">
            {currentMonthBudgets.map((b) => {
              const budgetAmount = Number(b.amount)
              const actual = b.actual || 0
              const percent = budgetAmount > 0 ? Math.min(100, (actual / budgetAmount) * 100) : 0
              const overBudget = actual > budgetAmount
              const barTone = overBudget ? "bg-danger" : percent > 80 ? "bg-warning" : "bg-income"
              const name = b.category?.name || t("budgets.general")
              return (
                <li key={b.id} className="space-y-1.5 py-3">
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <div className="flex min-w-0 items-center gap-2">
                      {b.category && <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: b.category.color }} aria-hidden />}
                      <span className="truncate font-medium">{name}</span>
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      <span className="tnum text-xs text-muted">
                        <CurrencyDisplay value={actual} tone={overBudget ? "danger" : "neutral"} className="text-xs font-normal" />
                        {" / "}
                        <CurrencyDisplay value={budgetAmount} className="text-xs font-normal" />
                      </span>
                      <span className={`tnum text-xs font-semibold ${overBudget ? "text-danger" : percent > 80 ? "text-warning" : "text-income"}`}>
                        {percent.toFixed(0)}%
                      </span>
                      <ConfirmDelete name={name} onConfirm={() => deleteBudget(b.id)} />
                    </div>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-muted-faint" role="progressbar" aria-valuenow={Math.round(percent)} aria-valuemin={0} aria-valuemax={100} aria-label={t("budgets.progressAria", { name })}>
                    <div className={`h-2 rounded-full transition-all ${barTone}`} style={{ width: `${percent}%` }} />
                  </div>
                  {overBudget && <p className="text-xs text-danger">{t("budgets.over")}</p>}
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}
