import { NextResponse } from "next/server"
import { withOrg, parseBody } from "@/lib/api"
import { profileSchema } from "@/lib/schemas"
import { prisma } from "@/lib/prisma"

export const PUT = withOrg(async ({ userId }, req) => {
  const data = await parseBody(req, profileSchema)
  await prisma.user.update({
    where: { id: userId },
    data: { name: data.name, image: data.image ?? null },
  })
  return NextResponse.json({ success: true })
})
