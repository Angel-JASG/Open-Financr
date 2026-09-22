"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { CreateDialog } from "@/components/finance/create-dialog"
import { FormField } from "@/components/finance/form-field"
import { NativeSelect } from "@/components/finance/native-select"
import { useT } from "@/components/i18n-provider"
import { toast } from "sonner"

export function CreateAccountDialog() {
  const router = useRouter()
  const t = useT()
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    const form = new FormData(e.currentTarget)
    const res = await fetch("/api/accounts", {
      method: "POST",
      body: JSON.stringify({ name: form.get("name"), type: form.get("type"), balance: parseFloat(form.get("balance") as string) || 0 }),
      headers: { "Content-Type": "application/json" },
    })
    setLoading(false)
    if (res.ok) { toast.success(t("account.created")); setOpen(false); router.refresh() }
    else toast.error(t("account.createError"))
  }

  return (
    <CreateDialog label={t("account.new")} title={t("account.new")} open={open} onOpenChange={setOpen}>
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <FormField label={t("account.field.name")} htmlFor="acc-name">
          <Input id="acc-name" name="name" placeholder={t("account.field.namePlaceholder")} required className="border-line bg-surface" />
        </FormField>
        <FormField label={t("account.field.type")} htmlFor="acc-type">
          <NativeSelect name="type" id="acc-type" defaultValue="bank">
            <option value="bank">{t("accounts.type.bank")}</option>
            <option value="cash">{t("accounts.type.cash")}</option>
            <option value="credit">{t("accounts.type.credit")}</option>
            <option value="investment">{t("accounts.type.investment")}</option>
          </NativeSelect>
        </FormField>
        <FormField label={t("account.field.balance")} htmlFor="acc-balance">
          <Input id="acc-balance" name="balance" type="number" step="0.01" placeholder="0.00" className="tnum border-line bg-surface" />
        </FormField>
        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? t("account.creating") : t("account.create")}
        </Button>
      </form>
    </CreateDialog>
  )
}
