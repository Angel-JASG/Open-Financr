import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { NextResponse } from "next/server"

export async function GET() {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const user = await prisma.user.findUnique({ where: { id: session.user.id } })
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  return NextResponse.json(await prisma.transaction.findMany({
    where: { organizationId: user.activeOrgId },
    include: { category: true, account: true, project: true },
    orderBy: { date: "desc" },
  }))
}

export async function POST(req: Request) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const user = await prisma.user.findUnique({ where: { id: session.user.id } })
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const data = await req.json()

  const [transaction] = await prisma.$transaction([
    prisma.transaction.create({
      data: {
        type: data.type, amount: data.amount, description: data.description,
        date: new Date(data.date), accountId: data.accountId,
        categoryId: data.categoryId || undefined, organizationId: user.activeOrgId, tags: data.tags || [],
      },
      include: { category: true, account: true, project: true },
    }),
    prisma.account.update({
      where: { id: data.accountId },
      data: { balance: { [data.type === "income" ? "increment" : "decrement"]: data.amount } },
    }),
  ])
  return NextResponse.json(transaction)
}
