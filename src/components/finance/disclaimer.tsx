"use client"

import { Info } from "lucide-react"
import { useT } from "@/components/i18n-provider"
import type { MessageKey } from "@/lib/i18n"

/** Persistent legal notice. Keep it visible wherever the app interprets money. */
export function Disclaimer({ textKey }: { textKey: MessageKey }) {
  const t = useT()
  return (
    <p
      role="note"
      className="flex items-start gap-2 rounded-lg border border-line bg-surface p-3 text-xs leading-relaxed text-muted"
    >
      <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <span>{t(textKey)}</span>
    </p>
  )
}
