import { NextResponse } from "next/server"
import { withOrg, parseBody } from "@/lib/api"
import { bankConnectionSchema } from "@/lib/schemas"
import { prisma } from "@/lib/prisma"
import { encrypt } from "@/lib/crypto"
import { getBankProvider } from "@/lib/bank"

export const GET = withOrg(async ({ orgId }) => {
  const connections = await prisma.bankConnection.findMany({
    where: { organizationId: orgId },
    orderBy: { createdAt: "desc" },
  })
  return NextResponse.json(connections.map((c) => ({
    id: c.id,
    provider: c.provider,
    institutionName: c.institutionName,
    institutionId: c.institutionId,
    status: c.status,
    lastSyncAt: c.lastSyncAt,
    accountIds: c.accountIds,
    createdAt: c.createdAt,
  })))
})

export const POST = withOrg(async ({ orgId }, req) => {
  const { provider, institutionId, institutionName, params } = await parseBody(req, bankConnectionSchema)

  const bankProvider = getBankProvider(provider)
  const tokens = await bankProvider.connect(institutionId, params)

  const connection = await prisma.bankConnection.create({
    data: {
      provider,
      accessToken: encrypt(tokens.accessToken),
      refreshToken: tokens.refreshToken ? encrypt(tokens.refreshToken) : null,
      institutionId,
      institutionName: institutionName || institutionId,
      status: "active",
      organizationId: orgId,
    },
  })

  return NextResponse.json({ id: connection.id, provider, institutionName: connection.institutionName }, { status: 201 })
})
