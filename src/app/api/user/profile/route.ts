import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { NextResponse } from "next/server"

export async function PUT(req: Request) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { name, image } = await req.json()
  await prisma.user.update({
    where: { id: session.user.id },
    data: { name, image },
  })
  return NextResponse.json({ success: true })
}
