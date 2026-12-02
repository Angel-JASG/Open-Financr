import { NextResponse } from "next/server"
import { hash, compare } from "bcryptjs"
import { prisma } from "@/lib/prisma"
import { parseBody, handleApiError } from "@/lib/api"
import { recoverySchema } from "@/lib/schemas"
import { rateLimit, clientIp } from "@/lib/rate-limit"

export async function POST(req: Request) {
  const limit = await rateLimit(`recovery:${clientIp(req)}`, 5, 60 * 60 * 1000)
  if (!limit.ok) {
    return NextResponse.json({ error: "Demasiados intentos. Intenta más tarde." }, { status: 429, headers: { "Retry-After": String(limit.retryAfter) } })
  }
  try {
    const { email, code, newPassword } = await parseBody(req, recoverySchema)

    const user = await prisma.user.findFirst({
      where: { email: { equals: email, mode: "insensitive" } },
      include: { recoveryCode: true },
    })
    if (!user || !user.recoveryCode) {
      return NextResponse.json({ error: "Usuario no encontrado o sin código de recuperación" }, { status: 404 })
    }

    const valid = await compare(code.trim().toUpperCase(), user.recoveryCode.code).catch(() => false)
    if (!valid) return NextResponse.json({ error: "Código inválido" }, { status: 400 })

    const hashed = await hash(newPassword, 12)
    // Single-use: rotate the code as part of the same operation.
    await prisma.$transaction([
      prisma.user.update({ where: { id: user.id }, data: { password: hashed, tokenVersion: { increment: 1 } } }),
      prisma.recoveryCode.delete({ where: { userId: user.id } }),
    ])

    return NextResponse.json({ success: true })
  } catch (e) {
    return handleApiError(e)
  }
}
