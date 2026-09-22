"use client"

import Link from "next/link"
import { Progress } from "@/components/ui/progress"
import { formatCurrency, cn } from "@/lib/utils"
import { Target } from "lucide-react"
import { useT } from "@/components/i18n-provider"

interface Goal {
  id: string
  name: string
  targetAmount: number
  currentAmount: number
  type: string
}

export function ActiveGoals({ goals, currency, className }: { goals: Goal[]; currency: string; className?: string }) {
  const t = useT()
  if (goals.length === 0) return null

  return (
    <section aria-label={t("activeGoals.title")} className={cn("rounded-lg border border-line bg-surface shadow-card", className)}>
      <div className="flex items-center justify-between px-4 pt-3.5 pb-1">
        <h3 className="flex items-center gap-1.5 text-sm font-semibold tracking-tight">
          <Target className="h-4 w-4 text-muted" aria-hidden />
          {t("activeGoals.title")}
        </h3>
        <Link href="/dashboard/goals" className="text-[13px] text-primary hover:underline">
          {t("activeGoals.viewAll")}
        </Link>
      </div>
      <div className="space-y-3.5 px-4 pt-1 pb-4">
        {goals.slice(0, 3).map((g) => {
          const progress = g.targetAmount > 0 ? Math.min(100, (g.currentAmount / g.targetAmount) * 100) : 0
          return (
            <div key={g.id}>
              <div className="mb-1 flex items-center justify-between gap-2">
                <span className="truncate text-[13px] font-medium">{g.name}</span>
                <span className="tnum shrink-0 text-[13px] text-muted">{progress.toFixed(0)}%</span>
              </div>
              <Progress value={progress} className="h-1.5" aria-label={t("activeGoals.progressAria", { name: g.name, percent: progress.toFixed(0) })} />
              <div className="tnum mt-1 flex justify-between text-xs text-muted">
                <span>{formatCurrency(g.currentAmount, currency)}</span>
                <span>{formatCurrency(g.targetAmount, currency)}</span>
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
