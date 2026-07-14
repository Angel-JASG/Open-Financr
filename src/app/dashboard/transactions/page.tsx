import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { TransactionTable } from "@/components/transactions/transaction-table"
import { AddTransactionButton } from "@/components/transactions/add-transaction-button"
import { Tag } from "lucide-react"

export default async function TransactionsPage() {
  const session = await auth()
  if (!session?.user?.id) redirect("/login")
  const user = await prisma.user.findUnique({ where: { id: session.user.id }, include: { activeOrg: true } })
  if (!user) redirect("/login")
  const orgId = user.activeOrgId

  const [transactions, accounts, categories] = await Promise.all([
    prisma.transaction.findMany({ where: { organizationId: orgId }, include: { category: true, account: true, project: true }, orderBy: { date: "desc" } }),
    prisma.account.findMany({ where: { organizationId: orgId } }),
    prisma.category.findMany({ where: { organizationId: orgId } }),
  ])

  const plainAccounts = accounts.map((a) => ({ id: a.id, name: a.name, type: a.type }))
  const plainCategories = categories.map((c) => ({ id: c.id, name: c.name, type: c.type }))
  const plainTransactions = transactions.map((t) => ({
    id: t.id, type: t.type, amount: Number(t.amount), description: t.description,
    date: t.date.toISOString(), accountId: t.accountId, categoryId: t.categoryId,
    projectId: t.projectId, tags: t.tags,
    category: t.category ? { id: t.category.id, name: t.category.name, type: t.category.type, color: t.category.color } : null,
    account: { id: t.account.id, name: t.account.name },
    project: t.project ? { id: t.project.id, name: t.project.name } : null,
  }))

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Transacciones</h1>
          <p className="text-muted-foreground">Gestiona tus ingresos y gastos</p>
        </div>
        <div className="flex gap-2">
          <Link href="/dashboard/categories">
            <Button variant="outline" size="sm" className="gap-1"><Tag className="h-3.5 w-3.5" /> Categorías</Button>
          </Link>
          <AddTransactionButton accounts={plainAccounts} categories={plainCategories} />
        </div>
      </div>
      <TransactionTable transactions={plainTransactions} accounts={plainAccounts} categories={plainCategories} currency={user.activeOrg.currency} />
    </div>
  )
}
