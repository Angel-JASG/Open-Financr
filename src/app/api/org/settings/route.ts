import { NextResponse } from "next/server"
import { withOrg, parseBody } from "@/lib/api"
import { orgSettingsSchema } from "@/lib/schemas"
import { prisma } from "@/lib/prisma"

export const PUT = withOrg(async ({ orgId }, req) => {
  const data = await parseBody(req, orgSettingsSchema)
  await prisma.organization.update({ where: { id: orgId }, data })
  return NextResponse.json({ success: true })
})
