import { NextResponse } from "next/server"
import { withOrg, parseBody } from "@/lib/api"
import { notificationUpdateSchema } from "@/lib/schemas"
import { prisma } from "@/lib/prisma"

export const PUT = withOrg(async ({ userId }, req, { id }) => {
  const data = await parseBody(req, notificationUpdateSchema)
  const existing = await prisma.notification.findFirst({ where: { id, userId } })
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 })
  return NextResponse.json(await prisma.notification.update({ where: { id }, data }))
})
