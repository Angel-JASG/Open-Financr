import { NextResponse } from "next/server"

// ponytail: demo data generator for testing
// Only works when NEXT_PUBLIC_DEMO_MODE=true

export async function POST(req: Request) {
  if (process.env.NEXT_PUBLIC_DEMO_MODE !== "true") {
    return NextResponse.json({ error: "Demo mode disabled" }, { status: 404 })
  }

  const { prisma } = await import("@/lib/prisma")
  const { auth } = await import("@/lib/auth")
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { action } = await req.json()
  const user = await prisma.user.findUnique({ where: { id: session.user.id } })
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  if (action === "generate_transactions") {
    const accounts = await prisma.account.findMany({ where: { organizationId: user.activeOrgId } })
    const categories = await prisma.category.findMany({ where: { organizationId: user.activeOrgId } })
    if (accounts.length === 0 || categories.length === 0) {
      return NextResponse.json({ error: "Necesitas cuentas y categorías primero" }, { status: 400 })
    }

    const incomeCat = categories.find((c) => c.type === "income") || categories[0]
    const expenseCats = categories.filter((c) => c.type === "expense")
    const bankAccount = accounts.find((a) => a.type === "bank") || accounts[0]

    const tx = []
    for (let i = 0; i < 10; i++) {
      const date = new Date(Date.now() - Math.random() * 90 * 86400000)
      const isIncome = Math.random() > 0.4
      const amount = isIncome ? Math.floor(Math.random() * 20000) + 5000 : Math.floor(Math.random() * 5000) + 200
      const cat = isIncome ? incomeCat : expenseCats[Math.floor(Math.random() * expenseCats.length)]
      tx.push({
        type: isIncome ? "income" : "expense",
        amount,
        description: isIncome ? "Ingreso demo" : "Gasto demo",
        date,
        accountId: bankAccount.id,
        categoryId: cat.id,
        organizationId: user.activeOrgId,
      })
    }
    await prisma.transaction.createMany({ data: tx })
    return NextResponse.json({ created: tx.length })
  }

  if (action === "reset_demo") {
    await prisma.transaction.deleteMany({ where: { organizationId: user.activeOrgId, description: { contains: "demo" } } })
    return NextResponse.json({ success: true })
  }

  return NextResponse.json({ error: "Invalid action" }, { status: 400 })
}
