import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { NextResponse } from "next/server"
import { encrypt } from "@/lib/crypto"
import { getBankProvider } from "@/lib/bank"

export async function GET() {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const user = await prisma.user.findUnique({ where: { id: session.user.id } })
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const connections = await prisma.bankConnection.findMany({
    where: { organizationId: user.activeOrgId },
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
}

export async function POST(req: Request) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const user = await prisma.user.findUnique({ where: { id: session.user.id } })
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { provider, institutionId, institutionName, params } = await req.json()
  if (!provider || !institutionId) return NextResponse.json({ error: "Missing fields" }, { status: 400 })

  try {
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
        organizationId: user.activeOrgId,
      },
    })

    return NextResponse.json({ id: connection.id, provider, institutionName: connection.institutionName }, { status: 201 })
  } catch (e: any) {
    console.error("bank connect error:", e)
    return NextResponse.json({ error: e.message || "Connection failed" }, { status: 502 })
  }
}
