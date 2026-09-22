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

export function CreateInvoiceDialog({ clients }: { clients: { id: string; name: string }[] }) {
  const router = useRouter()
  const t = useT()
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    const form = new FormData(e.currentTarget)
    const clientId = form.get("clientId") as string
    const selected = clients.find((c) => c.id === clientId)
    const res = await fetch("/api/invoices", {
      method: "POST",
      body: JSON.stringify({
        type: form.get("type"),
        clientId: clientId || null,
        clientName: selected?.name || "",
        concept: form.get("concept"),
        subtotal: parseFloat(form.get("subtotal") as string) || 0,
        issuedAt: form.get("issuedAt") || new Date().toISOString().split("T")[0],
        dueAt: form.get("dueAt") || null,
      }),
      headers: { "Content-Type": "application/json" },
    })
    setLoading(false)
    if (res.ok) { toast.success(t("inv.created")); setOpen(false); router.refresh() }
    else toast.error(t("inv.error"))
  }

  return (
    <CreateDialog label={t("inv.new")} title={t("inv.new")} description={t("inv.newDesc")} open={open} onOpenChange={setOpen}>
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <FormField label={t("inv.field.client")} htmlFor="inv-client">
          <NativeSelect id="inv-client" name="clientId" required defaultValue="">
            <option value="" disabled>{t("inv.select")}</option>
            {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </NativeSelect>
        </FormField>
        <FormField label={t("inv.field.type")} htmlFor="inv-type">
          <NativeSelect id="inv-type" name="type" defaultValue="income">
            <option value="income">{t("inv.type.income")}</option>
            <option value="expense">{t("inv.type.expense")}</option>
          </NativeSelect>
        </FormField>
        <FormField label={t("inv.field.concept")} htmlFor="inv-concept">
          <Input id="inv-concept" name="concept" placeholder={t("inv.field.conceptPlaceholder")} required className="border-line bg-surface" />
        </FormField>
        <FormField label={t("inv.field.subtotal")} htmlFor="inv-subtotal">
          <Input id="inv-subtotal" name="subtotal" type="number" step="0.01" min="0" required placeholder="0.00" className="tnum border-line bg-surface text-base" />
        </FormField>
        <div className="grid grid-cols-2 gap-3">
          <FormField label={t("inv.field.issued")} htmlFor="inv-issued">
            <Input id="inv-issued" name="issuedAt" type="date" defaultValue={new Date().toISOString().split("T")[0]} className="border-line bg-surface" />
          </FormField>
          <FormField label={t("inv.field.due")} htmlFor="inv-due">
            <Input id="inv-due" name="dueAt" type="date" className="border-line bg-surface" />
          </FormField>
        </div>
        <Button type="submit" className="w-full" disabled={loading}>{loading ? t("inv.creating") : t("inv.create")}</Button>
      </form>
    </CreateDialog>
  )
}
