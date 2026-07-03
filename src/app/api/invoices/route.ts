import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { NextResponse } from "next/server"

export async function GET() {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const user = await prisma.user.findUnique({ where: { id: session.user.id } })
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  return NextResponse.json(await prisma.invoice.findMany({
    where: { organizationId: user.activeOrgId },
    include: { client: true },
    orderBy: { issuedAt: "desc" },
  }))
}

export async function POST(req: Request) {
  try {
    const session = await auth()
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    const user = await prisma.user.findUnique({ where: { id: session.user.id } })
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    const d = await req.json()

    const folio = `F${Date.now().toString(36).toUpperCase()}`
    const iva = d.type === "income" ? Number(d.subtotal) * 0.16 : 0
    const total = Number(d.subtotal) + iva

    const invoice = await prisma.invoice.create({
      data: {
        ...d, folio, iva, total, organizationId: user.activeOrgId,
        issuedAt: new Date(d.issuedAt || Date.now()),
        dueAt: d.dueAt ? new Date(d.dueAt) : undefined,
      },
      include: { client: true },
    })
    return NextResponse.json(invoice, { status: 201 })
  } catch (e) {
    console.error("invoice create error:", e)
    return NextResponse.json({ error: "Error" }, { status: 500 })
  }
}
