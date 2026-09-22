"use client"

import { useState } from "react"
import { signIn } from "next-auth/react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { AuthShell } from "../auth-shell"
import { FormField } from "@/components/finance/form-field"
import { useT } from "@/components/i18n-provider"
import { toast } from "sonner"

export default function LoginPage() {
  const router = useRouter()
  const t = useT()
  const [loading, setLoading] = useState(false)
  const [show2FA, setShow2FA] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)

    const form = new FormData(e.currentTarget)
    const res = await signIn("credentials", {
      email: form.get("email"),
      password: form.get("password"),
      twoFactorCode: form.get("twoFactorCode"),
      redirect: false,
    })

    setLoading(false)

    if (res?.error === "2fa_required") {
      setShow2FA(true)
      toast.info(t("auth.login.twoFaPrompt"))
    } else if (res?.error === "2fa_invalid") {
      toast.error(t("auth.login.twoFaInvalid"))
    } else if (res?.error) {
      toast.error(t("auth.login.invalid"))
    } else {
      router.push("/dashboard")
      router.refresh()
    }
  }

  return (
    <AuthShell
      title={t("auth.login.title")}
      description={t("auth.login.desc")}
      footer={<>{t("auth.login.noAccount")} <a href="/register" className="font-medium text-primary hover:underline">{t("auth.login.register")}</a></>}
    >
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <FormField label={t("auth.field.email")} htmlFor="email">
          <Input id="email" name="email" type="email" placeholder="tu@email.com" required autoComplete="email" className="border-line bg-surface" />
        </FormField>
        <FormField label={t("auth.field.password")} htmlFor="password">
          <Input id="password" name="password" type="password" required autoComplete="current-password" className="border-line bg-surface" />
        </FormField>
        {show2FA && (
          <FormField label={t("auth.login.twoFaLabel")} htmlFor="twoFactorCode">
            <Input id="twoFactorCode" name="twoFactorCode" type="text" inputMode="numeric" maxLength={6} placeholder={t("auth.login.twoFaPlaceholder")} autoFocus autoComplete="one-time-code" className="tnum border-line bg-surface" />
          </FormField>
        )}
        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? t("auth.login.submitting") : t("auth.login.submit")}
        </Button>
        <p className="text-center text-[13px]">
          <a href="/recovery" className="text-muted transition-colors hover:text-foreground">{t("auth.login.forgot")}</a>
        </p>
      </form>
    </AuthShell>
  )
}
