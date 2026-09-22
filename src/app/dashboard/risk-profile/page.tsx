"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { PageHeader } from "@/components/finance/primitives"
import { useT } from "@/components/i18n-provider"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

const QUESTIONS = [
  { q: "risk.q1", opts: ["risk.q1.o1", "risk.q1.o2", "risk.q1.o3", "risk.q1.o4"] },
  { q: "risk.q2", opts: ["risk.q2.o1", "risk.q2.o2", "risk.q2.o3", "risk.q2.o4"] },
  { q: "risk.q3", opts: ["risk.q3.o1", "risk.q3.o2", "risk.q3.o3", "risk.q3.o4"] },
  { q: "risk.q4", opts: ["risk.q4.o1", "risk.q4.o2", "risk.q4.o3", "risk.q4.o4"] },
  { q: "risk.q5", opts: ["risk.q5.o1", "risk.q5.o2", "risk.q5.o3", "risk.q5.o4"] },
] as const

const PROFILE_KEYS = {
  conservative: { label: "risk.profile.conservative", rec: "risk.rec.conservative" },
  moderate: { label: "risk.profile.moderate", rec: "risk.rec.moderate" },
  aggressive: { label: "risk.profile.aggressive", rec: "risk.rec.aggressive" },
} as const

export default function RiskProfilePage() {
  const router = useRouter()
  const t = useT()
  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState<number[]>([0, 0, 0, 0, 0])
  const [saving, setSaving] = useState(false)

  function answer(val: number) {
    const next = [...answers]
    next[step] = val
    setAnswers(next)
    if (step < QUESTIONS.length - 1) setStep(step + 1)
  }

  const total = answers.reduce((s, v) => s + v, 0)
  const max = (QUESTIONS.length - 1) * 3
  const score = Math.round((total / max) * 100)

  const profile = score <= 35 ? "conservative" : score <= 65 ? "moderate" : "aggressive"
  const profileLabel = t(PROFILE_KEYS[profile].label)
  const recommendation = t(PROFILE_KEYS[profile].rec)

  async function saveProfile() {
    setSaving(true)
    const res = await fetch("/api/org/settings", {
      method: "PUT",
      body: JSON.stringify({ riskProfile: profile }),
      headers: { "Content-Type": "application/json" },
    })
    setSaving(false)
    if (res.ok) { toast.success(t("risk.saved", { profile: profileLabel })); router.refresh() }
    else toast.error(t("risk.error"))
  }

  if (step < QUESTIONS.length - 1 || answers[step] === 0) {
    const current = QUESTIONS[step]
    return (
      <div className="animate-rise mx-auto max-w-xl space-y-4 py-4">
        <PageHeader
          title={t("risk.title")}
          description={t("risk.question", { n: step + 1, total: QUESTIONS.length })}
        />
        <div className="h-1.5 w-full rounded-full bg-muted-faint" role="progressbar" aria-valuenow={step + 1} aria-valuemin={1} aria-valuemax={QUESTIONS.length} aria-label={t("risk.progressAria")}>
          <div className="h-1.5 rounded-full bg-primary transition-all" style={{ width: `${((step + 1) / QUESTIONS.length) * 100}%` }} />
        </div>
        <section aria-label={t(current.q)} className="rounded-lg border border-line bg-surface p-4 shadow-card">
          <h2 className="text-[15px] font-semibold tracking-tight">{t(current.q)}</h2>
          <div className="mt-3 grid gap-2" role="group" aria-label={t("risk.optionsAria")}>
            {current.opts.map((opt, i) => (
              <button
                key={i}
                type="button"
                onClick={() => answer(i)}
                className="rounded-md border border-line bg-surface px-3 py-2.5 text-left text-sm transition-colors hover:border-muted hover:bg-hover"
              >
                {t(opt)}
              </button>
            ))}
          </div>
        </section>
      </div>
    )
  }

  return (
    <div className="animate-rise mx-auto max-w-xl space-y-4 py-4">
      <PageHeader
        title={t("risk.resultTitle", { profile: profileLabel })}
        description={t("risk.resultDesc")}
        actions={
          <Badge className={cn(
            "border-0",
            profile === "conservative" && "bg-info-soft text-info",
            profile === "moderate" && "bg-primary-soft text-primary",
            profile === "aggressive" && "bg-warning-soft text-warning",
          )}>
            <span className="tnum">{score}/100</span>
          </Badge>
        }
      />
      <section aria-label={t("risk.recommendationAria")} className="rounded-lg border border-line bg-surface p-4 shadow-card">
        <h2 className="text-sm font-semibold tracking-tight">{t("risk.recommendation")}</h2>
        <p className="mt-1.5 text-sm leading-relaxed text-muted">{recommendation}</p>
      </section>
      <div className="flex gap-2">
        <Button onClick={saveProfile} disabled={saving} className="flex-1">{saving ? t("risk.saving") : t("risk.save")}</Button>
        <Button variant="outline" onClick={() => { setStep(0); setAnswers([0, 0, 0, 0, 0]) }}>{t("risk.reset")}</Button>
      </div>
    </div>
  )
}
