"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Plus, ChevronLeft, ChevronRight, AlertTriangle, TrendingDown, TrendingUp, Bell } from "lucide-react"
import { formatCurrency, formatDate } from "@/lib/utils"
import { toast } from "sonner"

const triggerClass = "inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 h-9"

const typeColors: Record<string, string> = {
  bill: "bg-red-100 text-red-700 border-red-300 dark:bg-red-950 dark:text-red-300",
  income: "bg-emerald-100 text-emerald-700 border-emerald-300 dark:bg-emerald-950 dark:text-emerald-300",
  reminder: "bg-amber-100 text-amber-700 border-amber-300 dark:bg-amber-950 dark:text-amber-300",
  plan: "bg-blue-100 text-blue-700 border-blue-300 dark:bg-blue-950 dark:text-blue-300",
}
const typeLabels: Record<string, string> = { bill: "Pago", income: "Ingreso", reminder: "Recordatorio", plan: "Plan" }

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
  const monthName = currentDate.toLocaleDateString("es-MX", { month: "long", year: "numeric" })
  const today = new Date()
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`

  function prevMonth() { setCurrentDate(new Date(year, month - 1, 1)) }
  function nextMonth() { setCurrentDate(new Date(year, month + 1, 1)) }

  function getEventsForDay(day: number): Event[] {
    const dayStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`
    const result: Event[] = []
    for (const event of events) {
      const eventDate = new Date(event.date)
      const eventStr = eventDate.toISOString().split("T")[0]

      // Direct match (one-time events or recurring base date)
      if (eventStr === dayStr) {
        result.push(event)
        continue
      }

      // Recurring: project forward from base date
      if (showRecurring && event.isRecurring && event.recurringType) {
        let projected = new Date(event.date)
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
    if (res.ok) { toast.success("Evento creado"); setOpen(false); router.refresh() } else toast.error("Error")
  }

  async function toggleStatus(event: Event) {
    const res = await fetch(`/api/events/${event.id}/pay`, { method: "POST" })
    if (res.ok) {
      const updated = await res.json()
      if (event.isRecurring) {
        setEvents((prev) => prev.map((e) => e.id === event.id ? { ...e, date: updated.date, status: "pending" } : e))
        toast.success(`Próximo: ${new Date(updated.date).toLocaleDateString("es-MX")}`)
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
  const todayEvents = events.filter((e) => {
    const d = new Date(e.date).toISOString().split("T")[0]
    return d === todayStr
  })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Calendario</h1>
          <p className="text-muted-foreground">Gestiona pagos, cobros y planes recurrentes</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger className={triggerClass}><Plus className="h-4 w-4" /> Nuevo evento</DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Nuevo evento</DialogTitle></DialogHeader>
            <form onSubmit={createEvent} className="space-y-4">
              <div className="space-y-2"><Label>Título</Label><Input name="title" placeholder="Pago de renta" required /></div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2"><Label>Fecha</Label><Input name="date" type="date" required defaultValue={new Date().toISOString().split("T")[0]} /></div>
                <div className="space-y-2"><Label>Tipo</Label>
                  <Select name="type" defaultValue="bill">
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="bill">Pago</SelectItem><SelectItem value="income">Ingreso</SelectItem>
                      <SelectItem value="reminder">Recordatorio</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2"><Label>Monto</Label><Input name="amount" type="number" step="0.01" placeholder="0.00" /></div>
                <div className="space-y-2"><Label>¿Recurrente?</Label>
                  <Select name="isRecurring" defaultValue="false">
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="false">Una sola vez</SelectItem>
                      <SelectItem value="true">Sí, recurrente</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2"><Label>Frecuencia</Label>
                  <Select name="recurringType" defaultValue="monthly">
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="weekly">Semanal</SelectItem>
                      <SelectItem value="monthly">Mensual</SelectItem>
                      <SelectItem value="yearly">Anual</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2"><Label>Descripción</Label><Input name="description" placeholder="Notas..." /></div>
              </div>
              <Button type="submit" className="w-full" disabled={loading}>{loading ? "Creando..." : "Crear evento"}</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {overdueCount > 0 && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 dark:bg-red-950/30 dark:border-red-800 px-4 py-3">
          <AlertTriangle className="h-4 w-4 text-red-600" />
          <span className="text-red-600 text-sm font-medium">{overdueCount} pagos vencidos sin marcar como pagados</span>
          <span className="text-red-500 text-xs">— Revisa y márcalos al día</span>
        </div>
      )}

      {todayEvents.length > 0 && (
        <div className="flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 dark:bg-blue-950/30 dark:border-blue-800 px-4 py-3">
          <Bell className="h-4 w-4 text-blue-600" />
          <span className="text-blue-600 text-sm font-medium">Hoy: </span>
          <span className="text-blue-500 text-sm">
            {todayEvents.map((e) => `${e.title} ${e.amount ? formatCurrency(Number(e.amount)) : ""}`).join(" · ")}
          </span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="capitalize">{monthName}</CardTitle>
              <div className="flex items-center gap-2">
                <label className="flex items-center gap-1 text-xs text-muted-foreground cursor-pointer">
                  <input type="checkbox" checked={showRecurring} onChange={(e) => setShowRecurring(e.target.checked)} className="rounded" />
                  Mostrar recurrentes
                </label>
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={prevMonth}><ChevronLeft className="h-4 w-4" /></Button>
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setCurrentDate(new Date())}>Hoy</Button>
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={nextMonth}><ChevronRight className="h-4 w-4" /></Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-7 gap-px text-center">
                {["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"].map((d) => <div key={d} className="text-xs font-medium text-muted-foreground py-2">{d}</div>)}
                {Array.from({ length: firstDay }).map((_, i) => <div key={`empty-${i}`} className="py-2" />)}
                {Array.from({ length: daysInMonth }).map((_, i) => {
                  const day = i + 1
                  const dayEvents = getEventsForDay(day)
                  const dayStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`
                  const isToday = dayStr === todayStr
                  return (
                    <div key={day} className={`py-1 min-h-[65px] border border-border rounded-sm text-left px-1 ${isToday ? "bg-primary/10 ring-1 ring-primary" : ""}`}>
                      <span className={`text-xs font-medium ${isToday ? "text-primary" : ""}`}>{day}</span>
                      <div className="space-y-0.5 mt-0.5">
                        {dayEvents.slice(0, 2).map((ev) => (
                          <div
                            key={ev.id}
                            onClick={() => toggleStatus(ev)}
                            className={`text-[9px] px-1 py-0.5 rounded-sm truncate cursor-pointer border ${typeColors[ev.type] || ""} ${ev.status === "paid" ? "opacity-40 line-through" : ""}`}
                            title={`${ev.title}${ev.amount ? ` - ${formatCurrency(Number(ev.amount))}` : ""}`}
                          >
                            {ev.amount ? formatCurrency(Number(ev.amount)).replace("$", "") : ""} {ev.title}
                          </div>
                        ))}
                        {dayEvents.length > 2 && <div className="text-[9px] text-muted-foreground">+{dayEvents.length - 2}</div>}
                      </div>
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader><CardTitle>Próximos eventos</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {upcomingEvents.length === 0 ? <p className="text-sm text-muted-foreground text-center py-4">Sin eventos próximos</p> : (
              upcomingEvents.map((e) => {
                const nextDate = getNextOccurrence(e)
                const displayDate = e.isRecurring && nextDate ? nextDate : new Date(e.date)
                const isOverdue = e.status === "pending" && new Date(e.date) < today
                return (
                  <div key={e.id} className={`flex items-center justify-between border-b pb-2 last:border-0 ${isOverdue ? "bg-red-50 dark:bg-red-950/20 -mx-2 px-2 rounded" : ""} ${e.status === "paid" ? "opacity-50" : ""}`}>
                    <div>
                      <div className="flex items-center gap-1">
                        <p className="text-sm font-medium">{e.title}</p>
                        {isOverdue && <Badge className="text-[9px] px-1 py-0 bg-red-100 text-red-700">Vencido</Badge>}
                        {e.isRecurring && <Badge className="text-[9px] px-1 py-0 bg-blue-100 text-blue-700">Recurrente</Badge>}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {formatDate(displayDate)}
                        {e.isRecurring && e.recurringType && ` · Cada ${e.recurringType === "monthly" ? "mes" : e.recurringType === "weekly" ? "semana" : "año"}`}
                      </p>
                    </div>
                    {e.amount && (
                      <span className={`text-xs font-semibold ${e.type === "income" ? "text-emerald-600" : "text-red-600"}`}>
                        {e.type === "income" ? "+" : "-"}{formatCurrency(Number(e.amount))}
                      </span>
                    )}
                  </div>
                )
              })
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
