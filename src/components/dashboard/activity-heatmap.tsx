"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { formatCurrency } from "@/lib/utils"

type DayData = { date: string; income: number; expense: number; count: number }

interface Props {
  data: DayData[]
  currency: string
}

function getColor(income: number, expense: number): string {
  if (income === 0 && expense === 0) return "bg-muted/30"
  const net = income - expense
  if (net > 0) {
    const intensity = Math.min(net / 5000, 1)
    return `bg-emerald-${intensity > 0.8 ? "500" : intensity > 0.5 ? "400" : intensity > 0.15 ? "300" : "200"} dark:bg-emerald-${intensity > 0.8 ? "600" : intensity > 0.5 ? "700" : intensity > 0.15 ? "800" : "900"}`
  }
  const intensity = Math.min(Math.abs(net) / 5000, 1)
  return `bg-red-${intensity > 0.8 ? "500" : intensity > 0.5 ? "400" : intensity > 0.15 ? "300" : "200"} dark:bg-red-${intensity > 0.8 ? "600" : intensity > 0.5 ? "700" : intensity > 0.15 ? "800" : "900"}`
}

function getTailwindColor(income: number, expense: number): string {
  if (income === 0 && expense === 0) return "bg-muted/30"
  const net = income - expense
  if (net > 0) {
    if (net > 4000) return "bg-emerald-500 dark:bg-emerald-600"
    if (net > 2000) return "bg-emerald-400 dark:bg-emerald-700"
    if (net > 500) return "bg-emerald-300 dark:bg-emerald-800"
    return "bg-emerald-200 dark:bg-emerald-900"
  }
  const abs = Math.abs(net)
  if (abs > 4000) return "bg-red-500 dark:bg-red-600"
  if (abs > 2000) return "bg-red-400 dark:bg-red-700"
  if (abs > 500) return "bg-red-300 dark:bg-red-800"
  return "bg-red-200 dark:bg-red-900"
}

export function ActivityHeatmap({ data, currency }: Props) {
  const today = new Date()
  const months: { label: string; days: DayData[] }[] = []

  for (let i = 5; i >= 0; i--) {
    const d = new Date(today.getFullYear(), today.getMonth() - i, 1)
    const label = d.toLocaleDateString("es-MX", { month: "short" })
    const year = d.getFullYear()
    const month = d.getMonth()
    const daysInMonth = new Date(year, month + 1, 0).getDate()
    const days: DayData[] = []
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`
      const match = data.find((dd) => dd.date.startsWith(dateStr))
      days.push(match || { date: dateStr, income: 0, expense: 0, count: 0 })
    }
    months.push({ label, days })
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium">Actividad financiera</CardTitle>
      </CardHeader>
      <CardContent>
        <TooltipProvider>
          <div className="flex gap-1 overflow-x-auto pb-2">
            {months.map((m, mi) => (
              <div key={mi} className="flex flex-col gap-0.5 shrink-0">
                <span className="text-[10px] text-muted-foreground text-center mb-1">{m.label}</span>
                <div className="grid grid-cols-7 gap-0.5">
                  {m.days.map((day, di) => (
                    <Tooltip key={di}>
                      <TooltipTrigger>
                        <div
                          className={`h-3 w-3 rounded-sm ${getTailwindColor(day.income, day.expense)}`}
                        />
                      </TooltipTrigger>
                      <TooltipContent side="top" className="text-xs">
                        <p>{new Date(day.date + "T00:00:00").toLocaleDateString("es-MX", { day: "numeric", month: "short" })}</p>
                        {day.count > 0 ? (
                          <>
                            <p className="text-emerald-500">+{formatCurrency(day.income, currency)}</p>
                            <p className="text-red-500">-{formatCurrency(day.expense, currency)}</p>
                            <p className="text-muted-foreground">{day.count} transacciones</p>
                          </>
                        ) : (
                          <p className="text-muted-foreground">Sin actividad</p>
                        )}
                      </TooltipContent>
                    </Tooltip>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="flex items-center gap-2 mt-2 text-[10px] text-muted-foreground">
            <span>Menos</span>
            <div className="h-3 w-3 rounded-sm bg-muted/30" />
            <div className="h-3 w-3 rounded-sm bg-emerald-200 dark:bg-emerald-900" />
            <div className="h-3 w-3 rounded-sm bg-emerald-300 dark:bg-emerald-800" />
            <div className="h-3 w-3 rounded-sm bg-emerald-400 dark:bg-emerald-700" />
            <div className="h-3 w-3 rounded-sm bg-emerald-500 dark:bg-emerald-600" />
            <span className="mx-1">|</span>
            <div className="h-3 w-3 rounded-sm bg-red-200 dark:bg-red-900" />
            <div className="h-3 w-3 rounded-sm bg-red-300 dark:bg-red-800" />
            <div className="h-3 w-3 rounded-sm bg-red-400 dark:bg-red-700" />
            <div className="h-3 w-3 rounded-sm bg-red-500 dark:bg-red-600" />
            <span>Más</span>
          </div>
        </TooltipProvider>
      </CardContent>
    </Card>
  )
}
