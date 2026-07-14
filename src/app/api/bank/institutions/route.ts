import { NextResponse } from "next/server"
import { AVAILABLE_PROVIDERS, getBankProvider } from "@/lib/bank"

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const provider = searchParams.get("provider")
  const country = searchParams.get("country")

  if (!provider) {
    return NextResponse.json(AVAILABLE_PROVIDERS)
  }

  try {
    const p = getBankProvider(provider)
    if (!p.getInstitutions) return NextResponse.json([])
    const institutions = await p.getInstitutions()
    if (country) {
      return NextResponse.json(institutions.filter((i) => i.country === country || i.country === "*"))
    }
    return NextResponse.json(institutions)
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 502 })
  }
}
