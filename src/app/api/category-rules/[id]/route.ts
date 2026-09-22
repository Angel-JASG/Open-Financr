import { NextResponse } from "next/server"
import { withOrg } from "@/lib/api"
import { prisma } from "@/lib/prisma"

export const DELETE = withOrg(async ({ orgId }, _req, { id }) => {
  const existing = await prisma.categoryRule.findFirst({ where: { id, organizationId: orgId } })
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 })

  await prisma.categoryRule.delete({ where: { id } })
  return NextResponse.json({ success: true })
})
