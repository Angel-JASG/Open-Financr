import { NextResponse } from "next/server"
import { withOrg, parseBody } from "@/lib/api"
import { invitationSchema } from "@/lib/schemas"
import { prisma } from "@/lib/prisma"
import { randomBytes } from "crypto"
import { rateLimit } from "@/lib/rate-limit"

export const POST = withOrg(async ({ orgId }, req, params) => {
  if (params.id !== orgId) return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const limit = await rateLimit(`invite:${orgId}`, 20, 60 * 60 * 1000)
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Demasiadas invitaciones. Intenta más tarde." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } },
    )
  }

  const { email, role } = await parseBody(req, invitationSchema)
  const token = randomBytes(16).toString("hex")

  const invitation = await prisma.invitation.create({
    data: {
      email: email.toLowerCase().trim(),
      token,
      role: role || "member",
      organizationId: orgId,
      expiresAt: new Date(Date.now() + 7 * 86400000),
    },
  })

  return NextResponse.json({ token: invitation.token, invitationId: invitation.id }, { status: 201 })
}, "admin")

export const GET = withOrg(async ({ orgId }, _req, params) => {
  if (params.id !== orgId) return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const invitations = await prisma.invitation.findMany({
    where: { organizationId: orgId, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: "desc" },
  })
  return NextResponse.json(invitations)
}, "admin")
