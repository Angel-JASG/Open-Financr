import { authorize } from "@/lib/authorize"
import { prisma } from "@/lib/prisma"
import { NextResponse } from "next/server"

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await authorize("admin")
    const { id } = await params

    const invitation = await prisma.invitation.findFirst({
      where: { id, organizationId: auth.orgId },
    })
    if (!invitation) return NextResponse.json({ error: "Not found" }, { status: 404 })

    await prisma.invitation.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: e.message === "Unauthorized" ? 401 : 403 })
  }
}
