import { NextResponse } from "next/server"
import { withOrg } from "@/lib/api"
import { prisma } from "@/lib/prisma"

export const DELETE = withOrg(async ({ orgId }, _req, { id }) => {
  const invitation = await prisma.invitation.findFirst({ where: { id, organizationId: orgId } })
  if (!invitation) return NextResponse.json({ error: "Not found" }, { status: 404 })

  await prisma.invitation.delete({ where: { id } })
  return NextResponse.json({ success: true })
}, "admin")
