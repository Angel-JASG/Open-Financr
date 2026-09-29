"use client"

import { Badge } from "@/components/ui/badge"
import { Metric } from "@/components/finance/primitives"
import { CurrencyDisplay } from "@/components/finance/currency-display"
import { VerdictBadge } from "@/components/research/verdict-badge"
import { ScoreRadar } from "@/components/research/score-radar"
import { useT } from "@/components/i18n-provider"
import type { CompanyRow } from "@/lib/stocks/types"

export function CompanyOverview({ company }: { company: CompanyRow }) {
  const t = useT()
  const a = company.analysis
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <section className="rounded-lg border border-line bg-surface p-5 shadow-card lg:col-span-2">
        <div className="grid grid-cols-2 gap-5 sm:grid-cols-4">
          <Metric label={t("research.detail.score")} value={a.score ?? "—"} sub={<div className="mt-1"><VerdictBadge verdict={a.verdict} /></div>} />
          <Metric label={t("research.detail.price")} value={company.price == null ? "—" : <CurrencyDisplay value={company.price} currency={company.currency} />} />
          <Metric label={t("research.detail.pe")} value={company.peRatio == null ? "—" : company.peRatio.toFixed(1)} />
          <Metric label={t("research.detail.pfcf")} value={company.priceToFcf == null ? "—" : company.priceToFcf.toFixed(1)} />
        </div>
        <div className="mt-5 border-t border-soft pt-3">
          <p className="text-[13px] text-muted">{t("research.detail.gates")}</p>
          {a.gates.length ? (
            <ul className="mt-1.5 flex flex-wrap gap-1.5">
              {a.gates.map((g) => (
                <li key={g}>
                  <Badge className="border-0 bg-warning-soft text-warning">{g}</Badge>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1 text-sm text-muted">{t("research.detail.noGates")}</p>
          )}
        </div>
      </section>
      <section aria-label={t("research.detail.radar")} className="rounded-lg border border-line bg-surface p-4 shadow-card">
        <h3 className="text-sm font-semibold tracking-tight">{t("research.detail.radar")}</h3>
        <ScoreRadar dimensions={a.dimensions} />
      </section>
    </div>
  )
}
