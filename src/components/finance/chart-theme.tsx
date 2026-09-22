"use client"

import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

/** Shared Recharts theme: single source for grid, axis, tooltip. */
export const chartTooltipStyle = {
  borderRadius: "8px",
  border: "1px solid var(--line)",
  background: "var(--elevated)",
  color: "var(--foreground)",
  fontSize: "12px",
  boxShadow: "var(--shadow-pop)",
}

export const chartGridProps = {
  strokeDasharray: "3 3",
  stroke: "var(--line-soft)",
  vertical: false,
} as const

export const chartAxisProps = {
  tickLine: false,
  axisLine: false,
  tick: { fontSize: 11, fill: "var(--muted)" },
} as const

export const C = {
  income: "var(--income)",
  expense: "var(--expense)",
  primary: "var(--primary)",
  info: "var(--info)",
  warning: "var(--warning)",
  palette: [
    "var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)",
    "var(--chart-5)", "var(--chart-6)", "var(--chart-7)", "var(--chart-8)",
  ],
}

/** Chart panel: title + optional action + body. One chart, one message. */
export function ChartCard({
  title,
  description,
  action,
  empty,
  children,
  className,
}: {
  title: string
  description?: string
  action?: ReactNode
  empty?: string
  children: ReactNode
  className?: string
}) {
  return (
    <section aria-label={title} className={cn("rounded-lg border border-line bg-surface shadow-card", className)}>
      <div className="flex items-center justify-between gap-3 px-4 pt-3.5 pb-1">
        <div>
          <h3 className="text-sm font-semibold tracking-tight">{title}</h3>
          {description && <p className="text-[13px] text-muted">{description}</p>}
        </div>
        {action}
      </div>
      {empty ? (
        <p className="px-4 py-10 text-center text-sm text-muted">{empty}</p>
      ) : (
        <div className="px-2 pt-1 pb-2">{children}</div>
      )}
    </section>
  )
}
