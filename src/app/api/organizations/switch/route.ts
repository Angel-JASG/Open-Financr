import { NextResponse } from "next/server"
import { withOrg, parseBody } from "@/lib/api"
import { switchOrgSchema } from "@/lib/schemas"
import { prisma } from "@/lib/prisma"

export const POST = withOrg(async ({ userId }, req) => {
  const { orgId } = await parseBody(req, switchOrgSchema)

  const member = await prisma.membership.findUnique({
    where: { userId_organizationId: { userId, organizationId: orgId } },
  })
  if (!member) return NextResponse.json({ error: "No eres miembro" }, { status: 403 })

  await prisma.user.update({ where: { id: userId }, data: { activeOrgId: orgId } })
  return NextResponse.json({ success: true })
})
