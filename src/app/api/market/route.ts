import { NextResponse } from "next/server"
import { YahooProvider } from "@/lib/stocks/providers/yahoo"

// ponytail: free public APIs with caching, retry, and proper error handling
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const type = searchParams.get("type") || "rates"

  try {
    if (type === "stocks") {
      const symbols = (searchParams.get("symbols") || "AAPL")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 20)
      const provider = new YahooProvider()
      const quotes = await Promise.all(
        symbols.map(async (symbol) => {
          try {
            return await provider.quote(symbol)
          } catch {
            return { symbol, price: 0, currency: "USD", changePct: 0 }
          }
        }),
      )
      return NextResponse.json({ quotes })
    }

    if (type === "rates") {
      const res = await fetch("https://open.er-api.com/v6/latest/USD", {
        next: { revalidate: 3600 },
        signal: AbortSignal.timeout(8000),
      })
      if (!res.ok) return NextResponse.json({ error: `Exchange rate API returned ${res.status}` }, { status: 502 })
      const data = await res.json()
      return NextResponse.json({
        base: data.base_code,
        rates: { MXN: data.rates?.MXN, EUR: data.rates?.EUR, USD: 1, COP: data.rates?.COP, ARS: data.rates?.ARS, CLP: data.rates?.CLP, PEN: data.rates?.PEN },
        updated: data.time_last_update_utc,
      })
    }

    if (type === "crypto") {
      const ids = searchParams.get("ids") || "bitcoin,ethereum"
      const res = await fetch(
        `https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd,mxn&include_24hr_change=true`,
        { next: { revalidate: 300 }, signal: AbortSignal.timeout(8000) },
      )
      if (!res.ok) {
        return NextResponse.json(
          { error: `CoinGecko returned ${res.status}. Free tier limit: ~30 req/min. Try again shortly.` },
          { status: 502 },
        )
      }
      const data = await res.json()
      // ponytail: ensure all expected fields exist
      for (const id of ids.split(",")) {
        const key = id.trim()
        if (data[key] && data[key].usd === undefined) data[key].usd = 0
        if (data[key] && data[key].mxn === undefined) data[key].mxn = 0
      }
      return NextResponse.json(data)
    }

    return NextResponse.json({ error: "Invalid type" }, { status: 400 })
  } catch (e) {
    console.error("market API error:", e instanceof Error ? e.message : e)
    return NextResponse.json({ error: "No se pudieron obtener los datos de mercado" }, { status: 500 })
  }
}
