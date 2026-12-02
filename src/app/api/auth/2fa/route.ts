import { NextResponse } from "next/server"
import QRCode from "qrcode"
import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { encrypt, decrypt } from "@/lib/crypto"
import { generateSecret, verifyTOTP, otpauthUrl } from "@/lib/totp"
import { isTOTPReplay } from "@/lib/totp-guard"
import { parseBody } from "@/lib/api"
import { twoFactorSchema } from "@/lib/schemas"
import { rateLimit } from "@/lib/rate-limit"

async function currentUser() {
  const session = await auth()
  if (!session?.user?.id) return null
  return prisma.user.findUnique({ where: { id: session.user.id } })
}

export async function GET() {
  const user = await currentUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const setupInProgress = !user.twoFactorEnabled && !!user.twoFactorSecret
  return NextResponse.json({
    enabled: user.twoFactorEnabled,
    setupInProgress,
    secret: setupInProgress ? decrypt(user.twoFactorSecret!) : null,
    otpauthUrl: setupInProgress ? otpauthUrl(decrypt(user.twoFactorSecret!), user.email) : null,
  })
}

export async function POST(req: Request) {
  const user = await currentUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const limit = await rateLimit(`2fa:${user.id}`, 10, 10 * 60 * 1000)
  if (!limit.ok) {
    return NextResponse.json({ error: "Demasiados intentos. Intenta más tarde." }, { status: 429, headers: { "Retry-After": String(limit.retryAfter) } })
  }

  const { action, code } = await parseBody(req, twoFactorSchema)

  if (action === "setup") {
    const secret = generateSecret()
    await prisma.user.update({
      where: { id: user.id },
      data: { twoFactorSecret: encrypt(secret), twoFactorEnabled: false },
    })
    return NextResponse.json({
      secret,
      otpauthUrl: otpauthUrl(secret, user.email),
      qrDataUrl: await QRCode.toDataURL(otpauthUrl(secret, user.email)),
    })
  }

  if (action === "confirm" || action === "disable") {
    if (!user.twoFactorSecret || !code) {
      return NextResponse.json({ error: "Código requerido" }, { status: 400 })
    }
    const secret = decrypt(user.twoFactorSecret)
    if (!verifyTOTP(secret, code) || (await isTOTPReplay(user.id, code))) {
      return NextResponse.json({ error: "Código incorrecto" }, { status: 400 })
    }
    if (action === "confirm") {
      await prisma.user.update({
        where: { id: user.id },
        data: { twoFactorEnabled: true, tokenVersion: { increment: 1 } },
      })
      return NextResponse.json({ enabled: true })
    }
    await prisma.user.update({
      where: { id: user.id },
      data: { twoFactorSecret: null, twoFactorEnabled: false, tokenVersion: { increment: 1 } },
    })
    return NextResponse.json({ enabled: false })
  }

  return NextResponse.json({ error: "Acción inválida" }, { status: 400 })
}
