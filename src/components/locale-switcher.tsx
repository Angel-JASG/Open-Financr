"use client"

import { useRouter } from "next/navigation"
import { LOCALE_COOKIE, locales } from "@/lib/i18n"
import { useLocale, useT } from "./i18n-provider"

export function LocaleSwitcher() {
  const locale = useLocale()
  const t = useT()
  const router = useRouter()

  function change(next: string) {
    document.cookie = `${LOCALE_COOKIE}=${next};path=/;max-age=31536000;samesite=lax`
    router.refresh()
  }

  return (
    <select
      value={locale}
      onChange={(e) => change(e.target.value)}
      aria-label={t("nav.language")}
      className="h-8 rounded-md border border-line bg-surface px-1.5 text-xs text-muted transition-colors hover:bg-hover hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/30 focus-visible:outline-none"
    >
      {locales.map((l) => (
        <option key={l} value={l}>{l.toUpperCase()}</option>
      ))}
    </select>
  )
}
