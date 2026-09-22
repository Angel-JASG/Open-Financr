"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { CreateDialog } from "@/components/finance/create-dialog"
import { FormField } from "@/components/finance/form-field"
import { NativeSelect } from "@/components/finance/native-select"
import { cn } from "@/lib/utils"
import { useT } from "@/components/i18n-provider"
import { toast } from "sonner"

interface Props {
  accounts: { id: string; name: string }[]
  categories: { id: string; name: string; type: string }[]
  projectId: string
}

export function ProjectAddTx({ accounts, categories, projectId }: Props) {
  const router = useRouter()
  const t = useT()
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [type, setType] = useState("expense")
  const filtered = categories.filter((c) => c.type === type)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setLoading(true)
    const form = new FormData(e.currentTarget)
    const res = await fetch("/api/transactions", {
      method: "POST",
      body: JSON.stringify({
        type, amount: parseFloat(form.get("amount") as string),
        description: form.get("description"), date: form.get("date"),
        accountId: form.get("accountId"), categoryId: form.get("categoryId") || null,
        projectId, tags: [],
      }),
      headers: { "Content-Type": "application/json" },
    })
    setLoading(false)
    if (res.ok) { toast.success(t("tx.created")); setOpen(false); router.refresh() } else toast.error(t("proj.error"))
  }

  return (
    <CreateDialog label={t("proj.add")} title={t("tx.new.label")} size="xs" open={open} onOpenChange={setOpen}>
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div role="group" aria-label={t("tx.new.typeAria")} className="grid grid-cols-2 gap-1 rounded-md border border-line bg-muted-faint p-1">
          {(["expense", "income"] as const).map((tp) => (
            <button
              key={tp}
              type="button"
              aria-pressed={type === tp}
              onClick={() => setType(tp)}
              className={cn(
                "h-8 rounded text-sm font-medium transition-colors",
                type === tp
                  ? tp === "income" ? "bg-income-soft text-income" : "bg-expense-soft text-expense"
                  : "text-muted hover:text-foreground"
              )}
            >
              {tp === "expense" ? t("tx.type.expense") : t("tx.type.income")}
            </button>
          ))}
        </div>
        <FormField label={t("tx.field.amount")} htmlFor="ptx-amount">
          <Input id="ptx-amount" name="amount" type="number" step="0.01" min="0" required placeholder="0.00" className="tnum border-line bg-surface text-base" />
        </FormField>
        <FormField label={t("tx.field.description")} htmlFor="ptx-desc">
          <Input id="ptx-desc" name="description" placeholder={t("tx.field.descriptionPlaceholder")} className="border-line bg-surface" />
        </FormField>
        <div className="grid grid-cols-2 gap-3">
          <FormField label={t("tx.field.date")} htmlFor="ptx-date">
            <Input id="ptx-date" name="date" type="date" required defaultValue={new Date().toISOString().split("T")[0]} className="border-line bg-surface" />
          </FormField>
          <FormField label={t("tx.field.account")} htmlFor="ptx-account">
            <NativeSelect id="ptx-account" name="accountId" required defaultValue="">
              <option value="" disabled>{t("tx.field.select")}</option>
              {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </NativeSelect>
          </FormField>
        </div>
        <FormField label={t("tx.field.category")} htmlFor="ptx-category">
          <NativeSelect id="ptx-category" name="categoryId" defaultValue="">
            <option value="">{t("tx.field.none")}</option>
            {filtered.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </NativeSelect>
        </FormField>
        <Button type="submit" className="w-full" disabled={loading}>{loading ? t("tx.creating") : t("tx.createShort")}</Button>
      </form>
    </CreateDialog>
  )
}
