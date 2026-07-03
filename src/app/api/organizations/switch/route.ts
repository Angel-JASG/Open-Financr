import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { NextResponse } from "next/server"

export async function POST(req: Request) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { orgId } = await req.json()

  const member = await prisma.membership.findUnique({
    where: { userId_organizationId: { userId: session.user.id, organizationId: orgId } },
  })
  if (!member) return NextResponse.json({ error: "No eres miembro" }, { status: 403 })

  await prisma.user.update({
    where: { id: session.user.id },
    data: { activeOrgId: orgId },
  })

  return NextResponse.json({ success: true })
}
