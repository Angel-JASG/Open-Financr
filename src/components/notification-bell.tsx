"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Bell } from "lucide-react"
import { useRouter } from "next/navigation"
import { formatDate } from "@/lib/utils"
import { useT } from "@/components/i18n-provider"

type Notif = { id: string; title: string; message: string; type: string; read: boolean; link: string | null; createdAt: string }

export function NotificationBell() {
  const router = useRouter()
  const t = useT()
  const [notifs, setNotifs] = useState<Notif[]>([])
  const [open, setOpen] = useState(false)
  const unread = notifs.filter((n) => !n.read).length

  useEffect(() => {
    fetch("/api/notifications").then((r) => r.json()).then(setNotifs)
    const interval = setInterval(() => {
      fetch("/api/notifications").then((r) => r.json()).then(setNotifs)
    }, 30000)
    return () => clearInterval(interval)
  }, [])

  async function markRead(id: string) {
    await fetch(`/api/notifications/${id}`, { method: "PUT", body: JSON.stringify({ read: true }), headers: { "Content-Type": "application/json" } })
    setNotifs((prev) => prev.map((n) => n.id === id ? { ...n, read: true } : n))
  }

  return (
    <div className="relative">
      <Button variant="ghost" size="icon" className="relative h-8 w-8" onClick={() => setOpen(!open)} aria-label={unread ? t("notif.ariaUnread", { n: unread }) : t("notif.aria")}>
        <Bell className="h-4 w-4" />
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </Button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute top-full right-0 z-50 mt-1 w-80 rounded-lg border border-line bg-elevated shadow-pop">
            <div className="flex items-center justify-between border-b border-soft p-3">
              <p className="text-sm font-semibold">{t("notif.title")}</p>
              <Badge variant="secondary" className="text-[10px]">{t("notif.unread", { n: unread })}</Badge>
            </div>
            <div className="max-h-80 overflow-y-auto">
              {notifs.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted">{t("notif.empty")}</p>
              ) : (
                notifs.slice(0, 15).map((n) => (
                  <div
                    key={n.id}
                    className={`cursor-pointer border-b border-soft p-3 transition-colors last:border-0 hover:bg-hover ${!n.read ? "bg-primary-soft/50" : ""}`}
                    onClick={() => {
                      markRead(n.id)
                      if (n.link) router.push(n.link)
                    }}
                  >
                    <p className="text-xs font-medium">{n.title}</p>
                    <p className="text-[11px] text-muted">{n.message}</p>
                    <p className="mt-1 text-[10px] text-muted">{formatDate(n.createdAt)}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
