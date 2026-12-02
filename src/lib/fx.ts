// ponytail: rates from the free open.er-api (USD base), cached 1h by Next's
// fetch cache. Unknown currencies are reported instead of silently converted
// 1:1, so callers can warn the user.

export type Conversion = { value: number; missingRate: boolean }

export async function getRates(): Promise<Record<string, number>> {
  try {
    const res = await fetch("https://open.er-api.com/v6/latest/USD", {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(5000),
    })
    if (!res.ok) return { USD: 1 }
    const data = await res.json()
    return { ...(data.rates ?? {}), USD: 1 }
  } catch {
    return { USD: 1 }
  }
}

/** Convert an amount and report whether a rate was missing. */
export function convertDetailed(
  amount: number,
  from: string,
  to: string,
  rates: Record<string, number>,
): Conversion {
  if (!amount || from === to) return { value: amount, missingRate: false }

  const rFrom = rates[from]
  const rTo = rates[to]
  if (!rFrom || !rTo) return { value: amount, missingRate: true }

  return { value: (amount / rFrom) * rTo, missingRate: false }
}

/** Convert an amount between currencies using USD-based rates. */
export function convert(amount: number, from: string, to: string, rates: Record<string, number>): number {
  return convertDetailed(amount, from, to, rates).value
}

/** Currencies in the list that have no rate. Callers may also drop the base. */
export function missingRateCurrencies(
  rates: Record<string, number>,
  currencies: (string | null | undefined)[],
): string[] {
  return [...new Set(currencies.filter((c): c is string => !!c))].filter((c) => !rates[c])
}
