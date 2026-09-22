"use client"

import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts"
import { formatCurrency } from "@/lib/utils"
import { ChartCard, chartTooltipStyle, chartGridProps, chartAxisProps, C } from "@/components/finance/chart-theme"
import { useT } from "@/components/i18n-provider"

export function NetWorthChart({ data }: { data: { month: string; balance: number }[] }) {
  const t = useT()
  return (
    <ChartCard
      title={t("netWorth.title")}
      description={t("netWorth.desc")}
      empty={data.length < 2 ? t("netWorth.empty") : undefined}
    >
      {data.length >= 2 && (
        <ResponsiveContainer width="100%" height={240}>
          <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="nwFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={C.primary} stopOpacity={0.25} />
                <stop offset="95%" stopColor={C.primary} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid {...chartGridProps} />
            <XAxis dataKey="month" {...chartAxisProps} />
            <YAxis {...chartAxisProps} width={64} tickFormatter={(v: number) => `$${Math.round(v / 1000)}k`} />
            <Tooltip formatter={(value) => formatCurrency(value as number)} contentStyle={chartTooltipStyle} />
            <Area type="monotone" dataKey="balance" name={t("netWorth.series")} stroke={C.primary} fill="url(#nwFill)" strokeWidth={2} dot={false} animationDuration={800} />
          </AreaChart>
        </ResponsiveContainer>
      )}
    </ChartCard>
  )
}
