"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ChevronLeft, ChevronRight, AlertTriangle, Bell, CalendarDays } from "lucide-react"
import { formatDate } from "@/lib/utils"
import { toast } from "sonner"
import { PageHeader, EmptyState } from "@/components/finance/primitives"
import { CreateDialog } from "@/components/finance/create-dialog"
import { FormField } from "@/components/finance/form-field"
import { NativeSelect } from "@/components/finance/native-select"
import { CurrencyDisplay } from "@/components/finance/currency-display"
import { useT, useLocale } from "@/components/i18n-provider"

const typeTones: Record<string, string> = {
  bill: "border-line bg-expense-soft text-expense",
  income: "border-line bg-income-soft text-income",
  reminder: "border-line bg-info-soft text-info",
  plan: "border-line bg-primary-soft text-primary",
}

type Event = { id: string; title: string; description: string | null; date: string; endDate: string | null; type: string; amount: string | null; status: string; isRecurring: boolean; recurringType: string | null }

function getNextOccurrence(event: Event): Date | null {
  if (!event.isRecurring || !event.recurringType) return null
  const base = new Date(event.date)
  const now = new Date()
  if (base > now) return base
  const next = new Date(base)
  while (next <= now) {
    if (event.recurringType === "monthly") next.setMonth(next.getMonth() + 1)
    else if (event.recurringType === "weekly") next.setDate(next.getDate() + 7)
    else if (event.recurringType === "yearly") next.setFullYear(next.getFullYear() + 1)
    else break
  }
  return next
}

export default function CalendarPage() {
  const router = useRouter()
  const t = useT()
  const locale = useLocale()
  const [events, setEvents] = useState<Event[]>([])
  const [currentDate, setCurrentDate] = useState(new Date())
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [showRecurring, setShowRecurring] = useState(true)

  useEffect(() => { fetch("/api/events").then((r) => r.json()).then(setEvents) }, [])

  const year = currentDate.getFullYear()
  const month = currentDate.getMonth()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const firstDay = new Date(year, month, 1).getDay()
  const monthName = currentDate.toLocaleDateString(locale, { month: "long", year: "numeric" })
  const today = new Date()
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`

  const weekdays = Array.from({ length: 7 }, (_, i) => {
    const name = new Intl.DateTimeFormat(locale, { weekday: "short" }).format(new Date(2020, 5, 7 + i))
    return name.charAt(0).toUpperCase() + name.slice(1)
  })

  function prevMonth() { setCurrentDate(new Date(year, month - 1, 1)) }
  function nextMonth() { setCurrentDate(new Date(year, month + 1, 1)) }

  function getEventsForDay(day: number): Event[] {
    const dayStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`
    const result: Event[] = []
    for (const event of events) {
      const eventDate = new Date(event.date)
      const eventStr = eventDate.toISOString().split("T")[0]

      if (eventStr === dayStr) {
        result.push(event)
        continue
      }

      if (showRecurring && event.isRecurring && event.recurringType) {
        const projected = new Date(event.date)
        while (projected.toISOString().split("T")[0] < dayStr) {
          if (event.recurringType === "monthly") projected.setMonth(projected.getMonth() + 1)
          else if (event.recurringType === "weekly") projected.setDate(projected.getDate() + 7)
          else if (event.recurringType === "yearly") projected.setFullYear(projected.getFullYear() + 1)
        }
        if (projected.toISOString().split("T")[0] === dayStr) {
          result.push(event)
        }
      }
    }
    return result
  }

  async function createEvent(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setLoading(true)
    const form = new FormData(e.currentTarget)
    const res = await fetch("/api/events", {
      method: "POST",
      body: JSON.stringify({
        title: form.get("title"), date: form.get("date"), type: form.get("type"),
        amount: parseFloat(form.get("amount") as string) || null,
        description: form.get("description") || null,
        isRecurring: form.get("isRecurring") === "true",
        recurringType: form.get("recurringType") || null,
      }),
      headers: { "Content-Type": "application/json" },
    })
    setLoading(false)
    if (res.ok) { toast.success(t("cal.created")); setOpen(false); router.refresh() } else toast.error(t("cal.error"))
  }

  async function toggleStatus(event: Event) {
    const res = await fetch(`/api/events/${event.id}/pay`, { method: "POST" })
    if (res.ok) {
      const updated = await res.json()
      if (event.isRecurring) {
        setEvents((prev) => prev.map((e) => e.id === event.id ? { ...e, date: updated.date, status: "pending" } : e))
        toast.success(t("cal.nextOccurrence", { date: new Date(updated.date).toLocaleDateString(locale) }))
      } else {
        const newStatus = event.status === "paid" ? "pending" : "paid"
        setEvents((prev) => prev.map((e) => e.id === event.id ? { ...e, status: newStatus } : e))
      }
    }
  }

  const upcomingEvents = events
    .filter((e) => {
      const date = new Date(e.date)
      if (date >= today) return true
      if (e.isRecurring) return true
      return false
    })
    .slice(0, 8)

  const overdueCount = events.filter((e) => e.status === "pending" && new Date(e.date) < today && !e.isRecurring).length
  const todayEvents = events.filter((e) => new Date(e.date).toISOString().split("T")[0] === todayStr)

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("cal.title")}
        description={t("cal.desc")}
        actions={
          <CreateDialog label={t("cal.new")} title={t("cal.new")} description={t("cal.newDesc")} open={open} onOpenChange={setOpen}>
            <form onSubmit={createEvent} className="space-y-3 pt-1">
              <FormField label={t("cal.field.title")} htmlFor="ev-title">
                <Input id="ev-title" name="title" placeholder={t("cal.field.titlePlaceholder")} required />
              </FormField>
              <div className="grid grid-cols-2 gap-3">
                <FormField label={t("cal.field.date")} htmlFor="ev-date">
                  <Input id="ev-date" name="date" type="date" required defaultValue={new Date().toISOString().split("T")[0]} />
                </FormField>
                <FormField label={t("cal.field.type")} htmlFor="ev-type">
                  <NativeSelect id="ev-type" name="type" defaultValue="bill">
                    <option value="bill">{t("cal.type.bill")}</option>
                    <option value="income">{t("cal.type.income")}</option>
                    <option value="reminder">{t("cal.type.reminder")}</option>
                  </NativeSelect>
                </FormField>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <FormField label={t("cal.field.amount")} htmlFor="ev-amount">
                  <Input id="ev-amount" name="amount" type="number" step="0.01" placeholder="0.00" />
                </FormField>
                <FormField label={t("cal.field.recurring")} htmlFor="ev-rec">
                  <NativeSelect id="ev-rec" name="isRecurring" defaultValue="false">
                    <option value="false">{t("cal.once")}</option>
                    <option value="true">{t("cal.yesRecurring")}</option>
                  </NativeSelect>
                </FormField>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <FormField label={t("cal.field.frequency")} htmlFor="ev-freq">
                  <NativeSelect id="ev-freq" name="recurringType" defaultValue="monthly">
                    <option value="weekly">{t("cal.freq.weekly")}</option>
                    <option value="monthly">{t("cal.freq.monthly")}</option>
                    <option value="yearly">{t("cal.freq.yearly")}</option>
                  </NativeSelect>
                </FormField>
                <FormField label={t("cal.field.description")} htmlFor="ev-desc">
                  <Input id="ev-desc" name="description" placeholder={t("cal.field.descriptionPlaceholder")} />
                </FormField>
              </div>
              <Button type="submit" className="w-full" disabled={loading}>{loading ? t("cal.creating") : t("cal.create")}</Button>
            </form>
          </CreateDialog>
        }
      />

      {overdueCount > 0 && (
        <div className="flex items-center gap-2 rounded-lg border border-line bg-danger-soft px-4 py-3">
          <AlertTriangle className="h-4 w-4 shrink-0 text-danger" aria-hidden />
          <p className="text-sm font-medium text-danger">
            <span className="tnum">{overdueCount}</span> {overdueCount === 1 ? t("cal.overdueOne", { n: overdueCount }) : t("cal.overdueMany", { n: overdueCount })} {t("cal.overdueSuffix")}
            <span className="font-normal">{t("cal.overdueHint")}</span>
          </p>
        </div>
      )}

      {todayEvents.length > 0 && (
        <div className="flex items-center gap-2 rounded-lg border border-line bg-info-soft px-4 py-3">
          <Bell className="h-4 w-4 shrink-0 text-info" aria-hidden />
          <p className="truncate text-sm text-info">
            <span className="font-medium">{t("cal.todayLabel")}</span>
            {todayEvents.map((e) => e.title).join(" · ")}
          </p>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-3">
        <section aria-label={t("cal.monthView")} className="rounded-lg border border-line bg-surface shadow-card lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-soft px-4 py-3">
            <h2 className="text-sm font-semibold capitalize">{monthName}</h2>
            <div className="flex items-center gap-1.5">
              <label className="mr-1 flex cursor-pointer items-center gap-1.5 text-xs text-muted">
                <input type="checkbox" checked={showRecurring} onChange={(e) => setShowRecurring(e.target.checked)} className="rounded" />
                {t("cal.recurring")}
              </label>
              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={prevMonth} aria-label={t("cal.prevMonth")}><ChevronLeft className="h-4 w-4" /></Button>
              <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={() => setCurrentDate(new Date())}>{t("cal.todayBtn")}</Button>
              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={nextMonth} aria-label={t("cal.nextMonth")}><ChevronRight className="h-4 w-4" /></Button>
            </div>
          </div>
          <div className="p-2 sm:p-3">
            <div className="grid grid-cols-7 gap-1 text-center">
              {weekdays.map((d) => <div key={d} className="py-1 text-[11px] font-medium text-muted">{d}</div>)}
              {Array.from({ length: firstDay }).map((_, i) => <div key={`empty-${i}`} />)}
              {Array.from({ length: daysInMonth }).map((_, i) => {
                const day = i + 1
                const dayEvents = getEventsForDay(day)
                const dayStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`
                const isToday = dayStr === todayStr
                return (
                  <div key={day} className={`min-h-[52px] rounded-md border px-1 py-1 text-left sm:min-h-[76px] ${isToday ? "border-primary bg-primary-soft" : "border-soft bg-background"}`}>
                    <span className={`tnum text-xs font-medium ${isToday ? "text-primary" : "text-muted"}`}>{day}</span>
                    <div className="mt-0.5 space-y-0.5">
                      {dayEvents.slice(0, 2).map((ev) => (
                        <button
                          key={ev.id}
                          type="button"
                          onClick={() => toggleStatus(ev)}
                          title={ev.title}
                          className={`flex w-full items-center gap-1 truncate rounded border px-1 py-0.5 text-left text-[10px] ${typeTones[ev.type] || "border-line bg-muted-faint text-muted"} ${ev.status === "paid" ? "opacity-50 line-through" : ""}`}
                        >
                          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current" aria-hidden />
                          <span className="truncate">{ev.title}</span>
                        </button>
                      ))}
                      {dayEvents.length > 2 && <div className="tnum px-1 text-[10px] text-muted">+{dayEvents.length - 2}</div>}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        <aside aria-label={t("cal.upcoming")} className="order-first rounded-lg border border-line bg-surface shadow-card lg:order-none">
          <div className="border-b border-soft px-4 py-3">
            <h2 className="text-sm font-semibold">{t("cal.upcoming")}</h2>
          </div>
          {upcomingEvents.length === 0 ? (
            <EmptyState icon={CalendarDays} title={t("cal.noUpcoming")} hint={t("cal.noUpcomingHint")} />
          ) : (
            <ul className="divide-y divide-soft px-4">
              {upcomingEvents.map((e) => {
                const nextDate = getNextOccurrence(e)
                const displayDate = e.isRecurring && nextDate ? nextDate : new Date(e.date)
                const isOverdue = e.status === "pending" && new Date(e.date) < today
                return (
                  <li key={e.id} className={`flex items-center justify-between gap-3 py-2.5 ${e.status === "paid" ? "opacity-50" : ""}`}>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="truncate text-sm font-medium">{e.title}</p>
                        {isOverdue && <span className="rounded bg-danger-soft px-1.5 py-0.5 text-[10px] font-medium text-danger">{t("cal.overdueBadge")}</span>}
                        {e.isRecurring && <span className="rounded bg-info-soft px-1.5 py-0.5 text-[10px] font-medium text-info">{t("cal.recurringBadge")}</span>}
                      </div>
                      <p className="tnum mt-0.5 text-xs text-muted">
                        {formatDate(displayDate)}
                        {e.isRecurring && e.recurringType && ` · ${e.recurringType === "monthly" ? t("cal.every.month") : e.recurringType === "weekly" ? t("cal.every.week") : t("cal.every.year")}`}
                      </p>
                    </div>
                    {e.amount && (
                      <CurrencyDisplay
                        value={e.type === "income" ? Number(e.amount) : -Number(e.amount)}
                        tone={e.type === "income" ? "income" : "expense"}
                        signed
                        className="shrink-0 text-[13px]"
                      />
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </aside>
      </div>
    </div>
  )
}
