"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { formatCurrency, formatDate } from "@/lib/utils"
import { CalendarClock, TrendingUp, AlertTriangle, Check } from "lucide-react"
import { toast } from "sonner"

type Event = {
  id: string; title: string; date: string; type: string; amount: string | null;
  status: string; isRecurring: boolean; recurringType: string | null;
}

interface Props {
  events: Event[]
  total: number
  currency: string
  cryptoCount: number
}

function getNextOccurrence(event: Event): Date {
  const base = new Date(event.date)
  if (!event.isRecurring) return base
  const now = new Date()
  const next = new Date(base)
  while (next <= now) {
    if (event.recurringType === "monthly") next.setMonth(next.getMonth() + 1)
    else if (event.recurringType === "weekly") next.setDate(next.getDate() + 7)
    else if (event.recurringType === "yearly") next.setFullYear(next.getFullYear() + 1)
    else break
  }
  return next
}

export function UpcomingPayments({ events, total, currency, cryptoCount }: Props) {
  const [localEvents, setLocalEvents] = useState(events)
  const today = new Date()

  async function payEvent(e: Event) {
    const res = await fetch(`/api/events/${e.id}/pay`, { method: "POST" })
    if (!res.ok) return
    if (e.isRecurring) {
      const updated = await res.json()
      setLocalEvents((prev) => prev.map((ev) => ev.id === e.id ? { ...ev, date: updated.date, status: "pending" } : ev))
      toast.success(`Próximo pago: ${formatDate(updated.date)}`)
    } else {
      setLocalEvents((prev) => prev.map((ev) => ev.id === e.id ? { ...ev, status: "paid" } : ev))
      toast.success("Marcado como pagado")
    }
  }

  const sorted = [...localEvents]
    .map((e) => ({ ...e, displayDate: getNextOccurrence(e) }))
    .filter((e) => e.status !== "paid" || e.isRecurring)
    .sort((a, b) => a.displayDate.getTime() - b.displayDate.getTime())
    .slice(0, 8)

  const recurring = sorted.filter((e) => e.isRecurring)
  const oneTime = sorted.filter((e) => !e.isRecurring && e.status !== "paid")

  if (sorted.length === 0) {
    return (
      <Card>
        <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-sm"><CalendarClock className="h-4 w-4" />Esta semana</CardTitle></CardHeader>
        <CardContent><p className="text-sm text-muted-foreground text-center py-6">Sin pagos próximos. ¡Todo al día!</p></CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-sm"><CalendarClock className="h-4 w-4" />Próximos pagos</CardTitle>
          <Badge variant="outline" className="text-xs">{formatCurrency(total, currency)}</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-2">
        {sorted.map((e) => {
          const isOverdue = e.displayDate < today
          const displayAmount = e.amount ? Number(e.amount) : 0
          return (
            <div key={e.id} className={`flex items-center justify-between py-1.5 border-b last:border-0 ${isOverdue && e.status !== "paid" ? "bg-red-50 dark:bg-red-950/20 -mx-2 px-2 rounded" : ""}`}>
              <div className="flex items-center gap-2 min-w-0 flex-1">
                {isOverdue && e.status !== "paid" ? <AlertTriangle className="h-3.5 w-3.5 text-red-500 shrink-0" /> : <CalendarClock className="h-3.5 w-3.5 text-muted-foreground shrink-0" />}
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <p className="text-xs font-medium truncate">{e.title}</p>
                    {isOverdue && e.status !== "paid" && <Badge className="text-[9px] px-1 py-0 bg-red-100 text-red-700 shrink-0">Vencido</Badge>}
                    {e.isRecurring && <Badge className="text-[9px] px-1 py-0 bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300 shrink-0">
                      {e.recurringType === "monthly" ? "Mensual" : e.recurringType === "weekly" ? "Semanal" : "Anual"}
                    </Badge>}
                  </div>
                  <p className="text-[10px] text-muted-foreground">{formatDate(e.displayDate)}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0 ml-2">
                {displayAmount > 0 && (
                  <span className={`text-xs font-semibold ${e.type === "income" ? "text-emerald-600" : "text-red-600"}`}>
                    {e.type === "income" ? "+" : "-"}{formatCurrency(displayAmount, currency)}
                  </span>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 px-2 text-[10px] text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950"
                  onClick={() => payEvent(e)}
                >
                  <Check className="h-3 w-3 mr-0.5" />
                  Pagado
                </Button>
              </div>
            </div>
          )
        })}
        {cryptoCount > 0 && (
          <div className="border-t pt-2 mt-1">
            <a href="/dashboard/crypto" className="text-[10px] text-muted-foreground hover:text-primary flex items-center gap-1">
              {cryptoCount} criptomonedas en portafolio →
            </a>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
