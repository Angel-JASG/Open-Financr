import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { NextResponse } from "next/server"
import { randomBytes } from "crypto"

export async function GET() {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const code = await prisma.recoveryCode.findUnique({ where: { userId: session.user.id } })
  return NextResponse.json({ exists: !!code })
}

export async function POST() {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const newCode = randomBytes(4).toString("hex").toUpperCase().slice(0, 8)

  await prisma.recoveryCode.deleteMany({ where: { userId: session.user.id } })
  await prisma.recoveryCode.create({
    data: { userId: session.user.id, code: newCode },
  })

  return NextResponse.json({ code: newCode })
}
