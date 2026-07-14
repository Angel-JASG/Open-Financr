import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { NextResponse } from "next/server"

export async function POST(req: Request) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { token } = await req.json()
  if (!token) return NextResponse.json({ error: "Token requerido" }, { status: 400 })

  const invitation = await prisma.invitation.findUnique({ where: { token } })
  if (!invitation || new Date(invitation.expiresAt) < new Date()) {
    return NextResponse.json({ error: "Invitación inválida o expirada" }, { status: 400 })
  }

  // Check if user already has membership
  const existing = await prisma.membership.findUnique({
    where: { userId_organizationId: { userId: session.user.id, organizationId: invitation.organizationId } },
  })
  if (existing) {
    await prisma.invitation.delete({ where: { id: invitation.id } })
    return NextResponse.json({ success: true, alreadyMember: true })
  }

  await prisma.$transaction([
    prisma.membership.create({
      data: {
        userId: session.user.id,
        organizationId: invitation.organizationId,
        role: invitation.role,
      },
    }),
    prisma.invitation.delete({ where: { id: invitation.id } }),
  ])

  return NextResponse.json({ success: true })
}
