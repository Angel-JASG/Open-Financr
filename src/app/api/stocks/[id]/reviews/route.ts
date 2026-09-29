import { NextResponse } from "next/server"
import { withOrg, parseBody, HttpError } from "@/lib/api"
import { companyReviewSchema } from "@/lib/schemas"
import { prisma } from "@/lib/prisma"
import { serialize } from "@/lib/serialize"

export const POST = withOrg(async ({ orgId }, req, { id }) => {
  const company = await prisma.company.findFirst({ where: { id, organizationId: orgId }, select: { id: true } })
  if (!company) throw new HttpError(404, "Empresa no encontrada")
  const data = await parseBody(req, companyReviewSchema)
  const review = await prisma.companyReview.create({
    data: { ...data, action: data.action ?? "hold", companyId: id, organizationId: orgId },
  })
  return NextResponse.json(serialize(review), { status: 201 })
})
