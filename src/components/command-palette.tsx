"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { useTheme } from "next-themes"
import { signOut } from "next-auth/react"
import {
  LayoutDashboard, ArrowLeftRight, Landmark, CalendarDays, Target, Goal,
  FolderKanban, Receipt, BarChart3, ShieldCheck, Bitcoin, Building2,
  Columns3, StickyNote, FlaskConical, Sparkles, Tags, Settings,
  LineChart, Briefcase,
  Plus, ArrowRightLeft, SunMoon, LogOut, Search, Check,
} from "lucide-react"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { cn } from "@/lib/utils"
import { useT } from "@/components/i18n-provider"
import type { MessageKey } from "@/lib/i18n"

type Item =
  | { kind: "page"; label: string; hint: string; href: string; icon: typeof Plus }
  | { kind: "org"; label: string; sub: string; id: string; active: boolean }
  | { kind: "action"; label: string; hint: string; icon: typeof Plus; run: () => void }

type PageDef = { labelKey: MessageKey; hintKey: MessageKey; href: string; icon: typeof Plus }

const pages: PageDef[] = [
  { labelKey: "nav.dashboard", hintKey: "cp.hint.dashboard", href: "/dashboard", icon: LayoutDashboard },
  { labelKey: "nav.transactions", hintKey: "cp.hint.transactions", href: "/dashboard/transactions", icon: ArrowLeftRight },
  { labelKey: "nav.accounts", hintKey: "cp.hint.accounts", href: "/dashboard/accounts", icon: Landmark },
  { labelKey: "nav.calendar", hintKey: "cp.hint.calendar", href: "/dashboard/calendar", icon: CalendarDays },
  { labelKey: "nav.budgets", hintKey: "cp.hint.budgets", href: "/dashboard/budgets", icon: Target },
  { labelKey: "nav.goals", hintKey: "cp.hint.goals", href: "/dashboard/goals", icon: Goal },
  { labelKey: "nav.projects", hintKey: "cp.hint.projects", href: "/dashboard/projects", icon: FolderKanban },
  { labelKey: "nav.invoices", hintKey: "cp.hint.invoices", href: "/dashboard/invoices", icon: Receipt },
  { labelKey: "nav.reports", hintKey: "cp.hint.reports", href: "/dashboard/reports", icon: BarChart3 },
  { labelKey: "nav.taxes", hintKey: "cp.hint.taxes", href: "/dashboard/taxes", icon: ShieldCheck },
  { labelKey: "nav.research", hintKey: "cp.hint.research", href: "/dashboard/research", icon: LineChart },
  { labelKey: "nav.portfolio", hintKey: "cp.hint.portfolio", href: "/dashboard/portfolio", icon: Briefcase },
  { labelKey: "nav.crypto", hintKey: "cp.hint.crypto", href: "/dashboard/crypto", icon: Bitcoin },
  { labelKey: "nav.bank", hintKey: "cp.hint.bank", href: "/dashboard/bank", icon: Building2 },
  { labelKey: "nav.kanban", hintKey: "cp.hint.kanban", href: "/dashboard/kanban", icon: Columns3 },
  { labelKey: "nav.notes", hintKey: "cp.hint.notes", href: "/dashboard/notes", icon: StickyNote },
  { labelKey: "nav.simulator", hintKey: "cp.hint.simulator", href: "/dashboard/simulator", icon: FlaskConical },
  { labelKey: "nav.ai", hintKey: "cp.hint.ai", href: "/dashboard/ai-prompt", icon: Sparkles },
  { labelKey: "nav.categories", hintKey: "cp.hint.categories", href: "/dashboard/categories", icon: Tags },
  { labelKey: "nav.settings", hintKey: "cp.hint.settings", href: "/dashboard/settings", icon: Settings },
]

export function CommandPalette() {
  const router = useRouter()
  const t = useT()
  const { theme, setTheme } = useTheme()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [cursor, setCursor] = useState(0)
  const [orgs, setOrgs] = useState<{ id: string; name: string; type: string }[]>([])
  const [activeId, setActiveId] = useState<string | null>(null)

  const requestOpen = useCallback(() => {
    setQuery("")
    setCursor(0)
    setOpen(true)
  }, [])

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        requestOpen()
      }
    }
    function onOpen() {
      requestOpen()
    }
    window.addEventListener("keydown", onKey)
    window.addEventListener("open-command-palette", onOpen)
    return () => {
      window.removeEventListener("keydown", onKey)
      window.removeEventListener("open-command-palette", onOpen)
    }
  }, [requestOpen])

  useEffect(() => {
    if (!open) return
    fetch("/api/organizations")
      .then((r) => r.json())
      .then((d) => {
        setOrgs((d.memberships || []).map((m: { organization: { id: string; name: string; type: string } }) => m.organization))
        setActiveId(d.active?.id ?? null)
      })
      .catch(() => {})
  }, [open ])

  const switchOrg = useCallback(async (orgId: string) => {
    const res = await fetch("/api/organizations/switch", {
      method: "POST",
      body: JSON.stringify({ orgId }),
      headers: { "Content-Type": "application/json" },
    })
    if (res.ok) window.location.reload()
  }, [])

  const items: Item[] = useMemo(() => {
    const creates: Item[] = [
      { kind: "page", label: t("cp.new.transaction"), hint: t("cp.new.transactionHint"), href: "/dashboard/transactions", icon: Plus },
      { kind: "page", label: t("cp.new.account"), hint: t("cp.new.accountHint"), href: "/dashboard/accounts", icon: Plus },
      { kind: "page", label: t("cp.new.budget"), hint: t("cp.new.budgetHint"), href: "/dashboard/budgets", icon: Plus },
      { kind: "page", label: t("cp.new.goal"), hint: t("cp.new.goalHint"), href: "/dashboard/goals", icon: Plus },
    ]
    const pageItems: Item[] = pages.map((p) => ({ kind: "page", label: t(p.labelKey), hint: t(p.hintKey), href: p.href, icon: p.icon }))
    const orgItems: Item[] = orgs.map((o) => ({
      kind: "org",
      label: o.name,
      sub: o.type === "business" ? t("dashboard.business") : t("dashboard.personal"),
      id: o.id,
      active: o.id === activeId,
    }))
    const actions: Item[] = [
      {
        kind: "action", label: theme === "dark" ? t("cp.themeLight") : t("cp.themeDark"),
        hint: t("cp.themeHint"), icon: SunMoon,
        run: () => setTheme(theme === "dark" ? "light" : "dark"),
      },
      {
        kind: "action", label: t("cp.logout"), hint: t("cp.logoutHint"), icon: LogOut,
        run: () => signOut({ callbackUrl: "/login" }),
      },
    ]
    return [...creates, ...pageItems, ...orgItems, ...actions]
  }, [orgs, activeId, theme, setTheme, t])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return items.slice(0, 12)
    return items.filter((i) => i.label.toLowerCase().includes(q)).slice(0, 12)
  }, [items, query])

  function run(item: Item) {
    setOpen(false)
    if (item.kind === "page") router.push(item.href)
    else if (item.kind === "org") switchOrg(item.id)
    else item.run()
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="top-[18%] max-w-lg translate-y-0 gap-0 overflow-hidden border-line bg-elevated p-0 shadow-pop sm:top-[18%]">
        <DialogTitle className="sr-only">{t("cp.title")}</DialogTitle>
        <div className="flex items-center gap-2 border-b border-soft px-3.5">
          <Search className="h-4 w-4 shrink-0 text-muted" aria-hidden />
          <input
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setCursor(0)
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault()
                setCursor((c) => Math.min(c + 1, filtered.length - 1))
              } else if (e.key === "ArrowUp") {
                e.preventDefault()
                setCursor((c) => Math.max(c - 1, 0))
              } else if (e.key === "Enter" && filtered[cursor]) {
                run(filtered[cursor])
              }
            }}
            placeholder={t("cp.placeholder")}
            aria-label={t("cp.aria")}
            className="h-11 w-full bg-transparent text-sm outline-none placeholder:text-muted"
          />
          <kbd className="rounded border border-line bg-surface px-1.5 font-mono text-[10px] text-muted">esc</kbd>
        </div>
        <ul role="listbox" aria-label={t("cp.results")} className="max-h-72 overflow-y-auto p-1.5">
          {filtered.length === 0 && (
            <li role="presentation" className="px-3 py-6 text-center text-sm text-muted">{t("cp.empty", { query })}</li>
          )}
          {filtered.map((item, i) => (
            <li key={`${item.kind}-${item.label}`} role="option" aria-selected={i === cursor}>
              <button
                onMouseEnter={() => setCursor(i)}
                onClick={() => run(item)}
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-sm transition-colors",
                  i === cursor ? "bg-hover" : ""
                )}
              >
                {item.kind === "org" ? (
                  <ArrowRightLeft className="h-4 w-4 shrink-0 text-muted" aria-hidden />
                ) : (
                  <item.icon className="h-4 w-4 shrink-0 text-muted" aria-hidden />
                )}
                <span className="flex-1 truncate font-medium">{item.label}</span>
                <span className="truncate text-xs text-muted">
                  {item.kind === "org" ? item.sub : item.hint}
                </span>
                {item.kind === "org" && item.active && <Check className="h-3.5 w-3.5 text-primary" aria-hidden />}
              </button>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  )
}
