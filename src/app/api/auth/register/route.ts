import { prisma } from "@/lib/prisma"
import { hash } from "bcryptjs"
import { NextResponse } from "next/server"
import { randomBytes } from "crypto"
import { parseBody, handleApiError } from "@/lib/api"
import { registerSchema } from "@/lib/schemas"
import { rateLimit, clientIp } from "@/lib/rate-limit"

export async function POST(req: Request) {
  const limit = await rateLimit(`register:${clientIp(req)}`, 5, 60 * 60 * 1000)
  if (!limit.ok) {
    return NextResponse.json({ error: "Demasiados intentos. Intenta más tarde." }, { status: 429, headers: { "Retry-After": String(limit.retryAfter) } })
  }
  try {
    const { name, email, password, profileType } = await parseBody(req, registerSchema)
    const existing = await prisma.user.findUnique({ where: { email } })
    if (existing) return NextResponse.json({ error: "Email ya registrado" }, { status: 400 })

    const hashedPwd = await hash(password, 12)
    const recoveryCode = randomBytes(8).toString("hex").toUpperCase()

    const org = await prisma.organization.create({
      data: { name: name || email, type: profileType || "personal" },
    })

    await prisma.user.create({
      data: {
        name, email, password: hashedPwd,
        activeOrgId: org.id,
        memberships: { create: { organizationId: org.id, role: "owner" } },
        recoveryCode: { create: { code: await hash(recoveryCode, 10) } },
      },
    })

    return NextResponse.json({ success: true, recoveryCode })
  } catch (e) {
    return handleApiError(e)
  }
}
