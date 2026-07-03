import { prisma } from "@/lib/prisma"
import { NextResponse } from "next/server"

export async function POST(req: Request) {
  try {
    const { token } = await req.json()

    const invitation = await prisma.invitation.findUnique({ where: { token } })
    if (!invitation || new Date(invitation.expiresAt) < new Date()) {
      return NextResponse.json({ error: "Invitación inválida o expirada" }, { status: 400 })
    }

    return NextResponse.json({
      organizationId: invitation.organizationId,
      role: invitation.role,
    })
  } catch {
    return NextResponse.json({ error: "Error" }, { status: 500 })
  }
}
