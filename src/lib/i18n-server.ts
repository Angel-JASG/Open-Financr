import { cookies } from "next/headers"
import { defaultLocale, isLocale, translate, LOCALE_COOKIE, type Locale, type MessageKey } from "./i18n"

export type T = (key: MessageKey, vars?: Record<string, string | number>) => string

export async function getLocale(): Promise<Locale> {
  const store = await cookies()
  const value = store.get(LOCALE_COOKIE)?.value
  return isLocale(value) ? value : defaultLocale
}

export async function getT(): Promise<T> {
  const locale = await getLocale()
  return (key, vars) => translate(locale, key, vars)
}
