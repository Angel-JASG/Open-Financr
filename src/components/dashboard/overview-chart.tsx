"use client"

import { useState } from "react"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from "recharts"
import { formatCurrency } from "@/lib/utils"
import { TrendingUp, BarChart3 } from "lucide-react"
import { ChartCard, chartTooltipStyle, chartGridProps, chartAxisProps, C } from "@/components/finance/chart-theme"
import { CartesianGrid } from "recharts"
import { useT } from "@/components/i18n-provider"

export function OverviewChart({ data, className }: { data: { month: string; ingresos: number; gastos: number }[]; className?: string }) {
  const t = useT()
  const [chartType, setChartType] = useState<"bar" | "area">("bar")
  const [range, setRange] = useState("all")

  const ranges = { "3m": 3, "6m": 6, "1a": 12, all: Infinity }
  const filtered = range === "all" ? data : data.slice(-ranges[range as keyof typeof ranges])

  return (
    <ChartCard
      title={t("overview.title")}
      description={t("overview.desc")}
      className={className}
      empty={filtered.length === 0 ? t("overview.empty") : undefined}
      action={
        <div className="flex items-center gap-1.5">
          <Tabs value={range} onValueChange={setRange} className="hidden sm:block">
            <TabsList className="h-7">
              <TabsTrigger value="3m" className="px-2 text-xs">3M</TabsTrigger>
              <TabsTrigger value="6m" className="px-2 text-xs">6M</TabsTrigger>
              <TabsTrigger value="1a" className="px-2 text-xs">1A</TabsTrigger>
              <TabsTrigger value="all" className="px-2 text-xs">{t("overview.all")}</TabsTrigger>
            </TabsList>
          </Tabs>
          <button
            onClick={() => setChartType(chartType === "bar" ? "area" : "bar")}
            aria-label={chartType === "bar" ? t("overview.viewLines") : t("overview.viewBars")}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted transition-colors hover:bg-hover hover:text-foreground"
          >
            {chartType === "bar" ? <BarChart3 className="h-4 w-4" /> : <TrendingUp className="h-4 w-4" />}
          </button>
        </div>
      }
    >
      {filtered.length > 0 && (
        <ResponsiveContainer width="100%" height={260}>
          {chartType === "bar" ? (
            <BarChart data={filtered} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid {...chartGridProps} />
              <XAxis dataKey="month" {...chartAxisProps} />
              <YAxis {...chartAxisProps} width={64} tickFormatter={(v: number) => `$${Math.round(v / 1000)}k`} />
              <Tooltip formatter={(value) => formatCurrency(value as number)} contentStyle={chartTooltipStyle} />
              <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="ingresos" name={t("proj.income")} fill={C.income} radius={[4, 4, 0, 0]} maxBarSize={28} animationDuration={600} />
              <Bar dataKey="gastos" name={t("proj.expenses")} fill={C.expense} radius={[4, 4, 0, 0]} maxBarSize={28} animationDuration={600} />
            </BarChart>
          ) : (
            <AreaChart data={filtered} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid {...chartGridProps} />
              <XAxis dataKey="month" {...chartAxisProps} />
              <YAxis {...chartAxisProps} width={64} tickFormatter={(v: number) => `$${Math.round(v / 1000)}k`} />
              <Tooltip formatter={(value) => formatCurrency(value as number)} contentStyle={chartTooltipStyle} />
              <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
              <Area type="monotone" dataKey="ingresos" name={t("proj.income")} stroke={C.income} fill={C.income} fillOpacity={0.12} strokeWidth={2} dot={false} animationDuration={600} />
              <Area type="monotone" dataKey="gastos" name={t("proj.expenses")} stroke={C.expense} fill={C.expense} fillOpacity={0.12} strokeWidth={2} dot={false} animationDuration={600} />
            </AreaChart>
          )}
        </ResponsiveContainer>
      )}
    </ChartCard>
  )
}
