import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { NextResponse } from "next/server"

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth()
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    const user = await prisma.user.findUnique({ where: { id: session.user.id } })
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    const { id } = await params

    const existing = await prisma.budget.findUnique({ where: { id } })
    if (!existing || existing.organizationId !== user.activeOrgId)
      return NextResponse.json({ error: "Not found" }, { status: 404 })

    await prisma.budget.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (e) {
    console.error("budget delete error:", e)
    return NextResponse.json({ error: "Failed to delete" }, { status: 500 })
  }
}
