"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toast } from "sonner"

interface Props {
  user: { id: string; name: string; email: string; image: string | null }
  org: { id: string; name: string; type: string; currency: string; emergencyFundMonths: number; riskProfile: string | null }
  members: { id: string; role: string; user: { id: string; name: string; email: string; image: string | null } }[]
  hasRecoveryCode: boolean
}

export function SettingsContent({ user, org, members, hasRecoveryCode }: Props) {
  const router = useRouter()
  const [name, setName] = useState(user.name)
  const [imageUrl, setImageUrl] = useState(user.image || "")
  const [emergencyMonths, setEmergencyMonths] = useState(org.emergencyFundMonths)
  const [saving, setSaving] = useState(false)
  const [recoveryCode, setRecoveryCode] = useState("")
  const [showNewCode, setShowNewCode] = useState(false)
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
            <p className="text-xs text-muted-foreground">Para invitar miembros, comparte el ID de la organización: <code className="bg-muted px-1 rounded">{org.id}</code></p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
