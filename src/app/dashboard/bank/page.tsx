"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { formatCurrency, formatDate } from "@/lib/utils"
import { getCountryConfig, COUNTRIES } from "@/lib/countries"
import {
  Landmark, Link2, Unlink, RefreshCw, ChevronDown, ChevronUp,
  Plus, AlertTriangle, CheckCircle2, Building2,
} from "lucide-react"
import { toast } from "sonner"

interface Connection {
  id: string
  provider: string
  institutionName: string
  institutionId: string
  status: string
  lastSyncAt: string | null
  accountIds: string[]
}

interface BankAccount {
  id: string
  name: string
  type: string
  balance: number
  currency: string
  accountNumber?: string
}

const PROVIDER_LABELS: Record<string, string> = {
  mock: "Modo desarrollo",
  belvo: "Belvo",
  plaid: "Plaid",
}

export default function BankPage() {
  const router = useRouter()
  const [connections, setConnections] = useState<Connection[]>([])
  const [loading, setLoading] = useState(true)
  const [connecting, setConnecting] = useState(false)
  const [expanded, setExpanded] = useState<Record<string, boolean>>({})
  const [accountsMap, setAccountsMap] = useState<Record<string, BankAccount[]>>({})
  const [syncing, setSyncing] = useState<Record<string, boolean>>({})

  // Connect form state
  const [showForm, setShowForm] = useState(false)
  const [provider, setProvider] = useState("mock")
  const [country, setCountry] = useState("MX")
  const [institutions, setInstitutions] = useState<{ id: string; name: string }[]>([])
  const [institutionId, setInstitutionId] = useState("")
  const [loadingInstitutions, setLoadingInstitutions] = useState(false)

  useEffect(() => {
    fetchConnections()
  }, [])

  useEffect(() => {
    if (!showForm) return
    setLoadingInstitutions(true)
    fetch(`/api/bank/institutions?provider=${provider}&country=${country}`)
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data)) setInstitutions(data)
        else setInstitutions([])
      })
      .catch(() => setInstitutions([]))
      .finally(() => setLoadingInstitutions(false))
  }, [provider, country, showForm])

  async function fetchConnections() {
    setLoading(true)
    const res = await fetch("/api/bank/connections")
    if (res.ok) setConnections(await res.json())
    setLoading(false)
  }

  async function handleConnect(e: React.FormEvent) {
    e.preventDefault()
    if (!institutionId) return
    setConnecting(true)
    const res = await fetch("/api/bank/connections", {
      method: "POST",
      body: JSON.stringify({ provider, institutionId, institutionName: institutions.find((i) => i.id === institutionId)?.name || institutionId }),
      headers: { "Content-Type": "application/json" },
    })
    setConnecting(false)
    if (res.ok) {
      toast.success("Banco conectado")
      setShowForm(false)
      setInstitutionId("")
      fetchConnections()
    } else {
      const data = await res.json()
      toast.error(data.error || "Error al conectar")
    }
  }

  async function disconnect(id: string) {
    if (!confirm("¿Desconectar este banco? Las transacciones importadas no se eliminarán.")) return
    const res = await fetch(`/api/bank/connections/${id}`, { method: "DELETE" })
    if (res.ok) {
      toast.success("Desconectado")
      fetchConnections()
    } else toast.error("Error")
  }

  async function syncAccounts(conn: Connection) {
    setSyncing((p) => ({ ...p, [conn.id]: true }))
    const res = await fetch(`/api/bank/connections/${conn.id}`, { method: "PUT" })
    setSyncing((p) => ({ ...p, [conn.id]: false }))
    if (res.ok) {
      const data = await res.json()
      setAccountsMap((p) => ({ ...p, [conn.id]: data.accounts || [] }))
      setExpanded((p) => ({ ...p, [conn.id]: true }))
      toast.success(`${data.accounts?.length || 0} cuentas sincronizadas`)
      fetchConnections()
    } else {
      toast.error("Error al sincronizar")
    }
  }

  async function syncTransactions(connId: string, accountId: string) {
    setSyncing((p) => ({ ...p, [`${connId}-${accountId}`]: true }))
    const res = await fetch("/api/bank/sync", {
      method: "POST",
      body: JSON.stringify({ connectionId: connId, accountId }),
      headers: { "Content-Type": "application/json" },
    })
    setSyncing((p) => ({ ...p, [`${connId}-${accountId}`]: false }))
    if (res.ok) {
      const data = await res.json()
      toast.success(`${data.imported} transacciones importadas`)
    } else {
      toast.error("Error al importar")
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Conexiones bancarias</h1>
          <p className="text-muted-foreground">Conecta tus cuentas bancarias reales de manera segura</p>
        </div>
        <Button onClick={() => setShowForm(!showForm)} className="gap-1">
          <Plus className="h-4 w-4" /> {showForm ? "Cancelar" : "Conectar banco"}
        </Button>
      </div>

      {showForm && (
        <Card>
          <CardHeader><CardTitle className="text-sm">Nueva conexión</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={handleConnect} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <label className="text-xs font-medium">Proveedor</label>
                  <select className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={provider} onChange={(e) => setProvider(e.target.value)}>
                    <option value="mock">Modo desarrollo (simulado)</option>
                    <option value="belvo">Belvo (LATAM)</option>
                    <option value="plaid">Plaid (US/EU)</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-medium">País</label>
                  <select className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={country} onChange={(e) => setCountry(e.target.value)}>
                    {COUNTRIES.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-medium">Institución</label>
                  {loadingInstitutions ? (
                    <Skeleton className="h-9 w-full" />
                  ) : (
                    <select className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={institutionId} onChange={(e) => setInstitutionId(e.target.value)} required>
                      <option value="">Selecciona...</option>
                      {institutions.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
                    </select>
                  )}
                </div>
              </div>
              {provider !== "mock" && (
                <div className="rounded-md bg-amber-50 dark:bg-amber-950/30 border border-amber-200 px-3 py-2 text-xs text-amber-700 dark:text-amber-300">
                  <AlertTriangle className="h-3 w-3 inline mr-1" />
                  Para usar {provider === "belvo" ? "Belvo" : "Plaid"}, configura las variables de entorno correspondientes en tu servidor.
                </div>
              )}
              <Button type="submit" disabled={connecting || !institutionId}>{connecting ? "Conectando..." : "Conectar"}</Button>
            </form>
          </CardContent>
        </Card>
      )}

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-32" /><Skeleton className="h-32" />
        </div>
      ) : connections.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center space-y-3">
            <Building2 className="h-12 w-12 mx-auto text-muted-foreground" />
            <p className="text-muted-foreground">Sin conexiones bancarias.</p>
            <p className="text-sm text-muted-foreground">Conecta tu primer banco para sincronizar transacciones automáticamente.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {connections.map((conn) => (
            <Card key={conn.id}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Landmark className="h-5 w-5 text-muted-foreground" />
                    <div>
                      <p className="font-medium">{conn.institutionName}</p>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Badge variant="outline" className="text-[10px]">{PROVIDER_LABELS[conn.provider] || conn.provider}</Badge>
                        {conn.status === "active" ? (
                          <span className="flex items-center gap-1 text-emerald-600"><CheckCircle2 className="h-3 w-3" /> Activo</span>
                        ) : (
                          <span className="flex items-center gap-1 text-red-600"><AlertTriangle className="h-3 w-3" /> Error</span>
                        )}
                        {conn.lastSyncAt && <span>· Sinc. {formatDate(conn.lastSyncAt)}</span>}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="ghost" size="sm" className="h-8 gap-1" onClick={() => syncAccounts(conn)} disabled={syncing[conn.id]}>
                      <RefreshCw className={`h-3 w-3 ${syncing[conn.id] ? "animate-spin" : ""}`} /> Sincronizar
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-red-600" onClick={() => disconnect(conn.id)}>
                      <Unlink className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setExpanded((p) => ({ ...p, [conn.id]: !p[conn.id] }))}>
                      {expanded[conn.id] ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    </Button>
                  </div>
                </div>

                {expanded[conn.id] && accountsMap[conn.id] && (
                  <div className="mt-4 space-y-2 border-t pt-3">
                    <p className="text-xs font-medium text-muted-foreground">Cuentas</p>
                    {accountsMap[conn.id].map((acc) => (
                      <div key={acc.id} className="flex items-center justify-between rounded-md bg-muted px-3 py-2">
                        <div>
                          <p className="text-sm font-medium">{acc.name}</p>
                          <p className="text-[10px] text-muted-foreground">{acc.accountNumber || acc.type}</p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className={`text-sm font-semibold ${acc.balance >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                            {formatCurrency(acc.balance, acc.currency)}
                          </span>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 text-xs"
                            onClick={() => syncTransactions(conn.id, acc.id)}
                            disabled={syncing[`${conn.id}-${acc.id}`]}
                          >
                            <RefreshCw className={`h-3 w-3 mr-1 ${syncing[`${conn.id}-${acc.id}`] ? "animate-spin" : ""}`} />
                            Importar
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
