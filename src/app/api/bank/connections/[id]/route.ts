import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { NextResponse } from "next/server"
import { decrypt, encrypt } from "@/lib/crypto"
import { getBankProvider } from "@/lib/bank"

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const user = await prisma.user.findUnique({ where: { id: session.user.id } })
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { id } = await params
  const connection = await prisma.bankConnection.findFirst({
    where: { id, organizationId: user.activeOrgId },
  })
  if (!connection) return NextResponse.json({ error: "Not found" }, { status: 404 })

  try {
    const provider = getBankProvider(connection.provider)
    const token = decrypt(connection.accessToken)
    await provider.disconnect(token)
  } catch (e) {
    // Continue even if remote disconnect fails
  }

  await prisma.bankConnection.delete({ where: { id } })
  return NextResponse.json({ success: true })
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const user = await prisma.user.findUnique({ where: { id: session.user.id } })
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { id } = await params
  const connection = await prisma.bankConnection.findFirst({
    where: { id, organizationId: user.activeOrgId },
  })
  if (!connection) return NextResponse.json({ error: "Not found" }, { status: 404 })

  try {
    const provider = getBankProvider(connection.provider)
    const token = decrypt(connection.accessToken)
    const accounts = await provider.getAccounts(token)

    const accountIds = accounts.map((a) => a.id)
    await prisma.bankConnection.update({
      where: { id },
      data: { accountIds, lastSyncAt: new Date() },
    })

    return NextResponse.json({ accounts })
  } catch (e: any) {
    await prisma.bankConnection.update({ where: { id }, data: { status: "error" } })
    return NextResponse.json({ error: e.message || "Sync failed" }, { status: 502 })
  }
}
