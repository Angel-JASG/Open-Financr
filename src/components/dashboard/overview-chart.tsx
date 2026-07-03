"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { AreaChart, Area, BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts"
import { formatCurrency } from "@/lib/utils"
import { TrendingUp, BarChart3 } from "lucide-react"
import { Button } from "@/components/ui/button"

interface Props {
  data: { month: string; ingresos: number; gastos: number }[]
  className?: string
}

export function OverviewChart({ data, className }: Props) {
  const [chartType, setChartType] = useState<"bar" | "line">("bar")
  const [range, setRange] = useState("all")

  const ranges = { "3m": 3, "6m": 6, "1a": 12, all: Infinity }
  const filtered = range === "all" ? data : data.slice(-ranges[range as keyof typeof ranges])

  return (
    <Card className={className}>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle>Ingresos vs Gastos</CardTitle>
        <div className="flex items-center gap-2">
          <Tabs value={range} onValueChange={setRange} className="hidden sm:block">
            <TabsList className="h-7">
              <TabsTrigger value="3m" className="text-xs px-2">3M</TabsTrigger>
              <TabsTrigger value="6m" className="text-xs px-2">6M</TabsTrigger>
              <TabsTrigger value="1a" className="text-xs px-2">1A</TabsTrigger>
              <TabsTrigger value="all" className="text-xs px-2">Todo</TabsTrigger>
            </TabsList>
          </Tabs>
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setChartType(chartType === "bar" ? "line" : "bar")}>
            {chartType === "bar" ? <BarChart3 className="h-4 w-4" /> : <TrendingUp className="h-4 w-4" />}
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          {chartType === "bar" ? (
            <BarChart data={filtered}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis dataKey="month" className="text-xs" />
              <YAxis className="text-xs" />
              <Tooltip
                formatter={(value: any) => formatCurrency(value as number)}
                contentStyle={{ borderRadius: "8px", border: "1px solid hsl(var(--border))" }}
              />
              <Legend />
              <Bar dataKey="ingresos" name="Ingresos" fill="#10b981" radius={[4, 4, 0, 0]} animationBegin={0} animationDuration={800} />
              <Bar dataKey="gastos" name="Gastos" fill="#ef4444" radius={[4, 4, 0, 0]} animationBegin={200} animationDuration={800} />
            </BarChart>
          ) : (
            <LineChart data={filtered}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis dataKey="month" className="text-xs" />
              <YAxis className="text-xs" />
              <Tooltip
                formatter={(value: any) => formatCurrency(value as number)}
                contentStyle={{ borderRadius: "8px", border: "1px solid hsl(var(--border))" }}
              />
              <Legend />
              <Line type="monotone" dataKey="ingresos" name="Ingresos" stroke="#10b981" strokeWidth={2} dot={{ r: 3 }} animationBegin={0} animationDuration={1000} />
              <Line type="monotone" dataKey="gastos" name="Gastos" stroke="#ef4444" strokeWidth={2} dot={{ r: 3 }} animationBegin={300} animationDuration={1000} />
            </LineChart>
          )}
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}
