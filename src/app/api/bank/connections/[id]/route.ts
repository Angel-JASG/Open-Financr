import { NextResponse } from "next/server"
import { withOrg } from "@/lib/api"
import { prisma } from "@/lib/prisma"
import { decrypt } from "@/lib/crypto"
import { getBankProvider } from "@/lib/bank"

export const DELETE = withOrg(async ({ orgId }, _req, { id }) => {
  const connection = await prisma.bankConnection.findFirst({ where: { id, organizationId: orgId } })
  if (!connection) return NextResponse.json({ error: "Not found" }, { status: 404 })

  try {
    const provider = getBankProvider(connection.provider)
    await provider.disconnect(decrypt(connection.accessToken))
  } catch {
    // Continue even if remote disconnect fails
  }

  await prisma.bankConnection.delete({ where: { id } })
  return NextResponse.json({ success: true })
})

export const PUT = withOrg(async ({ orgId }, _req, { id }) => {
  const connection = await prisma.bankConnection.findFirst({ where: { id, organizationId: orgId } })
  if (!connection) return NextResponse.json({ error: "Not found" }, { status: 404 })

  try {
    const provider = getBankProvider(connection.provider)
    const accounts = await provider.getAccounts(decrypt(connection.accessToken))

    const accountIds = accounts.map((a) => a.id)
    await prisma.bankConnection.update({
      where: { id },
      data: { accountIds, lastSyncAt: new Date() },
    })

    return NextResponse.json({ accounts })
  } catch (e) {
    await prisma.bankConnection.update({ where: { id }, data: { status: "error" } })
    console.error("bank sync error:", e)
    return NextResponse.json({ error: "No se pudo sincronizar la conexión" }, { status: 502 })
  }
})
