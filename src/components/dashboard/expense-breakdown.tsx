"use client"

import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from "recharts"
import { formatCurrency } from "@/lib/utils"

const COLORS = ["#10b981", "#3b82f6", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899", "#06b6d4", "#f97316"]

interface Props {
  data: { name: string; value: number }[]
  className?: string
}

export function ExpenseBreakdown({ data, className }: Props) {
  const router = useRouter()
  const total = data.reduce((s, d) => s + d.value, 0)

  if (data.length === 0) {
    return (
      <Card className={className}>
        <CardHeader><CardTitle>Gastos por categoría</CardTitle></CardHeader>
        <CardContent><p className="text-sm text-muted-foreground text-center py-8">Sin datos de gastos aún</p></CardContent>
      </Card>
    )
  }

  return (
    <Card className={className}>
      <CardHeader><CardTitle>Gastos por categoría</CardTitle></CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={65}
              outerRadius={100}
              dataKey="value"
              label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}
              onClick={(entry) => router.push(`/dashboard/transactions?category=${entry.name}`)}
              className="cursor-pointer"
            >
              {data.map((_, i) => (
                <Cell key={i} fill={COLORS[i % COLORS.length]} />
              ))}
            </Pie>
            <text x="50%" y="45%" textAnchor="middle" dominantBaseline="middle" className="text-xs fill-muted-foreground">
              Total gastos
            </text>
            <text x="50%" y="55%" textAnchor="middle" dominantBaseline="middle" className="text-sm font-bold fill-foreground">
              {formatCurrency(total)}
            </text>
            <Tooltip formatter={(value: any) => formatCurrency(value as number)}
              contentStyle={{ borderRadius: "8px", border: "1px solid hsl(var(--border))" }}
            />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}
