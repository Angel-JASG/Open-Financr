import { NextResponse } from "next/server"
import { parseBody, handleApiError } from "@/lib/api"
import { tokenSchema } from "@/lib/schemas"
import { prisma } from "@/lib/prisma"

export async function POST(req: Request) {
  try {
    const { token } = await parseBody(req, tokenSchema)

    const invitation = await prisma.invitation.findUnique({ where: { token } })
    if (!invitation || new Date(invitation.expiresAt) < new Date()) {
      return NextResponse.json({ error: "Invitación inválida o expirada" }, { status: 400 })
    }

    return NextResponse.json({
      organizationId: invitation.organizationId,
      role: invitation.role,
    })
  } catch (e) {
    return handleApiError(e)
  }
}
