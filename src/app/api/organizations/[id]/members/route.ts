import { authorize } from "@/lib/authorize"
import { prisma } from "@/lib/prisma"
import { NextResponse } from "next/server"

export async function GET() {
  try {
    const auth = await authorize()
    const members = await prisma.membership.findMany({
      where: { organizationId: auth.orgId },
      include: { user: { select: { id: true, name: true, email: true, image: true } } },
    })
    return NextResponse.json(members.map((m) => ({ id: m.id, role: m.role, joinedAt: m.joinedAt, user: m.user })))
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: e.message === "Unauthorized" ? 401 : 403 })
  }
}

export async function PUT(req: Request) {
  try {
    const auth = await authorize("owner")
    const { memberId, role } = await req.json()
    if (!["admin", "member"].includes(role)) return NextResponse.json({ error: "Invalid role" }, { status: 400 })

    await prisma.membership.update({ where: { id: memberId }, data: { role } })
    return NextResponse.json({ success: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: e.message === "Unauthorized" ? 401 : 403 })
  }
}

export async function DELETE(req: Request) {
  try {
    const auth = await authorize("owner")
    const { searchParams } = new URL(req.url)
    const memberId = searchParams.get("id")
    if (!memberId) return NextResponse.json({ error: "Missing id" }, { status: 400 })

    const member = await prisma.membership.findUnique({ where: { id: memberId } })
    if (!member || member.organizationId !== auth.orgId) return NextResponse.json({ error: "Not found" }, { status: 404 })
    if (member.role === "owner") return NextResponse.json({ error: "No puedes remover al owner" }, { status: 400 })

    await prisma.membership.delete({ where: { id: memberId } })
    return NextResponse.json({ success: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: e.message === "Unauthorized" ? 401 : 403 })
  }
}
