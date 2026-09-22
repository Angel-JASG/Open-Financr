"use client"

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts"
import { formatCurrency } from "@/lib/utils"
import { C, chartTooltipStyle, chartGridProps, chartAxisProps } from "@/components/finance/chart-theme"
import { useT } from "@/components/i18n-provider"

interface Props {
  data: { month: string; ingresos: number; gastos: number }[]
}

export function ProjectChart({ data }: Props) {
  const t = useT()
  if (data.length === 0) return <p className="px-4 py-10 text-center text-sm text-muted">{t("proj.chart.noData")}</p>

  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid {...chartGridProps} />
        <XAxis dataKey="month" {...chartAxisProps} />
        <YAxis {...chartAxisProps} width={64} tickFormatter={(v: number) => `$${Math.round(v / 1000)}k`} />
        <Tooltip formatter={(value) => formatCurrency(value as number)} contentStyle={chartTooltipStyle} />
        <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
        <Bar dataKey="ingresos" name={t("proj.income")} fill={C.income} radius={[4, 4, 0, 0]} maxBarSize={28} />
        <Bar dataKey="gastos" name={t("proj.expenses")} fill={C.expense} radius={[4, 4, 0, 0]} maxBarSize={28} />
      </BarChart>
    </ResponsiveContainer>
  )
}
