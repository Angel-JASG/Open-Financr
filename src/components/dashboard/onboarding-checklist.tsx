"use client"

import Link from "next/link"
import { Check } from "lucide-react"
import { CreateAccountDialog } from "@/components/accounts/create-account-dialog"
import { cn } from "@/lib/utils"
import { useT } from "@/components/i18n-provider"

const ctaClass =
  "inline-flex h-7 items-center rounded-md border border-line px-2.5 text-xs font-medium transition-colors hover:bg-hover hover:text-foreground"

export function OnboardingChecklist({
  hasAccounts,
  hasCategories,
  hasTransactions,
}: {
  hasAccounts: boolean
  hasCategories: boolean
  hasTransactions: boolean
}) {
  const t = useT()
  const steps = [
    { done: hasAccounts, title: t("onboarding.step1.title"), desc: t("onboarding.step1.desc"), action: <CreateAccountDialog /> },
    { done: hasCategories, title: t("onboarding.step2.title"), desc: t("onboarding.step2.desc"), action: <Link href="/dashboard/categories" className={ctaClass}>{t("onboarding.step2.cta")}</Link> },
    { done: hasTransactions, title: t("onboarding.step3.title"), desc: t("onboarding.step3.desc"), action: <Link href="/dashboard/transactions" className={ctaClass}>{t("onboarding.step3.cta")}</Link> },
  ]
  const completed = steps.filter((s) => s.done).length
  if (completed === steps.length) return null

  return (
    <section aria-label={t("onboarding.title")} className="rounded-lg border border-line bg-surface p-5 shadow-card">
      <div className="flex items-baseline justify-between">
        <h2 className="text-sm font-semibold tracking-tight">{t("onboarding.title")}</h2>
        <p className="tnum text-xs text-muted">{t("onboarding.progress", { done: completed, total: steps.length })}</p>
      </div>
      <div
        className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted-faint"
        role="progressbar"
        aria-valuenow={completed}
        aria-valuemin={0}
        aria-valuemax={steps.length}
        aria-label={t("onboarding.title")}
      >
        <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${(completed / steps.length) * 100}%` }} />
      </div>
      <ul className="mt-3 divide-y divide-soft">
        {steps.map((s) => (
          <li key={s.title} className="flex items-center gap-3 py-3">
            <span
              aria-hidden
              className={cn(
                "flex h-6 w-6 shrink-0 items-center justify-center rounded-full",
                s.done ? "bg-income-soft text-income" : "border border-line text-muted",
              )}
            >
              {s.done ? <Check className="h-3.5 w-3.5" /> : <span className="h-1.5 w-1.5 rounded-full bg-muted" />}
            </span>
            <div className="min-w-0 flex-1">
              <p className={cn("text-[13.5px] font-medium", s.done && "text-muted line-through")}>{s.title}</p>
              <p className="text-xs text-muted">{s.desc}</p>
            </div>
            {!s.done && <div className="shrink-0">{s.action}</div>}
          </li>
        ))}
      </ul>
    </section>
  )
}
