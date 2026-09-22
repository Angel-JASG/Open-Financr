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

const TYPE_KEYS: Record<string, "tx.type.expense" | "tx.type.income" | "tx.type.transfer"> = {
  expense: "tx.type.expense",
  income: "tx.type.income",
  transfer: "tx.type.transfer",
}

export function AddTransactionButton({
  accounts,
  categories,
  projectId,
}: {
  accounts: { id: string; name: string }[]
  categories: { id: string; name: string; type: string }[]
  projectId?: string
}) {
  const router = useRouter()
  const t = useT()
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [type, setType] = useState("expense")
  const filteredCategories = categories.filter((c) => c.type === type)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    const form = new FormData(e.currentTarget)
    const res = await fetch("/api/transactions", {
      method: "POST",
      body: JSON.stringify({
        type, amount: parseFloat(form.get("amount") as string),
        description: form.get("description"),
        date: form.get("date") || new Date().toISOString().split("T")[0],
        accountId: form.get("accountId"),
        transferAccountId: type === "transfer" ? form.get("transferAccountId") : null,
        categoryId: type === "transfer" ? null : (form.get("categoryId") || null),
        projectId: projectId || null, tags: [],
      }),
      headers: { "Content-Type": "application/json" },
    })
    setLoading(false)
    if (res.ok) { toast.success(t("tx.created")); setOpen(false); router.refresh() }
    else toast.error(t("tx.createError"))
  }

  return (
    <CreateDialog
      label={projectId ? t("tx.new.labelShort") : t("tx.new.label")}
      title={t("tx.new.label")}
      size={projectId ? "xs" : "sm"}
      open={open}
      onOpenChange={setOpen}
    >
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div role="group" aria-label={t("tx.new.typeAria")} className="grid grid-cols-3 gap-1 rounded-md border border-line bg-muted-faint p-1">
          {(["expense", "income", "transfer"] as const).map((tp) => (
            <button
              key={tp}
              type="button"
              aria-pressed={type === tp}
              onClick={() => setType(tp)}
              className={cn(
                "h-8 rounded text-sm font-medium transition-colors",
                type === tp
                  ? tp === "income" ? "bg-income-soft text-income" : tp === "expense" ? "bg-expense-soft text-expense" : "bg-primary-soft text-primary"
                  : "text-muted hover:text-foreground"
              )}
            >
              {t(TYPE_KEYS[tp])}
            </button>
          ))}
        </div>
        <FormField label={t("tx.field.amount")} htmlFor="tx-amount">
          <Input id="tx-amount" name="amount" type="number" step="0.01" min="0" required placeholder={t("tx.field.amountPlaceholder")} className="tnum border-line bg-surface text-base" />
        </FormField>
        <FormField label={t("tx.field.description")} htmlFor="tx-desc">
          <Input id="tx-desc" name="description" placeholder={t("tx.field.descriptionPlaceholder")} className="border-line bg-surface" />
        </FormField>
        <div className="grid grid-cols-2 gap-3">
          <FormField label={t("tx.field.date")} htmlFor="tx-date">
            <Input id="tx-date" name="date" type="date" required defaultValue={new Date().toISOString().split("T")[0]} className="border-line bg-surface" />
          </FormField>
          <FormField label={type === "transfer" ? t("tx.field.from") : t("tx.field.account")} htmlFor="tx-account">
            <NativeSelect name="accountId" id="tx-account" required>
              <option value="">{t("tx.field.select")}</option>
              {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </NativeSelect>
          </FormField>
        </div>
        {type === "transfer" ? (
          <FormField label={t("tx.field.to")} htmlFor="tx-transfer-account">
            <NativeSelect name="transferAccountId" id="tx-transfer-account" required>
              <option value="">{t("tx.field.select")}</option>
              {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </NativeSelect>
          </FormField>
        ) : (
          <FormField label={t("tx.field.category")} htmlFor="tx-category">
            <NativeSelect name="categoryId" id="tx-category">
              <option value="">{t("tx.field.none")}</option>
              {filteredCategories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </NativeSelect>
          </FormField>
        )}
        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? t("tx.creating") : t("tx.create")}
        </Button>
      </form>
    </CreateDialog>
  )
}
