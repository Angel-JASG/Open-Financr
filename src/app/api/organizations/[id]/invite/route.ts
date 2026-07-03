import { authorize } from "@/lib/authorize"
import { prisma } from "@/lib/prisma"
import { NextResponse } from "next/server"
import { randomBytes } from "crypto"

export async function POST() {
  try {
    const auth = await authorize("owner")
    const token = randomBytes(16).toString("hex")

    const invitation = await prisma.invitation.create({
      data: {
        email: "pendiente@invitar.com", // placeholder, se actualiza en UI
        token,
        role: "member",
        organizationId: auth.orgId,
        expiresAt: new Date(Date.now() + 7 * 86400000),
      },
    })

    return NextResponse.json({ token: invitation.token, invitationId: invitation.id }, { status: 201 })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: e.message === "Unauthorized" ? 401 : 403 })
  }
}
