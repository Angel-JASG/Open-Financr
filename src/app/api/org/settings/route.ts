import { NextResponse } from "next/server"
import { withOrg, parseBody } from "@/lib/api"
import { orgSettingsSchema } from "@/lib/schemas"
import { prisma } from "@/lib/prisma"
import { encrypt } from "@/lib/crypto"

export const PUT = withOrg(async ({ orgId }, req) => {
  const { stockProviderKey, ...data } = await parseBody(req, orgSettingsSchema)
  await prisma.organization.update({
    where: { id: orgId },
    data: {
      ...data,
      ...(stockProviderKey !== undefined
        ? { stockProviderKey: stockProviderKey ? encrypt(stockProviderKey) : null }
        : {}),
    },
  })
  return NextResponse.json({ success: true })
})
