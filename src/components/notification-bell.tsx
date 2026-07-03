"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Bell } from "lucide-react"
import { useRouter } from "next/navigation"
import { formatDate } from "@/lib/utils"

type Notif = { id: string; title: string; message: string; type: string; read: boolean; link: string | null; createdAt: string }

export function NotificationBell() {
  const router = useRouter()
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
      <Button variant="ghost" size="icon" className="h-8 w-8 relative" onClick={() => setOpen(!open)}>
        <Bell className="h-4 w-4" />
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </Button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-full mt-1 z-50 w-80 rounded-lg border bg-popover shadow-lg">
            <div className="p-3 border-b flex items-center justify-between">
              <p className="text-sm font-semibold">Notificaciones</p>
              <Badge variant="secondary" className="text-[10px]">{unread} sin leer</Badge>
            </div>
            <div className="max-h-80 overflow-y-auto">
              {notifs.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">Sin notificaciones</p>
              ) : (
                notifs.slice(0, 15).map((n) => (
                  <div
                    key={n.id}
                    className={`p-3 border-b last:border-0 cursor-pointer hover:bg-muted/50 transition-colors ${!n.read ? "bg-primary/5" : ""}`}
                    onClick={() => {
                      markRead(n.id)
                      if (n.link) router.push(n.link)
                    }}
                  >
                    <p className="text-xs font-medium">{n.title}</p>
                    <p className="text-[11px] text-muted-foreground">{n.message}</p>
                    <p className="text-[10px] text-muted-foreground mt-1">{formatDate(n.createdAt)}</p>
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
