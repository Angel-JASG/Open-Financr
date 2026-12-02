import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { serialize } from "@/lib/serialize"
import { handleApiError } from "@/lib/api"

/**
 * Full data export for the authenticated user: profile, memberships and every
 * organization they belong to. Secrets (password hashes, 2FA seeds, recovery
 * codes, bank tokens) are deliberately excluded.
 */
export async function GET() {
  try {
    const session = await auth()
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        createdAt: true,
        updatedAt: true,
        memberships: {
          select: { organizationId: true, role: true, joinedAt: true },
        },
      },
    })
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const organizations = await prisma.organization.findMany({
      where: { id: { in: user.memberships.map((m) => m.organizationId) } },
      include: {
        accounts: true,
        transactions: true,
        categories: true,
        categoryRules: true,
        budgets: true,
        goals: true,
        notes: true,
        tasks: true,
        events: true,
        cryptoHoldings: true,
        clients: true,
        invoices: true,
        projects: true,
        taxTemplates: true,
        companies: true,
        stockPositions: true,
        members: { select: { userId: true, role: true, joinedAt: true } },
        invitations: { select: { email: true, role: true, expiresAt: true, createdAt: true } },
        bankConnections: {
          select: {
            id: true,
            provider: true,
            institutionName: true,
            institutionId: true,
            status: true,
            lastSyncAt: true,
            accountIds: true,
            createdAt: true,
          },
        },
      },
    })

    const payload = {
      exportedAt: new Date().toISOString(),
      user,
      organizations,
    }

    return new NextResponse(JSON.stringify(serialize(payload), null, 2), {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="open-financr-export-${new Date().toISOString().slice(0, 10)}.json"`,
      },
    })
  } catch (e) {
    return handleApiError(e)
  }
}
