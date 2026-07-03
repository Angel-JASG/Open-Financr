import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { NextResponse } from "next/server"

export async function GET() {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const user = await prisma.user.findUnique({ where: { id: session.user.id } })
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const budgets = await prisma.budget.findMany({
    where: { organizationId: user.activeOrgId },
    include: { category: true },
  })

  // Calculate actual spending per budget
  const withActual = await Promise.all(budgets.map(async (b) => {
    const actual = await prisma.transaction.aggregate({
      where: {
        organizationId: user.activeOrgId,
        type: "expense",
        categoryId: b.categoryId,
        date: { gte: new Date(b.year, b.month - 1, 1), lt: new Date(b.year, b.month, 1) },
      },
      _sum: { amount: true },
    })
    return { ...b, amount: b.amount.toString(), actual: Number(actual._sum.amount || 0) }
  }))

  return NextResponse.json(withActual)
}

export async function POST(req: Request) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const user = await prisma.user.findUnique({ where: { id: session.user.id } })
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const d = await req.json()
  return NextResponse.json(await prisma.budget.create({ data: { ...d, organizationId: user.activeOrgId } }), { status: 201 })
}
