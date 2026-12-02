"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { formatDate } from "@/lib/utils"
import { COUNTRIES } from "@/lib/countries"
import {
  Landmark, Unlink, RefreshCw, ChevronDown, ChevronUp,
  Plus, AlertTriangle, CheckCircle2, Building2,
} from "lucide-react"
import { toast } from "sonner"
import { PageHeader, SectionHeader, EmptyState } from "@/components/finance/primitives"
import { CurrencyDisplay } from "@/components/finance/currency-display"
import { FormField } from "@/components/finance/form-field"
import { NativeSelect } from "@/components/finance/native-select"
import { Skeleton } from "@/components/ui/skeleton"
import { useT } from "@/components/i18n-provider"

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

const PROVIDER_LABELS: Record<string, "bank.provider.dev" | "bank.provider.belvo" | "bank.provider.plaid"> = {
  mock: "bank.provider.dev",
  belvo: "bank.provider.belvo",
  plaid: "bank.provider.plaid",
}

export default function BankPage() {
  const t = useT()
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
    let cancelled = false
    void (async () => {
      // Defer state updates out of the effect body (react-hooks/set-state-in-effect).
      await Promise.resolve()
      if (cancelled) return
      setLoadingInstitutions(true)
      try {
        const res = await fetch(`/api/bank/institutions?provider=${provider}&country=${country}`)
        const data = await res.json()
        if (!cancelled) setInstitutions(Array.isArray(data) ? data : [])
      } catch {
        if (!cancelled) setInstitutions([])
      } finally {
        if (!cancelled) setLoadingInstitutions(false)
      }
    })()
    return () => {
      cancelled = true
    }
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
      toast.success(t("bank.connected"))
      setShowForm(false)
      setInstitutionId("")
      fetchConnections()
    } else {
      const data = await res.json()
      toast.error(data.error || t("bank.connectError"))
    }
  }

  async function disconnect(id: string) {
    if (!confirm(t("bank.disconnectConfirm"))) return
    const res = await fetch(`/api/bank/connections/${id}`, { method: "DELETE" })
    if (res.ok) {
      toast.success(t("bank.disconnected"))
      fetchConnections()
    } else toast.error(t("bank.error"))
  }

  async function syncAccounts(conn: Connection) {
    setSyncing((p) => ({ ...p, [conn.id]: true }))
    const res = await fetch(`/api/bank/connections/${conn.id}`, { method: "PUT" })
    setSyncing((p) => ({ ...p, [conn.id]: false }))
    if (res.ok) {
      const data = await res.json()
      setAccountsMap((p) => ({ ...p, [conn.id]: data.accounts || [] }))
      setExpanded((p) => ({ ...p, [conn.id]: true }))
      toast.success(t("bank.accountsSynced", { n: data.accounts?.length || 0 }))
      fetchConnections()
    } else {
      toast.error(t("bank.syncError"))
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
      toast.success(t("bank.imported", { n: data.imported }))
    } else {
      toast.error(t("bank.importError"))
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("bank.title")}
        description={t("bank.desc")}
        actions={
          <Button size="sm" onClick={() => setShowForm(!showForm)} className="gap-1.5" aria-label={showForm ? t("bank.cancelAria") : t("bank.connectAria")}>
            <Plus className="h-4 w-4" aria-hidden /> {showForm ? t("bank.cancel") : t("bank.connectBank")}
          </Button>
        }
      />

      {showForm && (
        <section aria-label={t("bank.newAria")} className="rounded-lg border border-line bg-surface shadow-card">
          <div className="px-4 pt-4 pb-2">
            <SectionHeader title={t("bank.new")} description={t("bank.newDesc")} />
          </div>
          <form onSubmit={handleConnect} className="space-y-4 px-4 pb-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <FormField label={t("bank.field.provider")} htmlFor="bank-provider">
                <NativeSelect id="bank-provider" value={provider} onChange={setProvider}>
                  <option value="mock">{t("bank.provider.mock")}</option>
                  <option value="belvo">{t("bank.provider.belvo")}</option>
                  <option value="plaid">{t("bank.provider.plaid")}</option>
                </NativeSelect>
              </FormField>
              <FormField label={t("bank.field.country")} htmlFor="bank-country">
                <NativeSelect id="bank-country" value={country} onChange={setCountry}>
                  {COUNTRIES.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
                </NativeSelect>
              </FormField>
              <FormField label={t("bank.field.institution")} htmlFor="bank-institution">
                {loadingInstitutions ? (
                  <Skeleton className="h-9 w-full bg-muted-faint" aria-label={t("bank.loadingInstitutions")} />
                ) : institutions.length === 0 ? (
                  <NativeSelect id="bank-institution" value="" onChange={setInstitutionId} aria-label={t("bank.noInstitutionsAria")}>
                    <option value="">{t("bank.noInstitutions")}</option>
                  </NativeSelect>
                ) : (
                  <NativeSelect id="bank-institution" value={institutionId} onChange={setInstitutionId}>
                    <option value="">{t("bank.select")}</option>
                    {institutions.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
                  </NativeSelect>
                )}
              </FormField>
            </div>
            {provider !== "mock" && (
              <p role="note" className="rounded-lg border border-line bg-warning-soft px-3 py-2 text-[13px] text-warning">
                <AlertTriangle className="mr-1 inline h-3.5 w-3.5" aria-hidden />
                {t("bank.envNote", { provider: provider === "belvo" ? "Belvo" : "Plaid" })}
              </p>
            )}
            <Button type="submit" size="sm" disabled={connecting || !institutionId}>{connecting ? t("bank.connecting") : t("bank.connect")}</Button>
          </form>
        </section>
      )}

      {loading ? (
        <div className="space-y-3" aria-label={t("bank.loading")} aria-busy="true">
          <div className="flex items-center gap-3 rounded-lg border border-line bg-surface p-4 shadow-card">
            <div className="h-9 w-9 animate-pulse rounded-md bg-muted-faint" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-40 animate-pulse rounded-md bg-muted-faint" />
              <div className="h-3 w-56 animate-pulse rounded-md bg-muted-faint" />
            </div>
            <div className="h-8 w-24 animate-pulse rounded-md bg-muted-faint" />
          </div>
          <div className="flex items-center gap-3 rounded-lg border border-line bg-surface p-4 shadow-card">
            <div className="h-9 w-9 animate-pulse rounded-md bg-muted-faint" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-40 animate-pulse rounded-md bg-muted-faint" />
              <div className="h-3 w-56 animate-pulse rounded-md bg-muted-faint" />
            </div>
            <div className="h-8 w-24 animate-pulse rounded-md bg-muted-faint" />
          </div>
        </div>
      ) : connections.length === 0 ? (
        <div className="rounded-lg border border-line bg-surface shadow-card">
          <EmptyState
            icon={Building2}
            title={t("bank.empty.title")}
            hint={t("bank.empty.hint")}
            action={<Button size="sm" onClick={() => setShowForm(true)}>{t("bank.connectBank")}</Button>}
          />
        </div>
      ) : (
        <ul className="space-y-3" aria-label={t("bank.connectionsAria")}>
          {connections.map((conn) => (
            <li key={conn.id} className="rounded-lg border border-line bg-surface shadow-card">
              <div className="flex flex-wrap items-center justify-between gap-3 p-4">
                <span className="flex min-w-0 items-center gap-3">
                  <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-muted-faint text-muted">
                    <Landmark className="h-4 w-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">{conn.institutionName}</span>
                    <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted">
                      <span className="rounded-full bg-muted-faint px-2 py-0.5 text-[11px] font-medium">{PROVIDER_LABELS[conn.provider] ? t(PROVIDER_LABELS[conn.provider]) : conn.provider}</span>
                      {conn.status === "active" ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2 py-0.5 text-[11px] font-medium text-success"><CheckCircle2 className="h-3 w-3" aria-hidden /> {t("bank.status.active")}</span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-danger-soft px-2 py-0.5 text-[11px] font-medium text-danger"><AlertTriangle className="h-3 w-3" aria-hidden /> {t("bank.status.error")}</span>
                      )}
                      {conn.lastSyncAt && <span className="tnum">· {t("bank.lastSync", { date: formatDate(conn.lastSyncAt) })}</span>}
                    </span>
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-1.5">
                  <Button variant="ghost" size="sm" className="h-8 gap-1.5" onClick={() => syncAccounts(conn)} disabled={syncing[conn.id]} aria-label={t("bank.syncAria", { name: conn.institutionName })}>
                    <RefreshCw className={`h-3.5 w-3.5 ${syncing[conn.id] ? "animate-spin" : ""}`} aria-hidden /> {t("bank.sync")}
                  </Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8 hover:text-danger" onClick={() => disconnect(conn.id)} aria-label={t("bank.disconnectAria", { name: conn.institutionName })}>
                    <Unlink className="h-4 w-4" aria-hidden />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setExpanded((p) => ({ ...p, [conn.id]: !p[conn.id] }))} aria-label={expanded[conn.id] ? t("bank.hideAccountsAria", { name: conn.institutionName }) : t("bank.showAccountsAria", { name: conn.institutionName })} aria-expanded={!!expanded[conn.id]}>
                    {expanded[conn.id] ? <ChevronUp className="h-4 w-4" aria-hidden /> : <ChevronDown className="h-4 w-4" aria-hidden />}
                  </Button>
                </span>
              </div>

              {expanded[conn.id] && accountsMap[conn.id] && (
                <div className="border-t border-soft px-4 py-3">
                  <p className="mb-2 text-[13px] text-muted">{t("bank.accounts")}</p>
                  <ul className="space-y-2">
                    {accountsMap[conn.id].map((acc) => (
                      <li key={acc.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-muted-faint px-3 py-2">
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-medium">{acc.name}</span>
                          <span className="block text-[11px] text-muted">{acc.accountNumber || acc.type}</span>
                        </span>
                        <span className="flex shrink-0 items-center gap-3">
                          <CurrencyDisplay value={acc.balance} currency={acc.currency} tone={acc.balance >= 0 ? "income" : "expense"} className="text-sm font-semibold" />
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 border-line bg-surface text-xs"
                            onClick={() => syncTransactions(conn.id, acc.id)}
                            disabled={syncing[`${conn.id}-${acc.id}`]}
                            aria-label={t("bank.importAria", { name: acc.name })}
                          >
                            <RefreshCw className={`h-3 w-3 mr-1 ${syncing[`${conn.id}-${acc.id}`] ? "animate-spin" : ""}`} aria-hidden />
                            {t("bank.import")}
                          </Button>
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
