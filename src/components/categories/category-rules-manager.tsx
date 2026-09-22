"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { NativeSelect } from "@/components/finance/native-select"
import { ConfirmDelete } from "@/components/finance/confirm-delete"
import { SectionHeader } from "@/components/finance/primitives"
import { useT } from "@/components/i18n-provider"
import { toast } from "sonner"

type Rule = { id: string; pattern: string; category: { id: string; name: string; color: string } }
type Category = { id: string; name: string; type: string }

export function CategoryRulesManager() {
  const t = useT()
  const [rules, setRules] = useState<Rule[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(false)

  async function reloadRules() {
    setRules(await fetch("/api/category-rules").then((res) => res.json()))
  }

  useEffect(() => {
    fetch("/api/category-rules").then((res) => res.json()).then(setRules)
    fetch("/api/categories").then((res) => res.json()).then(setCategories)
  }, [])

  async function addRule(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const formEl = e.currentTarget
    const form = new FormData(formEl)
    const pattern = form.get("pattern")
    const categoryId = form.get("categoryId")
    if (!pattern || !categoryId) return
    setLoading(true)
    const res = await fetch("/api/category-rules", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pattern, categoryId }),
    })
    setLoading(false)
    if (res.ok) {
      toast.success(t("rules.created"))
      formEl.reset()
      reloadRules()
    } else {
      toast.error(t("rules.error"))
    }
  }

  return (
    <section className="rounded-lg border border-line bg-surface p-4 shadow-card">
      <SectionHeader
        title={t("rules.title")}
        description={t("rules.desc")}
      />
      {rules.length > 0 && (
        <ul className="mt-1 divide-y divide-soft">
          {rules.map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-3 py-2.5">
              <div className="flex min-w-0 items-center gap-2 text-sm">
                <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: r.category.color }} aria-hidden />
                <span className="truncate">
                  <span className="font-medium">“{r.pattern}”</span>
                  <span className="text-muted"> → {r.category.name}</span>
                </span>
              </div>
              <ConfirmDelete
                name={t("rules.deleteName", { pattern: r.pattern })}
                onConfirm={async () => {
                  await fetch(`/api/category-rules/${r.id}`, { method: "DELETE" })
                  reloadRules()
                }}
              />
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={addRule} className="mt-3 flex flex-col gap-2 border-t border-soft pt-3 sm:flex-row">
        <Input name="pattern" placeholder={t("rules.patternPlaceholder")} required aria-label={t("rules.patternAria")} className="flex-1 border-line bg-surface" />
        <NativeSelect name="categoryId" required aria-label={t("rules.categoryAria")} className="sm:w-44">
          <option value="">{t("rules.categoryPlaceholder")}</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </NativeSelect>
        <Button type="submit" disabled={loading}>{loading ? "…" : t("rules.add")}</Button>
      </form>
    </section>
  )
}
