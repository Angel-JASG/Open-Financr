"use client"

import { useState } from "react"
import { signOut } from "next-auth/react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { SectionHeader } from "@/components/finance/primitives"
import { useT } from "@/components/i18n-provider"
import { toast } from "sonner"

export function DangerZone() {
  const t = useT()
  const [open, setOpen] = useState(false)
  const [password, setPassword] = useState("")
  const [busy, setBusy] = useState(false)

  async function removeAccount() {
    setBusy(true)
    try {
      const res = await fetch("/api/user", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        toast.error(data.error || t("settings.danger.error"))
        return
      }
      toast.success(t("settings.danger.deleted"))
      await signOut({ callbackUrl: "/login" })
    } catch {
      toast.error(t("settings.danger.error"))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section aria-label={t("settings.danger.title")} className="mt-3 rounded-lg border border-line bg-surface p-4 shadow-card">
      <SectionHeader title={t("settings.danger.title")} description={t("settings.danger.desc")} />

      <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted">{t("settings.danger.exportHint")}</p>
        <a href="/api/user/export" download>
          <Button variant="outline">{t("settings.danger.export")}</Button>
        </a>
      </div>

      <div className="mt-4 border-t border-line pt-4">
        <p className="text-sm text-muted">{t("settings.danger.deleteHint")}</p>

        {!open ? (
          <Button variant="outline" className="mt-3 text-expense" onClick={() => setOpen(true)}>
            {t("settings.danger.delete")}
          </Button>
        ) : (
          <div className="mt-3 space-y-3">
            <p className="text-sm text-expense">{t("settings.danger.confirmHint")}</p>
            <Input
              type="password"
              autoComplete="current-password"
              placeholder={t("settings.danger.password")}
              aria-label={t("settings.danger.password")}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="max-w-sm border-line bg-surface"
            />
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => { setOpen(false); setPassword("") }} disabled={busy}>
                {t("settings.danger.cancel")}
              </Button>
              <Button onClick={removeAccount} disabled={busy || password.length === 0}>
                {busy ? "…" : t("settings.danger.confirm")}
              </Button>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
