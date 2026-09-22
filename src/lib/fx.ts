// ponytail: rates from the free open.er-api (USD base), cached 1h by Next's
// fetch cache. Unknown currencies fall back to 1:1 so totals never break.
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

/** Convert an amount between currencies using USD-based rates. */
export function convert(amount: number, from: string, to: string, rates: Record<string, number>): number {
  if (!amount || from === to) return amount
  const rFrom = rates[from]
  const rTo = rates[to]
  if (!rFrom || !rTo) return amount
  return (amount / rFrom) * rTo
}
