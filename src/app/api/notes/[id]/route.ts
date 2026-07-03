import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { NextResponse } from "next/server"

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth()
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    const user = await prisma.user.findUnique({ where: { id: session.user.id } })
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    const { id } = await params
    const d = await req.json()

    const existing = await prisma.note.findUnique({ where: { id } })
    if (!existing || existing.organizationId !== user.activeOrgId)
      return NextResponse.json({ error: "Not found" }, { status: 404 })

    return NextResponse.json(await prisma.note.update({ where: { id }, data: d }))
  } catch (e) {
    console.error("note update error:", e)
    return NextResponse.json({ error: "Failed to update" }, { status: 500 })
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth()
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    const user = await prisma.user.findUnique({ where: { id: session.user.id } })
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    const { id } = await params

    const existing = await prisma.note.findUnique({ where: { id } })
    if (!existing || existing.organizationId !== user.activeOrgId)
      return NextResponse.json({ error: "Not found" }, { status: 404 })

    await prisma.note.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (e) {
    console.error("note delete error:", e)
    return NextResponse.json({ error: "Failed to delete" }, { status: 500 })
  }
}
