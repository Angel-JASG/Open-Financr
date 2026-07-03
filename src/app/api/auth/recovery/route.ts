import { NextResponse } from "next/server"
import { hash } from "bcryptjs"
import { prisma } from "@/lib/prisma"
import { randomBytes } from "crypto"

export async function POST(req: Request) {
  try {
    const { email, code, newPassword } = await req.json()

    const user = await prisma.user.findUnique({
      where: { email },
      include: { recoveryCode: true },
    })
    if (!user || !user.recoveryCode) {
      return NextResponse.json({ error: "Usuario no encontrado o sin código de recuperación" }, { status: 404 })
    }

    if (user.recoveryCode.code !== code.toUpperCase()) {
      return NextResponse.json({ error: "Código inválido" }, { status: 400 })
    }

    const hashed = await hash(newPassword, 12)
    await prisma.user.update({ where: { id: user.id }, data: { password: hashed } })

    return NextResponse.json({ success: true })
  } catch (e) {
    console.error("recovery error:", e)
    return NextResponse.json({ error: "Error al procesar" }, { status: 500 })
  }
}
