import type { LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"

/** Page top: title + context + right-side actions. Slim, no hero. */
export function PageHeader({
  title,
  description,
  actions,
  className,
}: {
  title: string
  description?: string
  actions?: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn("flex flex-wrap items-start justify-between gap-3", className)}>
      <div className="min-w-0">
        <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
        {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  )
}

/** Section divider header inside a page. */
export function SectionHeader({
  title,
  description,
  action,
  className,
}: {
  title: string
  description?: string
  action?: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn("flex items-baseline justify-between gap-3", className)}>
      <div>
        <h2 className="text-sm font-semibold tracking-tight">{title}</h2>
        {description && <p className="text-[13px] text-muted">{description}</p>}
      </div>
      {action}
    </div>
  )
}

/** Hero metric: context label + big tabular figure + optional sub. */
export function Metric({
  label,
  value,
  sub,
  className,
}: {
  label: string
  value: React.ReactNode
  sub?: React.ReactNode
  className?: string
}) {
  return (
    <div className={className}>
      <p className="text-[13px] text-muted">{label}</p>
      <p className="tnum mt-1 font-display text-[30px] leading-none font-semibold tracking-tight">{value}</p>
      {sub && <div className="mt-1.5 text-[13px] text-muted">{sub}</div>}
    </div>
  )
}

/** Well-designed empty state: icon, human copy, optional action. */
export function EmptyState({
  icon: Icon,
  title,
  hint,
  action,
  className,
}: {
  icon: LucideIcon
  title: string
  hint?: string
  action?: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn("flex flex-col items-center px-6 py-10 text-center", className)}>
      <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted-faint text-muted">
        <Icon className="h-5 w-5" aria-hidden />
      </span>
      <p className="mt-3 text-sm font-medium">{title}</p>
      {hint && <p className="mt-1 max-w-xs text-[13px] text-muted">{hint}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

/** Skeleton block that mirrors final layout. */
export function LoadingBlock({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-md bg-muted-faint", className)} aria-hidden />
}
