"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { SectionHeader } from "@/components/finance/primitives"
import { FormField } from "@/components/finance/form-field"
import { NativeSelect } from "@/components/finance/native-select"
import { useT } from "@/components/i18n-provider"
import { toast } from "sonner"

interface Props {
  user: { id: string; name: string; email: string; image: string | null }
  org: { id: string; name: string; type: string; currency: string; emergencyFundMonths: number; riskProfile: string | null; stockProvider: string | null }
  members: { id: string; role: string; user: { id: string; name: string; email: string; image: string | null } }[]
  hasRecoveryCode: boolean
  invitations: { id: string; email: string; role: string; token: string; expiresAt: string }[]
}

const roleMeta: Record<string, string> = {
  owner: "border-0 bg-primary-soft text-primary",
  admin: "border-0 bg-info-soft text-info",
  member: "border-0 bg-muted-faint text-muted",
}

export function SettingsContent({ user, org, members, hasRecoveryCode, invitations }: Props) {
  const router = useRouter()
  const t = useT()
  const [name, setName] = useState(user.name)
  const [imageUrl, setImageUrl] = useState(user.image || "")
  const [emergencyMonths, setEmergencyMonths] = useState(org.emergencyFundMonths)
  const [stockProvider, setStockProvider] = useState(org.stockProvider ?? "manual")
  const [stockKey, setStockKey] = useState("")
  const [saving, setSaving] = useState(false)
  const [recoveryCode, setRecoveryCode] = useState("")
  const [showNewCode, setShowNewCode] = useState(false)
  const [inviteEmail, setInviteEmail] = useState("")
  const [inviteRole, setInviteRole] = useState("member")
  const [inviting, setInviting] = useState(false)
  const [pendingInvites, setPendingInvites] = useState(invitations)
  const initials = user.name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2)

  async function saveProfile() { setSaving(true); await fetch("/api/user/profile", { method: "PUT", body: JSON.stringify({ name, image: imageUrl || null }), headers: { "Content-Type": "application/json" } }); setSaving(false); toast.success(t("settings.savedProfile")); router.refresh() }
  async function saveOrgSettings() { setSaving(true); await fetch("/api/org/settings", { method: "PUT", body: JSON.stringify({ emergencyFundMonths: emergencyMonths }), headers: { "Content-Type": "application/json" } }); setSaving(false); toast.success(t("settings.savedOrg")); router.refresh() }
  async function saveStockSettings() { setSaving(true); await fetch("/api/org/settings", { method: "PUT", body: JSON.stringify({ stockProvider, ...(stockKey ? { stockProviderKey: stockKey } : {}) }), headers: { "Content-Type": "application/json" } }); setSaving(false); setStockKey(""); toast.success(t("settings.stocks.saved")); router.refresh() }

  async function generateRecoveryCode() {
    const res = await fetch("/api/auth/recovery-code", { method: "POST" })
    const data = await res.json()
    if (data.code) { setRecoveryCode(data.code); setShowNewCode(true); toast.success(t("settings.recovery.generated")) }
  }

  async function changeMemberRole(memberId: string, role: string) {
    await fetch(`/api/organizations/${org.id}/members`, { method: "PUT", body: JSON.stringify({ memberId, role }), headers: { "Content-Type": "application/json" } })
    toast.success(t("settings.members.roleUpdated")); router.refresh()
  }

  async function removeMember(memberId: string) {
    await fetch(`/api/organizations/${org.id}/members?id=${memberId}`, { method: "DELETE" })
    toast.success(t("settings.members.removed")); router.refresh()
  }

  async function sendInvite(e: React.FormEvent) {
    e.preventDefault()
    if (!inviteEmail) return
    setInviting(true)
    const res = await fetch(`/api/organizations/${org.id}/invite`, {
      method: "POST",
      body: JSON.stringify({ email: inviteEmail, role: inviteRole }),
      headers: { "Content-Type": "application/json" },
    })
    setInviting(false)
    if (res.ok) {
      toast.success(t("settings.invite.created"))
      setInviteEmail("")
      const updated = await fetch(`/api/organizations/${org.id}/invite`).then((r) => r.json())
      setPendingInvites(updated)
    } else {
      toast.error(t("settings.invite.error"))
    }
  }

  async function cancelInvite(id: string) {
    const res = await fetch(`/api/invitations/${id}`, { method: "DELETE" })
    if (res.ok) {
      toast.success(t("settings.invite.cancelled"))
      setPendingInvites((p) => p.filter((i) => i.id !== id))
    } else toast.error(t("settings.invite.cancelError"))
  }

  function copyLink(token: string) {
    const url = `${window.location.origin}/invite/${token}`
    navigator.clipboard.writeText(url)
    toast.success(t("settings.invite.copied"))
  }

  return (
    <div className="grid max-w-2xl gap-3">
      <section aria-label={t("settings.profileAria")} className="rounded-lg border border-line bg-surface p-4 shadow-card">
        <SectionHeader title={t("settings.profile.title")} description={t("settings.profile.desc")} />
        <div className="mt-3 flex items-center gap-4">
          <Avatar className="h-16 w-16"><AvatarImage src={user.image || ""} alt={user.name || ""} /><AvatarFallback className="text-lg">{initials}</AvatarFallback></Avatar>
          <FormField label={t("settings.avatarUrl")} htmlFor="set-avatar" className="flex-1">
            <Input id="set-avatar" value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} placeholder={t("settings.avatarPlaceholder")} className="border-line bg-surface" />
          </FormField>
        </div>
        <div className="mt-3 space-y-3">
          <FormField label={t("settings.name")} htmlFor="set-name">
            <Input id="set-name" value={name} onChange={(e) => setName(e.target.value)} className="border-line bg-surface" />
          </FormField>
          <FormField label={t("settings.email")} htmlFor="set-email">
            <Input id="set-email" value={user.email} disabled className="border-line bg-surface opacity-60" />
          </FormField>
          <FormField label={t("settings.role")} htmlFor="set-role">
            <Input id="set-role" value={members.find((m) => m.user.id === user.id)?.role || "owner"} disabled className="w-32 border-line bg-surface opacity-60" />
          </FormField>
          <Button onClick={saveProfile} disabled={saving}>{saving ? t("settings.saving") : t("settings.save")}</Button>
        </div>
      </section>

      <section aria-label={t("settings.orgAria")} className="rounded-lg border border-line bg-surface p-4 shadow-card">
        <SectionHeader title={t("settings.org.title")} description={t("settings.org.desc")} />
        <dl className="mt-3 divide-y divide-soft text-sm">
          <div className="flex items-center justify-between py-2">
            <dt className="text-muted">{t("settings.org.name")}</dt><dd className="font-medium">{org.name}</dd>
          </div>
          <div className="flex items-center justify-between py-2">
            <dt className="text-muted">{t("settings.org.type")}</dt>
            <dd><Badge className={`capitalize ${org.type === "business" ? "border-0 bg-info-soft text-info" : "border-0 bg-primary-soft text-primary"}`}>{org.type === "business" ? t("dashboard.business") : t("dashboard.personal")}</Badge></dd>
          </div>
          <div className="flex items-center justify-between py-2">
            <dt className="text-muted">{t("settings.org.currency")}</dt><dd className="tnum font-medium">{org.currency}</dd>
          </div>
          <div className="flex items-center justify-between py-2">
            <dt className="text-muted">{t("settings.org.risk")}</dt>
            <dd><Badge variant="outline">{org.riskProfile === "conservative" ? t("settings.risk.conservative") : org.riskProfile === "moderate" ? t("settings.risk.moderate") : org.riskProfile === "aggressive" ? t("settings.risk.aggressive") : t("settings.risk.none")}</Badge></dd>
          </div>
        </dl>
      </section>

      <section aria-label={t("settings.stocks.title")} className="rounded-lg border border-line bg-surface p-4 shadow-card">
        <SectionHeader title={t("settings.stocks.title")} description={t("settings.stocks.desc")} />
        <div className="mt-3 space-y-3">
          <FormField label={t("settings.stocks.provider")} htmlFor="set-stock-provider">
            <NativeSelect id="set-stock-provider" value={stockProvider} onChange={setStockProvider}>
              <option value="manual">{t("settings.stocks.manual")}</option>
              <option value="yahoo">Yahoo Finance</option>
              <option value="finnhub">Finnhub</option>
            </NativeSelect>
          </FormField>
          {stockProvider === "yahoo" && (
            <p className="text-xs text-muted">{t("settings.stocks.yahooHint")}</p>
          )}
          {stockProvider === "finnhub" && (
            <FormField label={t("settings.stocks.key")} htmlFor="set-stock-key" hint={t("settings.stocks.keyHint")}>
              <Input id="set-stock-key" value={stockKey} onChange={(e) => setStockKey(e.target.value)} placeholder="••••••••" className="border-line bg-surface" />
            </FormField>
          )}
          <Button onClick={saveStockSettings} disabled={saving}>{saving ? t("settings.saving") : t("settings.save")}</Button>
        </div>
      </section>

      <section aria-label={t("settings.membersAria")} className="rounded-lg border border-line bg-surface p-4 shadow-card">
        <SectionHeader title={t("settings.members.title", { n: members.length })} description={t("settings.members.desc")} />
        <ul className="mt-3 divide-y divide-soft">
          {members.map((m) => (
            <li key={m.id} className="flex items-center justify-between gap-2 py-2.5">
              <div className="flex min-w-0 items-center gap-3">
                <Avatar className="h-8 w-8"><AvatarFallback className="text-xs">{(m.user.name || "?")[0].toUpperCase()}</AvatarFallback></Avatar>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{m.user.name || t("settings.members.noName")}</p>
                  <p className="truncate text-xs text-muted">{m.user.email}</p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {m.role === "owner" ? (
                  <Badge className={roleMeta.owner}>{t("settings.members.owner")}</Badge>
                ) : (
                  <NativeSelect value={m.role} onChange={(v) => changeMemberRole(m.id, v)} aria-label={t("settings.members.roleAria", { email: m.user.email })} className="h-7 w-auto text-xs">
                    <option value="admin">{t("settings.members.admin")}</option>
                    <option value="member">{t("settings.members.member")}</option>
                  </NativeSelect>
                )}
                {m.role !== "owner" && (
                  <button
                    type="button"
                    onClick={() => removeMember(m.id)}
                    aria-label={t("settings.members.removeAria", { email: m.user.email })}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted transition-colors hover:bg-danger-soft hover:text-danger"
                  >
                    <span aria-hidden className="text-xs">✕</span>
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>

        <form onSubmit={sendInvite} className="mt-3 flex gap-2 border-t border-soft pt-3">
          <Input placeholder={t("settings.invite.placeholder")} aria-label={t("settings.invite.emailAria")} value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} type="email" className="flex-1 border-line bg-surface" />
          <NativeSelect value={inviteRole} onChange={setInviteRole} aria-label={t("settings.invite.roleAria")} className="w-28">
            <option value="member">{t("settings.members.member")}</option>
            <option value="admin">{t("settings.members.admin")}</option>
          </NativeSelect>
          <Button type="submit" disabled={inviting}>{inviting ? "…" : t("settings.invite.send")}</Button>
        </form>

        {pendingInvites.length > 0 && (
          <div className="mt-3 space-y-2">
            <p className="text-xs font-medium text-muted">{t("settings.invite.pending")}</p>
            {pendingInvites.map((inv) => (
              <div key={inv.id} className="flex items-center justify-between gap-2 rounded-md bg-muted-faint px-3 py-2">
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium">{inv.email}</p>
                  <p className="tnum text-[10px] text-muted">{t("settings.invite.expires", { date: new Date(inv.expiresAt).toLocaleDateString() })}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => copyLink(inv.token)}>{t("settings.invite.copy")}</Button>
                  <button
                    type="button"
                    onClick={() => cancelInvite(inv.id)}
                    aria-label={t("settings.invite.cancelAria", { email: inv.email })}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted transition-colors hover:bg-danger-soft hover:text-danger"
                  >
                    <span aria-hidden className="text-xs">✕</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section aria-label={t("settings.emergencyAria")} className="rounded-lg border border-line bg-surface p-4 shadow-card">
        <SectionHeader title={t("settings.emergency.title")} description={t("settings.emergency.desc")} />
        <div className="mt-3 space-y-3">
          <FormField label={t("settings.emergency.months")} htmlFor="set-emergency">
            <NativeSelect id="set-emergency" value={String(emergencyMonths)} onChange={(v) => setEmergencyMonths(Number(v))}>
              {[1, 2, 3, 4, 5, 6, 9, 12].map((n) => <option key={n} value={n}>{n === 1 ? t("settings.emergency.monthOne", { n }) : t("settings.emergency.monthMany", { n })}</option>)}
            </NativeSelect>
          </FormField>
          <Button onClick={saveOrgSettings} variant="outline" disabled={saving}>{saving ? t("settings.saving") : t("settings.emergency.save")}</Button>
        </div>
      </section>

      <section aria-label={t("settings.recoveryAria")} className="rounded-lg border border-line bg-surface p-4 shadow-card">
        <SectionHeader title={t("settings.recovery.title")} description={t("settings.recovery.desc")} />
        <div className="mt-3">
          {showNewCode && recoveryCode ? (
            <div className="rounded-md border border-line bg-success-soft p-4 text-center">
              <p className="text-sm font-bold text-success">{t("settings.recovery.saveTitle")}</p>
              <p className="tnum mt-1 font-mono text-2xl font-bold tracking-widest">{recoveryCode}</p>
              <p className="mt-2 text-xs text-muted">{t("settings.recovery.saveHint")}</p>
            </div>
          ) : (
            <div>
              <p className="mb-3 text-sm text-muted">{hasRecoveryCode ? t("settings.recovery.has") : t("settings.recovery.none")}</p>
              <Button variant="outline" onClick={generateRecoveryCode}>{hasRecoveryCode ? t("settings.recovery.new") : t("settings.recovery.generate")}</Button>
            </div>
          )}
        </div>
      </section>

      <section aria-label={t("settings.twofaAria")} className="rounded-lg border border-line bg-surface p-4 shadow-card">
        <SectionHeader title={t("settings.twofa.title")} description={t("settings.twofa.desc")} />
        <div className="mt-3">
          <TwoFactorCard />
        </div>
      </section>
    </div>
  )
}

function TwoFactorCard() {
  const t = useT()
  const [loading, setLoading] = useState(true)
  const [enabled, setEnabled] = useState(false)
  const [setup, setSetup] = useState<{ secret: string; otpauthUrl: string; qrDataUrl: string } | null>(null)
  const [code, setCode] = useState("")
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    fetch("/api/auth/2fa")
      .then((r) => r.json())
      .then((data) => {
        setEnabled(data.enabled)
        if (data.setupInProgress) setSetup({ secret: data.secret, otpauthUrl: data.otpauthUrl, qrDataUrl: "" })
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [])

  async function call2fa(body: object) {
    const res = await fetch("/api/auth/2fa", {
      method: "POST",
      body: JSON.stringify(body),
      headers: { "Content-Type": "application/json" },
    })
    return { ok: res.ok, data: await res.json().catch(() => ({})) }
  }

  async function startSetup() {
    setBusy(true)
    const { ok, data } = await call2fa({ action: "setup" })
    setBusy(false)
    if (ok) setSetup(data)
    else toast.error(data.error || t("settings.twofa.startError"))
  }

  async function confirmSetup() {
    setBusy(true)
    const { ok, data } = await call2fa({ action: "confirm", code })
    setBusy(false)
    if (ok) {
      setEnabled(true)
      setSetup(null)
      setCode("")
      toast.success(t("settings.twofa.on"))
    } else toast.error(data.error || t("settings.twofa.wrongCode"))
  }

  async function disable() {
    setBusy(true)
    const { ok, data } = await call2fa({ action: "disable", code })
    setBusy(false)
    if (ok) {
      setEnabled(false)
      setCode("")
      toast.success(t("settings.twofa.off"))
    } else toast.error(data.error || t("settings.twofa.wrongCode"))
  }

  if (loading) return <p className="text-sm text-muted">{t("common.loading")}</p>

  if (enabled) {
    return (
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <Badge className="border-0 bg-success-soft text-success">{t("settings.twofa.enabled")}</Badge>
          <span className="text-sm text-muted">{t("settings.twofa.enabledHint")}</span>
        </div>
        <div className="flex gap-2">
          <Input placeholder={t("settings.twofa.codePlaceholder")} aria-label={t("settings.twofa.codeAria")} value={code} onChange={(e) => setCode(e.target.value)} maxLength={6} inputMode="numeric" className="tnum border-line bg-surface" />
          <Button variant="outline" onClick={disable} disabled={busy || code.length !== 6}>{t("settings.twofa.disable")}</Button>
        </div>
      </div>
    )
  }

  if (setup) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-muted">{t("settings.twofa.scan")}</p>
        <div className="flex items-center gap-4">
          {setup.qrDataUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={setup.qrDataUrl} alt="QR 2FA" className="h-32 w-32 rounded-lg bg-white p-1" />
          )}
          <div className="flex-1 space-y-2">
            <FormField label={t("settings.twofa.manualKey")} htmlFor="2fa-secret">
              <div className="flex gap-2">
                <Input id="2fa-secret" value={setup.secret} readOnly className="border-line bg-surface font-mono text-xs" />
                <Button variant="outline" size="sm" onClick={() => { navigator.clipboard.writeText(setup.secret); toast.success(t("settings.twofa.copied")) }}>{t("settings.twofa.copy")}</Button>
              </div>
            </FormField>
          </div>
        </div>
        <div className="flex gap-2">
          <Input placeholder={t("settings.twofa.confirmPlaceholder")} aria-label={t("settings.twofa.confirmAria")} value={code} onChange={(e) => setCode(e.target.value)} maxLength={6} inputMode="numeric" className="tnum border-line bg-surface" />
          <Button onClick={confirmSetup} disabled={busy || code.length !== 6}>{busy ? "…" : t("settings.twofa.confirm")}</Button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted">{t("settings.twofa.activateHint")}</p>
      <Button onClick={startSetup} disabled={busy}>{t("settings.twofa.activate")}</Button>
    </div>
  )
}
