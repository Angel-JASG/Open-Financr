import { authorize } from "@/lib/authorize"
import { prisma } from "@/lib/prisma"
import { NextResponse } from "next/server"
import { randomBytes } from "crypto"

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await authorize("admin")
    const { id } = await params
    if (auth.orgId !== id) return NextResponse.json({ error: "Forbidden" }, { status: 403 })

    const { email, role } = await req.json()
    if (!email) return NextResponse.json({ error: "Email requerido" }, { status: 400 })

    const token = randomBytes(16).toString("hex")

    const invitation = await prisma.invitation.create({
      data: {
        email: email.toLowerCase().trim(),
        token,
        role: role || "member",
        organizationId: auth.orgId,
        expiresAt: new Date(Date.now() + 7 * 86400000),
      },
    })

    return NextResponse.json({ token: invitation.token, invitationId: invitation.id }, { status: 201 })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: e.message === "Unauthorized" ? 401 : 403 })
  }
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await authorize("admin")
    const { id } = await params
    if (auth.orgId !== id) return NextResponse.json({ error: "Forbidden" }, { status: 403 })

    const invitations = await prisma.invitation.findMany({
      where: { organizationId: auth.orgId, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: "desc" },
    })
    return NextResponse.json(invitations)
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: e.message === "Unauthorized" ? 401 : 403 })
  }
}
