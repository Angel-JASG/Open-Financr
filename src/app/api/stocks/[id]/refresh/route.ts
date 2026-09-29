import { NextResponse } from "next/server"
import { withOrg, HttpError } from "@/lib/api"
import { prisma } from "@/lib/prisma"
import { serialize } from "@/lib/serialize"
import { analysisFor } from "@/lib/stocks/report"
import { refreshCompany } from "@/lib/stocks/server"

const include = { financials: { orderBy: { year: "asc" } }, env: true, sentiment: true, thesis: true } as const

export const POST = withOrg(async ({ orgId, userId }, _req, { id }) => {
  const owned = await prisma.company.findFirst({ where: { id, organizationId: orgId }, select: { id: true, ticker: true } })
  if (!owned) throw new HttpError(404, "Empresa no encontrada")

  const { notes } = await refreshCompany(orgId, id)
  const company = await prisma.company.findUniqueOrThrow({ where: { id }, include })
  const analysis = analysisFor(company)

  if (analysis.verdict === "descartar" || analysis.gates.includes("debt_over_4")) {
    const since = new Date(Date.now() - 24 * 3600 * 1000)
    const existing = await prisma.notification.findFirst({
      where: { userId, link: `/dashboard/research/${id}`, createdAt: { gte: since } },
    })
    if (!existing) {
      await prisma.notification.create({
        data: {
          userId,
          title: `${owned.ticker}: revisar tesis`,
          message: analysis.gates.length ? `Señales: ${analysis.gates.join(", ")}` : "El score cayó a descartar",
          type: "warning",
          link: `/dashboard/research/${id}`,
        },
      })
    }
  }

  return NextResponse.json(serialize({ ...company, analysis, notes }))
})
