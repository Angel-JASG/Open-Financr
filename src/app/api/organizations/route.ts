import { NextResponse } from "next/server"
import { withOrg, parseBody } from "@/lib/api"
import { organizationSchema } from "@/lib/schemas"
import { prisma } from "@/lib/prisma"

export const GET = withOrg(async ({ userId }) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      memberships: {
        include: { organization: { include: { _count: { select: { members: true } } } } },
        orderBy: { joinedAt: "asc" },
      },
      activeOrg: true,
    },
  })
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  return NextResponse.json({
    memberships: user.memberships,
    active: user.activeOrg,
  })
})

export const POST = withOrg(async ({ userId }, req) => {
  const { name, type } = await parseBody(req, organizationSchema)

  const org = await prisma.organization.create({
    data: {
      name,
      type: type || "personal",
      members: { create: { userId, role: "owner" } },
    },
  })

  await prisma.user.update({
    where: { id: userId },
    data: { activeOrgId: org.id },
  })

  return NextResponse.json(org, { status: 201 })
})
