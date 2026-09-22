import { NextResponse } from "next/server"
import { withOrg, parseBody } from "@/lib/api"
import { notificationSchema } from "@/lib/schemas"
import { prisma } from "@/lib/prisma"

export const GET = withOrg(async ({ userId }) => {
  return NextResponse.json(await prisma.notification.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 30,
  }))
})

export const POST = withOrg(async ({ userId }, req) => {
  const data = await parseBody(req, notificationSchema)
  return NextResponse.json(await prisma.notification.create({
    data: { ...data, userId },
  }), { status: 201 })
})
