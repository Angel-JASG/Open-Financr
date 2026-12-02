import { NextResponse } from "next/server"
import { withOrg, parseBody } from "@/lib/api"
import { memberUpdateSchema } from "@/lib/schemas"
import { prisma } from "@/lib/prisma"

export const GET = withOrg(async ({ orgId }) => {
  const members = await prisma.membership.findMany({
    where: { organizationId: orgId },
    include: { user: { select: { id: true, name: true, email: true, image: true } } },
  })
  return NextResponse.json(members.map((m) => ({ id: m.id, role: m.role, joinedAt: m.joinedAt, user: m.user })))
})

export const PUT = withOrg(async ({ orgId }, req) => {
  const { memberId, role } = await parseBody(req, memberUpdateSchema)

  const { count } = await prisma.membership.updateMany({
    where: { id: memberId, organizationId: orgId },
    data: { role },
  })
  if (count === 0) return NextResponse.json({ error: "Not found" }, { status: 404 })
  return NextResponse.json({ success: true })
}, "owner")

export const DELETE = withOrg(async ({ orgId }, req) => {
  const { searchParams } = new URL(req.url)
  const memberId = searchParams.get("id")
  if (!memberId) return NextResponse.json({ error: "Missing id" }, { status: 400 })

  const member = await prisma.membership.findFirst({ where: { id: memberId, organizationId: orgId } })
  if (!member) return NextResponse.json({ error: "Not found" }, { status: 404 })
  if (member.role === "owner") return NextResponse.json({ error: "No puedes remover al owner" }, { status: 400 })

  await prisma.$transaction([
    prisma.membership.delete({ where: { id: memberId } }),
    // Invalidate the removed member's existing sessions.
    prisma.user.update({ where: { id: member.userId }, data: { tokenVersion: { increment: 1 } } }),
  ])
  return NextResponse.json({ success: true })
}, "owner")
