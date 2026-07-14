"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { formatCurrency } from "@/lib/utils"
import { Target } from "lucide-react"
import Link from "next/link"

interface Goal {
  id: string
  name: string
  targetAmount: number
  currentAmount: number
  type: string
}

interface Props {
  goals: Goal[]
  currency: string
}

export function ActiveGoals({ goals, currency }: Props) {
  if (goals.length === 0) return null

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Target className="h-4 w-4 text-muted-foreground" />
            Metas activas
          </CardTitle>
          <Link href="/dashboard/goals" className="text-xs text-primary hover:underline">Ver todas</Link>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {goals.slice(0, 3).map((g) => {
          const progress = Math.min(100, (g.currentAmount / g.targetAmount) * 100)
          return (
            <div key={g.id}>
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-medium">{g.name}</span>
                <span className="text-xs text-muted-foreground">{progress.toFixed(0)}%</span>
              </div>
              <Progress value={progress} className="h-1.5" />
              <div className="flex justify-between mt-0.5">
                <span className="text-[10px] text-muted-foreground">{formatCurrency(g.currentAmount, currency)}</span>
                <span className="text-[10px] text-muted-foreground">{formatCurrency(g.targetAmount, currency)}</span>
              </div>
            </div>
          )
        })}
      </CardContent>
    </Card>
  )
}
