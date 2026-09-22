import { NextResponse } from "next/server"
import { withOrg, parseBody } from "@/lib/api"
import { demoSchema } from "@/lib/schemas"
import { prisma } from "@/lib/prisma"
import { recomputeAccountBalance } from "@/lib/accounts"

// ponytail: demo data generator for testing
// Only works when NEXT_PUBLIC_DEMO_MODE=true

export const POST = withOrg(async ({ orgId }, req) => {
  if (process.env.NEXT_PUBLIC_DEMO_MODE !== "true") {
    return NextResponse.json({ error: "Demo mode disabled" }, { status: 404 })
  }

  const { action } = await parseBody(req, demoSchema)

  if (action === "generate_transactions") {
    const accounts = await prisma.account.findMany({ where: { organizationId: orgId } })
    const categories = await prisma.category.findMany({ where: { organizationId: orgId } })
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
        organizationId: orgId,
      })
    }
    await prisma.transaction.createMany({ data: tx })
    await recomputeAccountBalance(bankAccount.id)
    return NextResponse.json({ created: tx.length })
  }

  if (action === "reset_demo") {
    await prisma.transaction.deleteMany({ where: { organizationId: orgId, description: { contains: "demo" } } })
    const accounts = await prisma.account.findMany({ where: { organizationId: orgId }, select: { id: true } })
    await Promise.all(accounts.map((a) => recomputeAccountBalance(a.id)))
    return NextResponse.json({ success: true })
  }

  return NextResponse.json({ error: "Invalid action" }, { status: 400 })
})
