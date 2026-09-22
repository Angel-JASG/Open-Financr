"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Pencil, Tags } from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { PageHeader, SectionHeader, EmptyState } from "@/components/finance/primitives"
import { CreateDialog } from "@/components/finance/create-dialog"
import { FormField } from "@/components/finance/form-field"
import { NativeSelect } from "@/components/finance/native-select"
import { ConfirmDelete } from "@/components/finance/confirm-delete"
import { CategoryRulesManager } from "@/components/categories/category-rules-manager"
import { useT } from "@/components/i18n-provider"

type Category = { id: string; name: string; type: string; color: string }

const PRESET_COLORS = ["#10b981", "#ef4444", "#3b82f6", "#f59e0b", "#8b5cf6", "#ec4899", "#06b6d4", "#f97316", "#84cc16", "#6366f1"]

function CategoryRow({ c, onEdit, onDelete }: { c: Category; onEdit: () => void; onDelete: (id: string) => Promise<Response> }) {
  const t = useT()
  return (
    <li className="flex items-center justify-between gap-3 py-2.5">
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: c.color }} aria-hidden />
        <span className="truncate text-sm">{c.name}</span>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7 text-muted hover:text-foreground"
          onClick={onEdit}
          aria-label={t("cat.editAria", { name: c.name })}
        >
          <Pencil className="h-3.5 w-3.5" aria-hidden />
        </Button>
        <ConfirmDelete name={c.name} onConfirm={() => onDelete(c.id)} />
      </div>
    </li>
  )
}

function CategorySection({ title, hint, items, emptyText, onEdit, onDelete }: {
  title: string; hint: string; items: Category[]; emptyText: string
  onEdit: (c: Category) => void; onDelete: (id: string) => Promise<Response>
}) {
  return (
    <section className="rounded-lg border border-line bg-surface p-4 shadow-card">
      <SectionHeader
        title={title}
        description={hint}
        action={items.length > 0 ? <Badge variant="outline" className="tnum text-[11px]">{items.length}</Badge> : undefined}
      />
      {items.length === 0 ? (
        <p className="py-4 text-center text-sm text-muted">{emptyText}</p>
      ) : (
        <ul className="mt-1 divide-y divide-soft">
          {items.map((c) => <CategoryRow key={c.id} c={c} onEdit={() => onEdit(c)} onDelete={onDelete} />)}
        </ul>
      )}
    </section>
  )
}

export default function CategoriesPage() {
  const router = useRouter()
  const t = useT()
  const [categories, setCategories] = useState<Category[]>([])
  const [open, setOpen] = useState(false)
  const [editCat, setEditCat] = useState<Category | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => { fetch("/api/categories").then((r) => r.json()).then(setCategories) }, [])

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    const form = new FormData(e.currentTarget)
    const data = { name: form.get("name"), type: form.get("type"), color: form.get("color") }
    const url = editCat ? `/api/categories/${editCat.id}` : "/api/categories"
    const method = editCat ? "PUT" : "POST"
    const res = await fetch(url, { method, body: JSON.stringify(data), headers: { "Content-Type": "application/json" } })
    setLoading(false)
    if (res.ok) { toast.success(editCat ? t("cat.updated") : t("cat.created")); setOpen(false); setEditCat(null); router.refresh() }
    else toast.error(t("cat.error"))
  }

  async function deleteCat(id: string) {
    return fetch(`/api/categories/${id}`, { method: "DELETE" })
  }

  const incomeCats = categories.filter((c) => c.type === "income")
  const expenseCats = categories.filter((c) => c.type === "expense")

  function editCategory(c: Category) {
    setEditCat(c)
    setOpen(true)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("cat.title")}
        description={t("cat.desc")}
        actions={
          <CreateDialog
            label={t("cat.new")}
            title={editCat ? t("cat.edit") : t("cat.new")}
            description={t("cat.newDesc")}
            open={open}
            onOpenChange={(v) => { setOpen(v); if (!v) setEditCat(null) }}
          >
            <form onSubmit={handleSubmit} className="space-y-4" key={editCat?.id ?? "new"}>
              <FormField label={t("cat.field.name")} htmlFor="cat-name">
                <Input id="cat-name" name="name" required defaultValue={editCat?.name} placeholder={t("cat.field.namePlaceholder")} className="border-line bg-surface" />
              </FormField>
              <FormField label={t("cat.field.type")} htmlFor="cat-type">
                <NativeSelect id="cat-type" name="type" defaultValue={editCat?.type || "expense"}>
                  <option value="income">{t("cat.type.income")}</option>
                  <option value="expense">{t("cat.type.expense")}</option>
                </NativeSelect>
              </FormField>
              <FormField label={t("cat.field.color")} hint={t("cat.field.colorHint")}>
                <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={t("cat.colorAria")}>
                  {PRESET_COLORS.map((c) => (
                    <label key={c} className="cursor-pointer" title={c}>
                      <input type="radio" name="color" value={c} defaultChecked={editCat?.color === c || (!editCat && c === PRESET_COLORS[0])} className="peer sr-only" />
                      <span
                        aria-hidden
                        className={cn(
                          "block h-7 w-7 rounded-full border-2 border-transparent transition-transform",
                          "peer-checked:border-foreground peer-checked:scale-110 peer-focus-visible:border-foreground hover:scale-105"
                        )}
                        style={{ backgroundColor: c }}
                      />
                    </label>
                  ))}
                </div>
              </FormField>
              <Button type="submit" className="w-full" disabled={loading}>{loading ? t("common.loading") : editCat ? t("cat.save") : t("cat.create")}</Button>
            </form>
          </CreateDialog>
        }
      />

      {categories.length === 0 ? (
        <div className="rounded-lg border border-line bg-surface shadow-card">
          <EmptyState
            icon={Tags}
            title={t("cat.empty.title")}
            hint={t("cat.empty.hint")}
          />
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          <CategorySection title={t("cat.income.title")} hint={t("cat.income.hint")} items={incomeCats} emptyText={t("cat.emptyIncome")} onEdit={editCategory} onDelete={deleteCat} />
          <CategorySection title={t("cat.expense.title")} hint={t("cat.expense.hint")} items={expenseCats} emptyText={t("cat.emptyExpense")} onEdit={editCategory} onDelete={deleteCat} />
        </div>
      )}

      <CategoryRulesManager />
    </div>
  )
}
