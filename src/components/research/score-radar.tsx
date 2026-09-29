"use client"

import { Radar, RadarChart, PolarGrid, PolarAngleAxis, ResponsiveContainer } from "recharts"
import { useT } from "@/components/i18n-provider"
import type { MessageKey } from "@/lib/i18n"
import type { StockDimensions } from "@/lib/stocks/score"

const DIMS: [keyof StockDimensions, MessageKey][] = [
  ["profitability", "research.dim.profitability"],
  ["health", "research.dim.health"],
  ["moat", "research.dim.moat"],
  ["valuation", "research.dim.valuation"],
  ["sentiment", "research.dim.sentiment"],
]

export function ScoreRadar({ dimensions }: { dimensions: StockDimensions }) {
  const t = useT()
  const data = DIMS.map(([key, label]) => ({ dim: t(label), value: dimensions[key] ?? 0 }))
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart data={data} outerRadius="72%">
          <PolarGrid stroke="var(--line-soft)" />
          <PolarAngleAxis dataKey="dim" tick={{ fontSize: 11, fill: "var(--muted)" }} />
          <Radar dataKey="value" stroke="var(--primary)" fill="var(--primary)" fillOpacity={0.25} />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  )
}
