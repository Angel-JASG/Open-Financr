import { NextResponse } from "next/server"
import { withOrg } from "@/lib/api"
import { prisma } from "@/lib/prisma"
import { refreshCompany } from "@/lib/stocks/server"

// ponytail: sequential on purpose (free APIs rate-limit). Wire a cron/job to POST it.
export const POST = withOrg(async ({ orgId }) => {
  const companies = await prisma.company.findMany({ where: { organizationId: orgId }, select: { id: true, ticker: true } })
  const results: { ticker: string; ok: boolean; notes?: string[] }[] = []
  for (const c of companies) {
    try {
      const { notes } = await refreshCompany(orgId, c.id)
      results.push({ ticker: c.ticker, ok: true, notes })
    } catch (e) {
      results.push({ ticker: c.ticker, ok: false, notes: [e instanceof Error ? e.message : "error"] })
    }
  }
  return NextResponse.json({ refreshed: results.length, results })
})
