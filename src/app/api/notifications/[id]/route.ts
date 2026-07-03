import { prisma } from "@/lib/prisma"
import { NextResponse } from "next/server"

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const d = await req.json()
  return NextResponse.json(await prisma.notification.update({ where: { id }, data: d }))
}
