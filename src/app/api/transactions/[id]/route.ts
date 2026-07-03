import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { NextResponse } from "next/server"

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const user = await prisma.user.findUnique({ where: { id: session.user.id } })
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const { id } = await params
  const data = await req.json()

  const existing = await prisma.transaction.findUnique({ where: { id } })
  if (!existing || existing.organizationId !== user.activeOrgId) return NextResponse.json({ error: "Not found" }, { status: 404 })

  const oldAmount = Number(existing.amount)
  const oldType = existing.type

  const [transaction] = await prisma.$transaction([
    prisma.transaction.update({
      where: { id },
      data: { type: data.type, amount: data.amount, description: data.description, date: new Date(data.date), accountId: data.accountId, categoryId: data.categoryId || null, tags: data.tags || [] },
      include: { category: true, account: true, project: true },
    }),
    prisma.account.update({ where: { id: existing.accountId }, data: { balance: { [oldType === "income" ? "decrement" : "increment"]: oldAmount } } }),
    prisma.account.update({ where: { id: data.accountId }, data: { balance: { [data.type === "income" ? "increment" : "decrement"]: data.amount } } }),
  ])
  return NextResponse.json(transaction)
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const user = await prisma.user.findUnique({ where: { id: session.user.id } })
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const { id } = await params

  const existing = await prisma.transaction.findUnique({ where: { id } })
  if (!existing || existing.organizationId !== user.activeOrgId) return NextResponse.json({ error: "Not found" }, { status: 404 })

  await prisma.$transaction([
    prisma.transaction.delete({ where: { id } }),
    prisma.account.update({ where: { id: existing.accountId }, data: { balance: { [existing.type === "income" ? "decrement" : "increment"]: Number(existing.amount) } } }),
  ])
  return NextResponse.json({ success: true })
}
