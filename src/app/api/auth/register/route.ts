import { prisma } from "@/lib/prisma"
import { hash } from "bcryptjs"
import { NextResponse } from "next/server"
import { randomBytes } from "crypto"

export async function POST(req: Request) {
  try {
    const { name, email, password, profileType } = await req.json()
    const existing = await prisma.user.findUnique({ where: { email } })
    if (existing) return NextResponse.json({ error: "Email ya registrado" }, { status: 400 })

    const hashedPwd = await hash(password, 12)
    const recoveryCode = randomBytes(4).toString("hex").toUpperCase().slice(0, 8)

    const org = await prisma.organization.create({
      data: { name: name || email, type: profileType || "personal" },
    })

    const user = await prisma.user.create({
      data: {
        name, email, password: hashedPwd,
        activeOrgId: org.id,
        memberships: { create: { organizationId: org.id, role: "owner" } },
        recoveryCode: { create: { code: recoveryCode } },
      },
    })

    return NextResponse.json({ success: true, recoveryCode })
  } catch (e) {
    console.error("register error:", e)
    return NextResponse.json({ error: "Error al crear cuenta" }, { status: 500 })
  }
}
