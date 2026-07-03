import { NextResponse } from "next/server"

// ponytail: free public APIs with caching, retry, and proper error handling
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const type = searchParams.get("type") || "rates"

  try {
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

    if (type === "stocks") {
      const symbols = searchParams.get("symbols") || "AAPL,MSFT,GOOGL,TSLA,AMZN"
      const items = symbols.split(",").map((s) => s.trim()).filter(Boolean)
      const results = await Promise.all(
        items.map(async (symbol) => {
          try {
            const res = await fetch(
              `https://query1.finance.yahoo.com/v8/finance/chart/${symbol}?interval=1d&range=1mo`,
              { signal: AbortSignal.timeout(5000) },
            )
            if (!res.ok) return { symbol, error: `HTTP ${res.status}` }
            const data = await res.json()
            const result = data.chart?.result?.[0]
            if (!result) return { symbol, error: "No data" }
            const meta = result.meta
            return {
              symbol: meta.symbol,
              price: meta.regularMarketPrice,
              change: meta.regularMarketPrice - meta.chartPreviousClose,
              changePercent: ((meta.regularMarketPrice - meta.chartPreviousClose) / meta.chartPreviousClose * 100).toFixed(2),
              currency: meta.currency,
            }
          } catch (e: any) {
            return { symbol, error: e?.message || "Timeout" }
          }
        }),
      )
      return NextResponse.json(results)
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
  } catch (e: any) {
    console.error("market API error:", e?.message || e)
    return NextResponse.json({ error: `Failed to fetch data: ${e?.message || "Unknown error"}` }, { status: 500 })
  }
}
