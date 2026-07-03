import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { NextResponse } from "next/server"

export async function GET() {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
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
}

export async function POST(req: Request) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { name, type } = await req.json()

  const org = await prisma.organization.create({
    data: {
      name,
      type: type || "personal",
      members: {
        create: {
          userId: session.user.id,
          role: "owner",
        },
      },
    },
  })

  await prisma.user.update({
    where: { id: session.user.id },
    data: { activeOrgId: org.id },
  })

  return NextResponse.json(org, { status: 201 })
}
