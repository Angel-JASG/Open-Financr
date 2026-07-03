"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts"
import { formatCurrency } from "@/lib/utils"

interface Props {
  data: { month: string; balance: number }[]
}

export function NetWorthChart({ data }: Props) {
  if (data.length < 2) {
    return (
      <Card>
        <CardHeader><CardTitle>Evolución del Patrimonio</CardTitle></CardHeader>
        <CardContent><p className="text-sm text-muted-foreground text-center py-8">Necesitas al menos 2 meses de datos</p></CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader><CardTitle>Evolución del Patrimonio</CardTitle></CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={250}>
          <AreaChart data={data}>
            <defs>
              <linearGradient id="colorBalance" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
            <XAxis dataKey="month" className="text-xs" />
            <YAxis className="text-xs" />
            <Tooltip
              formatter={(value: any) => formatCurrency(value as number)}
              contentStyle={{ borderRadius: "8px", border: "1px solid hsl(var(--border))" }}
            />
            <Area type="monotone" dataKey="balance" name="Patrimonio" stroke="#10b981" fill="url(#colorBalance)" strokeWidth={2} animationBegin={0} animationDuration={1200} />
          </AreaChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}
