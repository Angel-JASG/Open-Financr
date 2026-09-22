"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { AuthShell } from "../auth-shell"
import { FormField } from "@/components/finance/form-field"
import { useT } from "@/components/i18n-provider"
import { toast } from "sonner"

export default function RecoveryPage() {
  const router = useRouter()
  const t = useT()
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    const form = new FormData(e.currentTarget)
    const res = await fetch("/api/auth/recovery", {
      method: "POST",
      body: JSON.stringify({
        email: form.get("email"),
        code: (form.get("code") as string).toUpperCase(),
        newPassword: form.get("newPassword"),
      }),
      headers: { "Content-Type": "application/json" },
    })
    setLoading(false)
    if (res.ok) {
      setDone(true)
      toast.success(t("auth.recovery.doneDesc"))
    } else {
      const data = await res.json()
      toast.error(data.error || t("auth.recovery.error"))
    }
  }

  if (done) {
    return (
      <AuthShell title={t("auth.recovery.doneTitle")} description={t("auth.recovery.doneDesc")}>
        <Button className="w-full" onClick={() => router.push("/login")}>{t("auth.recovery.goLogin")}</Button>
      </AuthShell>
    )
  }

  return (
    <AuthShell
      title={t("auth.recovery.title")}
      description={t("auth.recovery.desc")}
      footer={<a href="/login" className="font-medium text-primary hover:underline">{t("auth.recovery.backLogin")}</a>}
    >
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <FormField label={t("auth.field.email")} htmlFor="email">
          <Input id="email" name="email" type="email" required placeholder="tu@email.com" autoComplete="email" className="border-line bg-surface" />
        </FormField>
        <FormField label={t("auth.recovery.codeLabel")} htmlFor="code" hint={t("auth.recovery.codeHint")}>
          <Input id="code" name="code" required placeholder="A1B2C3D4E5F6A7B8" maxLength={16} className="tnum border-line bg-surface uppercase" />
        </FormField>
        <FormField label={t("auth.recovery.newPassword")} htmlFor="newPassword">
          <Input id="newPassword" name="newPassword" type="password" required minLength={8} autoComplete="new-password" className="border-line bg-surface" />
        </FormField>
        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? t("auth.recovery.submitting") : t("auth.recovery.submit")}
        </Button>
      </form>
    </AuthShell>
  )
}
