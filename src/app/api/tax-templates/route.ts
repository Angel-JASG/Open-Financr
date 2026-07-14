import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { NextResponse } from "next/server"

export async function GET() {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const user = await prisma.user.findUnique({ where: { id: session.user.id } })
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const templates = await prisma.taxTemplate.findMany({
    where: { organizationId: user.activeOrgId },
    orderBy: { createdAt: "desc" },
  })
  return NextResponse.json(templates)
}

export async function POST(req: Request) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const user = await prisma.user.findUnique({ where: { id: session.user.id } })
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const data = await req.json()
  const template = await prisma.taxTemplate.create({
    data: {
      name: data.name,
      country: data.country,
      config: data.config,
      isDefault: data.isDefault || false,
      organizationId: user.activeOrgId,
    },
  })
  return NextResponse.json(template, { status: 201 })
}
