"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { AuthShell } from "../auth-shell"
import { FormField } from "@/components/finance/form-field"
import { NativeSelect } from "@/components/finance/native-select"
import { useT } from "@/components/i18n-provider"
import { toast } from "sonner"

export default function RegisterPage() {
  const router = useRouter()
  const t = useT()
  const [loading, setLoading] = useState(false)
  const [recoveryCode, setRecoveryCode] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)

    const form = new FormData(e.currentTarget)
    const res = await fetch("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({
        name: form.get("name"),
        email: form.get("email"),
        password: form.get("password"),
        profileType: form.get("profileType"),
      }),
      headers: { "Content-Type": "application/json" },
    })

    setLoading(false)

    if (res.ok) {
      const data = await res.json()
      setRecoveryCode(data.recoveryCode)
    } else {
      const data = await res.json()
      toast.error(data.error || t("auth.register.error"))
    }
  }

  if (recoveryCode) {
    return (
      <AuthShell
        title={t("auth.register.recoveryTitle")}
        description={t("auth.register.recoveryDesc")}
      >
        <div className="space-y-3.5">
          <p className="tnum rounded-lg border border-line bg-background px-3 py-2.5 text-center font-mono text-lg tracking-wider">{recoveryCode}</p>
          <Button
            className="w-full"
            onClick={() => {
              navigator.clipboard?.writeText(recoveryCode)
              toast.success(t("auth.register.copied"))
            }}
            variant="outline"
          >
            {t("auth.register.copy")}
          </Button>
          <Button className="w-full" onClick={() => router.push("/login")}>
            {t("auth.register.saved")}
          </Button>
        </div>
      </AuthShell>
    )
  }

  return (
    <AuthShell
      title={t("auth.register.title")}
      description={t("auth.register.desc")}
      footer={<>{t("auth.register.haveAccount")} <a href="/login" className="font-medium text-primary hover:underline">{t("auth.register.login")}</a></>}
    >
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <FormField label={t("auth.register.name")} htmlFor="name">
          <Input id="name" name="name" placeholder={t("auth.register.namePlaceholder")} required autoComplete="name" className="border-line bg-surface" />
        </FormField>
        <FormField label={t("auth.field.email")} htmlFor="email">
          <Input id="email" name="email" type="email" placeholder="tu@email.com" required autoComplete="email" className="border-line bg-surface" />
        </FormField>
        <FormField label={t("auth.field.password")} htmlFor="password" hint={t("auth.register.passwordHint")}>
          <Input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" className="border-line bg-surface" />
        </FormField>
        <FormField label={t("auth.register.profileType")} htmlFor="profileType">
          <NativeSelect name="profileType" id="profileType" defaultValue="personal">
            <option value="personal">{t("auth.register.personal")}</option>
            <option value="business">{t("auth.register.business")}</option>
          </NativeSelect>
        </FormField>
        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? t("auth.register.submitting") : t("auth.register.submit")}
        </Button>
      </form>
    </AuthShell>
  )
}
