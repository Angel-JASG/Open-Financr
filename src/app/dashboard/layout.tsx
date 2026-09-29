"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { signOut, useSession } from "next-auth/react"
import {
  LayoutDashboard, ArrowLeftRight, Landmark, CalendarDays, Target, Goal,
  FolderKanban, Receipt, BarChart3, ShieldCheck, Bitcoin, Building2,
  Columns3, StickyNote, FlaskConical, Sparkles, Tags, Settings,
  LineChart, Briefcase,
  LogOut, Menu, Search, ChevronLeft,
} from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { cn } from "@/lib/utils"
import { ThemeToggle } from "@/components/theme-toggle"
import { OrgSwitcher } from "@/components/org-switcher"
import { NotificationBell } from "@/components/notification-bell"
import { CommandPalette } from "@/components/command-palette"
import { LocaleSwitcher } from "@/components/locale-switcher"
import { useT } from "@/components/i18n-provider"

const groups = [
  {
    label: "nav.group.principal",
    links: [
      { href: "/dashboard", label: "nav.dashboard", icon: LayoutDashboard, exact: true },
      { href: "/dashboard/transactions", label: "nav.transactions", icon: ArrowLeftRight },
      { href: "/dashboard/accounts", label: "nav.accounts", icon: Landmark },
      { href: "/dashboard/calendar", label: "nav.calendar", icon: CalendarDays },
    ],
  },
  {
    label: "nav.group.planning",
    links: [
      { href: "/dashboard/budgets", label: "nav.budgets", icon: Target },
      { href: "/dashboard/goals", label: "nav.goals", icon: Goal },
      { href: "/dashboard/projects", label: "nav.projects", icon: FolderKanban },
      { href: "/dashboard/invoices", label: "nav.invoices", icon: Receipt },
    ],
  },
  {
    label: "nav.group.analysis",
    links: [
      { href: "/dashboard/reports", label: "nav.reports", icon: BarChart3 },
      { href: "/dashboard/taxes", label: "nav.taxes", icon: ShieldCheck },
      { href: "/dashboard/research", label: "nav.research", icon: LineChart },
      { href: "/dashboard/portfolio", label: "nav.portfolio", icon: Briefcase },
      { href: "/dashboard/crypto", label: "nav.crypto", icon: Bitcoin },
      { href: "/dashboard/bank", label: "nav.bank", icon: Building2 },
    ],
  },
  {
    label: "nav.group.space",
    links: [
      { href: "/dashboard/kanban", label: "nav.kanban", icon: Columns3 },
      { href: "/dashboard/notes", label: "nav.notes", icon: StickyNote },
      { href: "/dashboard/simulator", label: "nav.simulator", icon: FlaskConical },
      { href: "/dashboard/ai-prompt", label: "nav.ai", icon: Sparkles },
    ],
  },
] as const

const bottomLinks = [
  { href: "/dashboard/categories", label: "nav.categories", icon: Tags },
  { href: "/dashboard/risk-profile", label: "nav.riskProfile", icon: BarChart3 },
  { href: "/dashboard/settings", label: "nav.settings", icon: Settings },
] as const

function isActive(pathname: string, href: string, exact?: boolean) {
  return exact ? pathname === href : pathname === href || pathname.startsWith(href + "/")
}

function SidebarContent({ pathname, onNavigate }: { pathname: string; onNavigate?: () => void }) {
  const { data: session } = useSession()
  const t = useT()
  const initials =
    session?.user?.name?.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2) || "?"

  return (
    <div className="flex h-full flex-col">
      <Link href="/dashboard" onClick={onNavigate} className="flex items-center gap-2.5 px-4 pt-5 pb-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.svg" alt="Open Financr" className="h-8 w-auto" />
        <span className="text-[15px] font-semibold tracking-tight">Open Financr</span>
      </Link>
      <div className="px-4 pb-3">
        <OrgSwitcher />
      </div>

      <nav aria-label={t("nav.mainNav")} className="flex-1 space-y-5 overflow-y-auto px-2.5 py-2">
        {groups.map((group) => (
          <div key={group.label}>
            <p className="mb-1 px-2 text-[11px] font-semibold tracking-wider text-muted uppercase">
              {t(group.label)}
            </p>
            <ul className="space-y-0.5">
              {group.links.map((link) => {
                const active = isActive(pathname, link.href, "exact" in link ? link.exact : undefined)
                return (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "group flex items-center gap-2.5 rounded-md px-2.5 py-[7px] text-[13.5px] transition-colors duration-150",
                        active
                          ? "bg-primary-soft font-medium text-foreground"
                          : "text-muted hover:bg-hover hover:text-foreground"
                      )}
                    >
                      <link.icon
                        className={cn("h-4 w-4 shrink-0", active ? "text-primary" : "text-muted group-hover:text-foreground")}
                        aria-hidden
                      />
                      {t(link.label)}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-soft px-2.5 py-2.5">
        <ul className="space-y-0.5">
          {bottomLinks.map((link) => {
            const active = isActive(pathname, link.href)
            return (
              <li key={link.href}>
                <Link
                  href={link.href}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "group flex items-center gap-2.5 rounded-md px-2.5 py-[7px] text-[13.5px] transition-colors duration-150",
                    active
                      ? "bg-primary-soft font-medium text-foreground"
                      : "text-muted hover:bg-hover hover:text-foreground"
                  )}
                >
                  <link.icon className="h-4 w-4 shrink-0 text-muted group-hover:text-foreground" aria-hidden />
                  {t(link.label)}
                </Link>
              </li>
            )
          })}
        </ul>
        <div className="mt-2 flex items-center gap-2.5 rounded-md px-2.5 py-2">
          <Avatar className="h-8 w-8">
            <AvatarImage src={session?.user?.image || ""} alt="" />
            <AvatarFallback className="bg-muted-faint text-xs font-medium">{initials}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-medium">{session?.user?.name || "Usuario"}</p>
            <p className="truncate text-xs text-muted">{session?.user?.email}</p>
          </div>
          <button
            onClick={() => signOut({ callbackUrl: "/login" })}
            aria-label={t("nav.signOut")}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted transition-colors hover:bg-hover hover:text-foreground"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  )
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const t = useT()

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2 focus:text-sm focus:shadow-pop focus:ring-2 focus:ring-ring"
      >
        {t("nav.skipToContent")}
      </a>
      <aside className="hidden w-60 shrink-0 flex-col border-r border-soft bg-surface lg:flex">
        <SidebarContent pathname={pathname} />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="relative z-30 flex h-[52px] shrink-0 items-center gap-1.5 border-b border-soft bg-surface/80 px-3 backdrop-blur lg:px-4">
          <Sheet>
            <SheetTrigger
              aria-label={t("nav.openMenu")}
              className="inline-flex h-8 w-8 items-center justify-center rounded-md hover:bg-hover lg:hidden"
            >
              <Menu className="h-4.5 w-4.5" />
            </SheetTrigger>
            <SheetContent side="left" className="w-64 border-line bg-surface p-0">
              <SidebarContent
                pathname={pathname}
                onNavigate={() => {
                  const btn = document.querySelector("[data-sidebar-close]") as HTMLButtonElement
                  btn?.click()
                  router.refresh()
                }}
              />
            </SheetContent>
          </Sheet>
          <button
            onClick={() => router.back()}
            aria-label={t("nav.back")}
            className="hidden h-8 w-8 items-center justify-center rounded-md text-muted transition-colors hover:bg-hover hover:text-foreground sm:inline-flex"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <SearchTrigger />
          <div className="flex-1" />
          <NotificationBell />
          <LocaleSwitcher />
          <ThemeToggle />
        </header>
        <main id="content" tabIndex={-1} className="flex-1 overflow-y-auto focus:outline-none">
          <div className="mx-auto w-full max-w-6xl space-y-5 px-4 py-5 lg:px-6 lg:py-6">{children}</div>
        </main>
      </div>
      <CommandPalette />
    </div>
  )
}

function SearchTrigger() {
  const t = useT()
  return (
    <button
      onClick={() => window.dispatchEvent(new CustomEvent("open-command-palette"))}
      className="hidden h-8 items-center gap-2 rounded-md border border-line bg-background px-2.5 text-[13px] text-muted transition-colors hover:bg-hover hover:text-foreground md:inline-flex md:w-56"
    >
      <Search className="h-3.5 w-3.5" aria-hidden />
      <span className="flex-1 text-left">{t("nav.searchPlaceholder")}</span>
      <kbd className="rounded border border-line bg-surface px-1 font-mono text-[10px]">⌘K</kbd>
    </button>
  )
}
