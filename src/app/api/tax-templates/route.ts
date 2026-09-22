import { NextResponse } from "next/server"
import { withOrg, parseBody } from "@/lib/api"
import { taxTemplateSchema } from "@/lib/schemas"
import { prisma } from "@/lib/prisma"
import { Prisma } from "@/generated/prisma/client"

export const GET = withOrg(async ({ orgId }) => {
  return NextResponse.json(await prisma.taxTemplate.findMany({
    where: { organizationId: orgId },
    orderBy: { createdAt: "desc" },
  }))
})

export const POST = withOrg(async ({ orgId }, req) => {
  const data = await parseBody(req, taxTemplateSchema)
  const template = await prisma.taxTemplate.create({
    data: { ...data, config: data.config as Prisma.InputJsonValue, isDefault: data.isDefault ?? false, organizationId: orgId },
  })
  return NextResponse.json(template, { status: 201 })
})
