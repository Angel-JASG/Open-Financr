"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { signOut, useSession } from "next-auth/react"
import {
  LayoutDashboard, ArrowLeftRight, Landmark, FolderKanban, BarChart3,
  Settings, LogOut, ChevronLeft, Menu, LineChart, Tag, StickyNote, Columns3, Calendar, Bitcoin, Target, TrendingUp, Shield, Goal, Building2,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { cn } from "@/lib/utils"
import { ThemeToggle } from "@/components/theme-toggle"
import { OrgSwitcher } from "@/components/org-switcher"
import { NotificationBell } from "@/components/notification-bell"

const groups = [
  {
    label: "Principal",
    links: [
      { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { href: "/dashboard/transactions", label: "Transacciones", icon: ArrowLeftRight },
      { href: "/dashboard/accounts", label: "Cuentas", icon: Landmark },
      { href: "/dashboard/calendar", label: "Calendario", icon: Calendar },
    ],
  },
  {
    label: "Planificación",
    links: [
      { href: "/dashboard/budgets", label: "Presupuestos", icon: Target },
      { href: "/dashboard/goals", label: "Metas", icon: Goal },
      { href: "/dashboard/projects", label: "Proyectos", icon: FolderKanban },
    ],
  },
  {
    label: "Análisis",
    links: [
      { href: "/dashboard/reports", label: "Reportes", icon: BarChart3 },
      { href: "/dashboard/taxes", label: "Impuestos", icon: Shield },
      { href: "/dashboard/crypto", label: "Crypto", icon: Bitcoin },
      { href: "/dashboard/bank", label: "Conexiones", icon: Building2 },
    ],
  },
]

const bottomLinks = [
  { href: "/dashboard/settings", label: "Configuración", icon: Settings },
]

function SidebarContent({ pathname, onNavigate }: { pathname: string; onNavigate?: () => void }) {
  const { data: session } = useSession()
  const initials = session?.user?.name?.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2) || "?"

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 px-4 py-5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
          <span className="text-xs font-bold text-primary-foreground">OF</span>
        </div>
        <span className="font-semibold text-lg">Open Financr</span>
      </div>

      <div className="flex-1 px-2 py-2 overflow-y-auto">
        <nav className="flex flex-col gap-4">
          {groups.map((group) => (
            <div key={group.label}>
              <p className="px-3 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                {group.label}
              </p>
              <div className="flex flex-col gap-0.5">
                {group.links.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={onNavigate}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                      pathname === link.href
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    )}
                  >
                    <link.icon className="h-4 w-4" />
                    {link.label}
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </nav>
      </div>

      <div className="border-t p-3 space-y-1">
        {bottomLinks.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
              pathname === link.href
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            <link.icon className="h-4 w-4" />
            {link.label}
          </Link>
        ))}
        <div className="flex items-center gap-3 pt-2">
          <Avatar className="h-8 w-8">
            <AvatarImage src={session?.user?.image || ""} />
            <AvatarFallback className="text-xs">{initials}</AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">{session?.user?.name || "Usuario"}</p>
            <p className="text-xs text-muted-foreground truncate">{session?.user?.email}</p>
          </div>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => signOut({ callbackUrl: "/login" })}>
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  )
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()

  return (
    <div className="flex h-screen overflow-hidden">
      <aside className="hidden lg:flex w-64 flex-col border-r bg-card">
        <SidebarContent pathname={pathname} />
      </aside>

      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="flex h-14 items-center gap-3 border-b px-4 lg:px-6">
          <Sheet>
            <SheetTrigger className="lg:hidden inline-flex items-center justify-center rounded-lg p-1.5 hover:bg-muted">
              <Menu className="h-5 w-5" />
            </SheetTrigger>
            <SheetContent side="left" className="w-64 p-0">
              <SidebarContent pathname={pathname} onNavigate={() => {
                const btn = document.querySelector("[data-sidebar-close]") as HTMLButtonElement
                btn?.click()
              }} />
            </SheetContent>
          </Sheet>
          <Button variant="ghost" size="icon" onClick={() => router.back()}>
            <ChevronLeft className="h-5 w-5" />
          </Button>
          <div className="flex-1" />
          <NotificationBell />
          <OrgSwitcher />
          <ThemeToggle />
        </header>
        <main className="flex-1 overflow-y-auto p-4 lg:p-6">{children}</main>
      </div>
    </div>
  )
}
