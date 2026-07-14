import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { NextResponse } from "next/server"
import { decrypt } from "@/lib/crypto"
import { getBankProvider } from "@/lib/bank"

export async function POST(req: Request) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const user = await prisma.user.findUnique({ where: { id: session.user.id } })
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { connectionId, accountId, fromDate, toDate } = await req.json()
  if (!connectionId || !accountId) return NextResponse.json({ error: "Missing fields" }, { status: 400 })

  const connection = await prisma.bankConnection.findFirst({
    where: { id: connectionId, organizationId: user.activeOrgId },
  })
  if (!connection) return NextResponse.json({ error: "Not found" }, { status: 404 })

  try {
    const provider = getBankProvider(connection.provider)
    const token = decrypt(connection.accessToken)
    const txs = await provider.getTransactions(token, accountId, fromDate, toDate)

    // Import transactions into Open Financr
    let imported = 0
    for (const tx of txs) {
      // Avoid duplicates by checking external id in description
      const existing = await prisma.transaction.findFirst({
        where: { organizationId: user.activeOrgId, description: `[${tx.id}] ${tx.description}` },
      })
      if (existing) continue

      // Find or create a matching account
      let account = await prisma.account.findFirst({
        where: { organizationId: user.activeOrgId, name: `${connection.institutionName} — ${accountId}` },
      })
      if (!account) {
        account = await prisma.account.create({
          data: {
            name: `${connection.institutionName} — ${accountId}`,
            type: "bank",
            balance: 0,
            currency: "MXN",
            organizationId: user.activeOrgId,
          },
        })
      }

      await prisma.transaction.create({
        data: {
          type: tx.type,
          amount: tx.amount,
          description: `[${tx.id}] ${tx.description}`,
          date: new Date(tx.date),
          accountId: account.id,
          organizationId: user.activeOrgId,
        },
      })
      imported++
    }

    await prisma.bankConnection.update({
      where: { id: connectionId },
      data: { lastSyncAt: new Date(), status: "active" },
    })

    return NextResponse.json({ imported, total: txs.length })
  } catch (e: any) {
    await prisma.bankConnection.update({ where: { id: connectionId }, data: { status: "error" } })
    return NextResponse.json({ error: e.message || "Sync failed" }, { status: 502 })
  }
}
