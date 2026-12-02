"use client"

import { createContext, useCallback, useContext } from "react"
import { defaultLocale, translate, type Locale, type MessageKey } from "@/lib/i18n"

const LocaleContext = createContext<Locale>(defaultLocale)

export function LocaleProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>
}

export function useLocale() {
  return useContext(LocaleContext)
}

export type T = (key: MessageKey, vars?: Record<string, string | number>) => string

export function useT(): T {
  const locale = useLocale()
  return useCallback((key, vars) => translate(locale, key, vars), [locale])
}
