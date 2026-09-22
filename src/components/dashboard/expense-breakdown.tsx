"use client"

import { useRouter } from "next/navigation"
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts"
import { formatCurrency } from "@/lib/utils"
import { ChartCard, chartTooltipStyle, C } from "@/components/finance/chart-theme"
import { useT } from "@/components/i18n-provider"

export function ExpenseBreakdown({ data, className }: { data: { name: string; value: number }[]; className?: string }) {
  const router = useRouter()
  const t = useT()
  const total = data.reduce((s, d) => s + d.value, 0)
  const top = data.slice(0, 6)

  return (
    <ChartCard
      title={t("expense.title")}
      description={t("expense.desc")}
      className={className}
      empty={data.length === 0 ? t("expense.empty") : undefined}
    >
      {data.length > 0 && (
        <>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie
                data={top}
                cx="50%"
                cy="50%"
                innerRadius={62}
                outerRadius={88}
                dataKey="value"
                strokeWidth={2}
                stroke="var(--surface)"
                onClick={(entry) => router.push(`/dashboard/transactions?category=${entry.name}`)}
                className="cursor-pointer outline-none"
              >
                {top.map((_, i) => (
                  <Cell key={i} fill={C.palette[i % C.palette.length]} />
                ))}
              </Pie>
              <text x="50%" y="46%" textAnchor="middle" dominantBaseline="middle" fontSize={11} fill="var(--muted)">
                {t("expense.total")}
              </text>
              <text x="50%" y="56%" textAnchor="middle" dominantBaseline="middle" fontSize={15} fontWeight={650} fill="var(--foreground)" style={{ fontVariantNumeric: "tabular-nums" }}>
                {formatCurrency(total)}
              </text>
              <Tooltip formatter={(value) => formatCurrency(value as number)} contentStyle={chartTooltipStyle} />
            </PieChart>
          </ResponsiveContainer>
          <ul className="space-y-1 px-4 pb-3">
            {top.slice(0, 5).map((d, i) => (
              <li key={d.name}>
                <button
                  onClick={() => router.push(`/dashboard/transactions?category=${d.name}`)}
                  className="flex w-full items-center gap-2 rounded px-1 py-1 text-left text-[13px] transition-colors hover:bg-hover"
                >
                  <span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: C.palette[i % C.palette.length] }} />
                  <span className="min-w-0 flex-1 truncate">{d.name}</span>
                  <span className="tnum text-muted">{((d.value / total) * 100).toFixed(0)}%</span>
                  <span className="tnum w-24 text-right font-medium">{formatCurrency(d.value)}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </ChartCard>
  )
}
