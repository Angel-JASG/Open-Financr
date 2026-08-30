"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { toast } from "sonner"

interface Props {
  user: { id: string; name: string; email: string; image: string | null }
  org: { id: string; name: string; type: string; currency: string; emergencyFundMonths: number; riskProfile: string | null }
  members: { id: string; role: string; user: { id: string; name: string; email: string; image: string | null } }[]
  hasRecoveryCode: boolean
  invitations: { id: string; email: string; role: string; token: string; expiresAt: string }[]
}

export function SettingsContent({ user, org, members, hasRecoveryCode, invitations }: Props) {
  const router = useRouter()
  const [name, setName] = useState(user.name)
  const [imageUrl, setImageUrl] = useState(user.image || "")
  const [emergencyMonths, setEmergencyMonths] = useState(org.emergencyFundMonths)
  const [saving, setSaving] = useState(false)
  const [recoveryCode, setRecoveryCode] = useState("")
  const [showNewCode, setShowNewCode] = useState(false)
  const [inviteEmail, setInviteEmail] = useState("")
  const [inviteRole, setInviteRole] = useState("member")
  const [inviting, setInviting] = useState(false)
  const [pendingInvites, setPendingInvites] = useState(invitations)
  const initials = user.name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2)

  async function saveProfile() { setSaving(true); await fetch("/api/user/profile", { method: "PUT", body: JSON.stringify({ name, image: imageUrl || null }), headers: { "Content-Type": "application/json" } }); setSaving(false); toast.success("Perfil actualizado"); router.refresh() }
  async function saveOrgSettings() { setSaving(true); await fetch("/api/org/settings", { method: "PUT", body: JSON.stringify({ emergencyFundMonths: emergencyMonths }), headers: { "Content-Type": "application/json" } }); setSaving(false); toast.success("Configuración guardada"); router.refresh() }

  async function generateRecoveryCode() {
    const res = await fetch("/api/auth/recovery-code", { method: "POST" })
    const data = await res.json()
    if (data.code) { setRecoveryCode(data.code); setShowNewCode(true); toast.success("Código generado. ¡Guárdalo!") }
  }

  async function changeMemberRole(memberId: string, role: string) {
    await fetch(`/api/organizations/${org.id}/members`, { method: "PUT", body: JSON.stringify({ memberId, role }), headers: { "Content-Type": "application/json" } })
    toast.success("Rol actualizado"); router.refresh()
  }

  async function removeMember(memberId: string) {
    await fetch(`/api/organizations/${org.id}/members?id=${memberId}`, { method: "DELETE" })
    toast.success("Miembro removido"); router.refresh()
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
      toast.success("Invitación creada")
      setInviteEmail("")
      const updated = await fetch(`/api/organizations/${org.id}/invite`).then((r) => r.json())
      setPendingInvites(updated)
    } else {
      toast.error("Error al crear invitación")
    }
  }

  async function cancelInvite(id: string) {
    const res = await fetch(`/api/invitations/${id}`, { method: "DELETE" })
    if (res.ok) {
      toast.success("Invitación cancelada")
      setPendingInvites((p) => p.filter((i) => i.id !== id))
    } else toast.error("Error")
  }

  function copyLink(token: string) {
    const url = `${window.location.origin}/invite/${token}`
    navigator.clipboard.writeText(url)
    toast.success("Link copiado")
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Configuración</h1>
        <p className="text-muted-foreground">Administra tu cuenta, miembros y organización</p>
      </div>

      <div className="grid gap-6 max-w-2xl">
        <Card><CardHeader><CardTitle>Foto de perfil</CardTitle></CardHeader><CardContent className="flex items-center gap-4"><Avatar className="h-20 w-20"><AvatarImage src={user.image || ""} /><AvatarFallback className="text-xl">{initials}</AvatarFallback></Avatar><div className="flex-1 space-y-2"><Label>URL de imagen</Label><Input value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} placeholder="https://example.com/photo.jpg" /></div></CardContent></Card>

        <Card>
          <CardHeader><CardTitle>Perfil</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2"><Label>Nombre</Label><Input value={name} onChange={(e) => setName(e.target.value)} /></div>
            <div className="space-y-2"><Label>Email</Label><Input value={user.email} disabled className="opacity-60" /></div>
            <div className="space-y-2"><Label>Rol en esta organización</Label><Input value={members.find((m) => m.user.id === user.id)?.role || "owner"} disabled className="opacity-60 w-32" /></div>
            <Button onClick={saveProfile} disabled={saving}>{saving ? "Guardando..." : "Guardar cambios"}</Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Código de recuperación</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            {showNewCode && recoveryCode ? (
              <div className="rounded-lg border-2 border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30 p-4 text-center">
                <p className="text-sm font-bold text-emerald-700 dark:text-emerald-300 mb-1">¡Guarda este código!</p>
                <p className="text-2xl font-mono font-bold tracking-widest">{recoveryCode}</p>
                <p className="text-xs text-muted-foreground mt-2">Si olvidas tu contraseña, necesitarás este código para recuperar tu cuenta. No lo compartas.</p>
              </div>
            ) : (
              <div>
                <p className="text-sm text-muted-foreground mb-3">{hasRecoveryCode ? "Ya tienes un código de recuperación configurado." : "No tienes código de recuperación. Genera uno para poder recuperar tu cuenta si olvidas la contraseña."}</p>
                <Button variant="outline" onClick={generateRecoveryCode}>{hasRecoveryCode ? "Generar nuevo código" : "Generar código"}</Button>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Autenticación de dos factores (2FA)</CardTitle></CardHeader>
          <CardContent>
            <TwoFactorCard />
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Fondo de emergencia</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2"><Label>Meses de gastos a cubrir</Label>
              <select value={emergencyMonths} onChange={(e) => setEmergencyMonths(Number(e.target.value))} className="flex h-9 w-full rounded-lg border border-input bg-background px-3 py-1 text-sm">
                {[1, 2, 3, 4, 5, 6, 9, 12].map((n) => <option key={n} value={n}>{n} {n === 1 ? "mes" : "meses"}</option>)}
              </select></div>
            <Button onClick={saveOrgSettings} variant="outline" disabled={saving}>Guardar meta</Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Organización</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            <div className="flex justify-between"><span className="text-sm text-muted-foreground">Nombre</span><span className="text-sm font-medium">{org.name}</span></div>
            <div className="flex justify-between"><span className="text-sm text-muted-foreground">Tipo</span><Badge variant="outline" className="capitalize">{org.type === "business" ? "Empresa" : "Personal"}</Badge></div>
            <div className="flex justify-between"><span className="text-sm text-muted-foreground">Moneda</span><span className="text-sm font-medium">{org.currency}</span></div>
            <div className="flex justify-between"><span className="text-sm text-muted-foreground">Perfil de riesgo</span><Badge variant="outline">{org.riskProfile === "conservative" ? "Conservador" : org.riskProfile === "moderate" ? "Moderado" : org.riskProfile === "aggressive" ? "Arriesgado" : "No definido"}</Badge></div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Miembros ({members.length})</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {members.map((m) => (
              <div key={m.id} className="flex items-center justify-between border-b pb-3 last:border-0">
                <div className="flex items-center gap-3">
                  <Avatar className="h-8 w-8"><AvatarFallback className="text-xs">{(m.user.name || "?")[0].toUpperCase()}</AvatarFallback></Avatar>
                  <div>
                    <p className="text-sm font-medium">{m.user.name || "Sin nombre"}</p>
                    <p className="text-xs text-muted-foreground">{m.user.email}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {m.role === "owner" ? (
                    <Badge className="text-[10px]">Owner</Badge>
                  ) : (
                    <select
                      value={m.role}
                      onChange={(e) => changeMemberRole(m.id, e.target.value)}
                      className="h-7 rounded border border-input bg-background px-2 text-xs"
                    >
                      <option value="admin">Admin</option>
                      <option value="member">Member</option>
                    </select>
                  )}
                  {m.role !== "owner" && (
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => removeMember(m.id)}>
                      <span className="text-red-500 text-xs">✕</span>
                    </Button>
                  )}
                </div>
              </div>
            ))}

            <form onSubmit={sendInvite} className="flex gap-2 pt-2">
              <Input placeholder="email@ejemplo.com" value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} type="email" className="flex-1" />
              <select value={inviteRole} onChange={(e) => setInviteRole(e.target.value)} className="h-9 rounded border border-input bg-background px-2 text-sm">
                <option value="member">Miembro</option>
                <option value="admin">Admin</option>
              </select>
              <Button type="submit" disabled={inviting}>{inviting ? "..." : "Invitar"}</Button>
            </form>

            {pendingInvites.length > 0 && (
              <div className="pt-2 space-y-2">
                <p className="text-xs font-medium text-muted-foreground">Invitaciones pendientes</p>
                {pendingInvites.map((inv) => (
                  <div key={inv.id} className="flex items-center justify-between rounded-md bg-muted px-3 py-2">
                    <div className="min-w-0">
                      <p className="text-xs font-medium truncate">{inv.email}</p>
                      <p className="text-[10px] text-muted-foreground">Expira: {new Date(inv.expiresAt).toLocaleDateString()}</p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button variant="ghost" size="sm" className="h-7 text-[10px]" onClick={() => copyLink(inv.token)}>Copiar link</Button>
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => cancelInvite(inv.id)}><span className="text-red-500 text-xs">✕</span></Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function TwoFactorCard() {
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
    else toast.error(data.error || "Error al iniciar 2FA")
  }

  async function confirmSetup() {
    setBusy(true)
    const { ok, data } = await call2fa({ action: "confirm", code })
    setBusy(false)
    if (ok) {
      setEnabled(true)
      setSetup(null)
      setCode("")
      toast.success("2FA activado")
    } else toast.error(data.error || "Código incorrecto")
  }

  async function disable() {
    setBusy(true)
    const { ok, data } = await call2fa({ action: "disable", code })
    setBusy(false)
    if (ok) {
      setEnabled(false)
      setCode("")
      toast.success("2FA desactivado")
    } else toast.error(data.error || "Código incorrecto")
  }

  if (loading) return <p className="text-sm text-muted-foreground">Cargando...</p>

  if (enabled) {
    return (
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <Badge className="bg-emerald-500">Activado</Badge>
          <span className="text-sm text-muted-foreground">Usa tu autenticador (Vaultwarden, Google Authenticator, etc.) al iniciar sesión.</span>
        </div>
        <div className="flex gap-2">
          <Input placeholder="Código 6 dígitos" value={code} onChange={(e) => setCode(e.target.value)} maxLength={6} inputMode="numeric" />
          <Button variant="outline" onClick={disable} disabled={busy || code.length !== 6}>Desactivar</Button>
        </div>
      </div>
    )
  }

  if (setup) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-muted-foreground">
          Escanea el código QR con tu autenticador (Vaultwarden, Google Authenticator) o ingresa la clave manualmente.
        </p>
        <div className="flex items-center gap-4">
          {setup.qrDataUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={setup.qrDataUrl} alt="QR 2FA" className="h-32 w-32 rounded-lg bg-white p-1" />
          )}
          <div className="flex-1 space-y-2">
            <Label>Clave manual</Label>
            <div className="flex gap-2">
              <Input value={setup.secret} readOnly className="font-mono text-xs" />
              <Button variant="outline" size="sm" onClick={() => { navigator.clipboard.writeText(setup.secret); toast.success("Clave copiada") }}>Copiar</Button>
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <Input placeholder="Código 6 dígitos para confirmar" value={code} onChange={(e) => setCode(e.target.value)} maxLength={6} inputMode="numeric" />
          <Button onClick={confirmSetup} disabled={busy || code.length !== 6}>{busy ? "..." : "Confirmar y activar"}</Button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        Protege tu cuenta con un código de un solo uso de tu autenticador. Compatible con Vaultwarden.
      </p>
      <Button onClick={startSetup} disabled={busy}>Activar 2FA</Button>
    </div>
  )
}
