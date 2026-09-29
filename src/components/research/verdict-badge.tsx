"use client"

import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { useT } from "@/components/i18n-provider"
import type { MessageKey } from "@/lib/i18n"
import type { Verdict } from "@/lib/stocks/types"

const styles: Record<Verdict, string> = {
  comprar: "bg-income-soft text-income",
  vigilar: "bg-warning-soft text-warning",
  descartar: "bg-danger-soft text-danger",
  sin_datos: "bg-muted-faint text-muted",
}

export function VerdictBadge({ verdict, className }: { verdict: Verdict; className?: string }) {
  const t = useT()
  return (
    <Badge className={cn("border-0", styles[verdict], className)}>
      {t(`research.verdict.${verdict}` as MessageKey)}
    </Badge>
  )
}
