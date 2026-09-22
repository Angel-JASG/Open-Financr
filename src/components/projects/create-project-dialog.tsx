"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { CreateDialog } from "@/components/finance/create-dialog"
import { FormField } from "@/components/finance/form-field"
import { useT } from "@/components/i18n-provider"
import { toast } from "sonner"

export function CreateProjectDialog() {
  const router = useRouter()
  const t = useT()
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    const form = new FormData(e.currentTarget)
    const res = await fetch("/api/projects", {
      method: "POST",
      body: JSON.stringify({ name: form.get("name"), description: form.get("description"), budget: parseFloat(form.get("budget") as string) || 0 }),
      headers: { "Content-Type": "application/json" },
    })
    setLoading(false)
    if (res.ok) { toast.success(t("proj.created")); setOpen(false); router.refresh() } else toast.error(t("proj.error"))
  }

  return (
    <CreateDialog label={t("proj.new")} title={t("proj.new")} description={t("proj.newDesc")} open={open} onOpenChange={setOpen}>
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <FormField label={t("proj.field.name")} htmlFor="proj-name">
          <Input id="proj-name" name="name" placeholder={t("proj.field.namePlaceholder")} required className="border-line bg-surface" />
        </FormField>
        <FormField label={t("proj.field.description")} htmlFor="proj-desc">
          <Textarea id="proj-desc" name="description" placeholder={t("proj.field.descriptionPlaceholder")} className="border-line bg-surface" />
        </FormField>
        <FormField label={t("proj.field.budget")} htmlFor="proj-budget">
          <Input id="proj-budget" name="budget" type="number" step="0.01" min="0" placeholder="0.00" className="tnum border-line bg-surface" />
        </FormField>
        <Button type="submit" className="w-full" disabled={loading}>{loading ? t("proj.creating") : t("proj.create")}</Button>
      </form>
    </CreateDialog>
  )
}
