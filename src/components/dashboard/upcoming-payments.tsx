"use client"

import { useState } from "react"
import { Badge } from "@/components/ui/badge"
import { formatCurrency, formatDate, cn } from "@/lib/utils"
import { CalendarClock, AlertTriangle, Check } from "lucide-react"
import { toast } from "sonner"
import { CurrencyDisplay } from "@/components/finance/currency-display"
import { useT } from "@/components/i18n-provider"

type Event = {
  id: string; title: string; date: string; type: string; amount: string | null;
  status: string; isRecurring: boolean; recurringType: string | null;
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

export function UpcomingPayments({ events, total, currency }: { events: Event[]; total: number; currency: string }) {
  const t = useT()
  const [localEvents, setLocalEvents] = useState(events)
  const today = new Date()

  async function payEvent(e: Event) {
    const res = await fetch(`/api/events/${e.id}/pay`, { method: "POST" })
    if (!res.ok) return
    if (e.isRecurring) {
      const updated = await res.json()
      setLocalEvents((prev) => prev.map((ev) => ev.id === e.id ? { ...ev, date: updated.date, status: "pending" } : ev))
      toast.success(t("upcoming.nextPaid", { date: formatDate(updated.date) }))
    } else {
      setLocalEvents((prev) => prev.map((ev) => ev.id === e.id ? { ...ev, status: "paid" } : ev))
      toast.success(t("upcoming.markedPaid"))
    }
  }

  const sorted = [...localEvents]
    .map((e) => ({ ...e, displayDate: getNextOccurrence(e) }))
    .filter((e) => e.status !== "paid" || e.isRecurring)
    .sort((a, b) => a.displayDate.getTime() - b.displayDate.getTime())
    .slice(0, 7)

  return (
    <section aria-label={t("upcoming.title")} className="rounded-lg border border-line bg-surface shadow-card">
      <div className="flex items-center justify-between gap-3 px-4 pt-3.5 pb-1">
        <h3 className="flex items-center gap-1.5 text-sm font-semibold tracking-tight">
          <CalendarClock className="h-4 w-4 text-muted" aria-hidden />
          {t("upcoming.title")}
        </h3>
        <CurrencyDisplay value={total} currency={currency} className="text-[13px]" />
      </div>
      {sorted.length === 0 ? (
        <p className="px-4 py-8 text-center text-sm text-muted">{t("upcoming.empty")}</p>
      ) : (
        <ul className="divide-y divide-soft px-4 pb-2">
          {sorted.map((e) => {
            const overdue = e.displayDate < today && e.status !== "paid"
            const amount = e.amount ? Number(e.amount) : 0
            return (
              <li key={e.id} className="flex items-center gap-2.5 py-2">
                <span
                  aria-hidden
                  className={cn(
                    "flex h-7 w-7 shrink-0 items-center justify-center rounded-md",
                    overdue ? "bg-danger-soft text-danger" : "bg-muted-faint text-muted"
                  )}
                >
                  {overdue ? <AlertTriangle className="h-3.5 w-3.5" /> : <CalendarClock className="h-3.5 w-3.5" />}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <p className="truncate text-[13px] font-medium">{e.title}</p>
                    {overdue && (
                      <Badge className="shrink-0 border-0 bg-danger-soft px-1 py-0 text-[10px] font-semibold text-danger">
                        {t("cal.overdueBadge")}
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted">
                    {formatDate(e.displayDate)}
                    {e.isRecurring && ` · ${e.recurringType === "monthly" ? t("cal.freq.monthly") : e.recurringType === "weekly" ? t("cal.freq.weekly") : t("cal.freq.yearly")}`}
                  </p>
                </div>
                {amount > 0 && (
                  <CurrencyDisplay
                    value={e.type === "income" ? amount : -amount}
                    currency={currency}
                    signed
                    tone={e.type === "income" ? "income" : "expense"}
                    className="text-[13px]"
                  />
                )}
                <button
                  onClick={() => payEvent(e)}
                  aria-label={t("upcoming.markPaidAria", { title: e.title })}
                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted transition-colors hover:bg-success-soft hover:text-success"
                >
                  <Check className="h-3.5 w-3.5" />
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
