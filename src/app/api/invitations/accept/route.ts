import { NextResponse } from "next/server"
import { withOrg, parseBody } from "@/lib/api"
import { tokenSchema } from "@/lib/schemas"
import { prisma } from "@/lib/prisma"

export const POST = withOrg(async ({ userId }, req) => {
  const { token } = await parseBody(req, tokenSchema)

  const invitation = await prisma.invitation.findUnique({ where: { token } })
  if (!invitation || new Date(invitation.expiresAt) < new Date()) {
    return NextResponse.json({ error: "Invitación inválida o expirada" }, { status: 400 })
  }

  // The invitation is bound to the email it was created for.
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { email: true } })
  if (!user || user.email.toLowerCase() !== invitation.email.toLowerCase()) {
    return NextResponse.json({ error: "Esta invitación es para otro correo" }, { status: 403 })
  }

  const existing = await prisma.membership.findUnique({
    where: { userId_organizationId: { userId, organizationId: invitation.organizationId } },
  })
  if (existing) {
    await prisma.invitation.delete({ where: { id: invitation.id } })
    return NextResponse.json({ success: true, alreadyMember: true })
  }

  await prisma.$transaction([
    prisma.membership.create({
      data: { userId, organizationId: invitation.organizationId, role: invitation.role },
    }),
    prisma.invitation.delete({ where: { id: invitation.id } }),
  ])

  return NextResponse.json({ success: true })
})
