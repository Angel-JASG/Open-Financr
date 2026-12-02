import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { TransactionTable } from "@/components/transactions/transaction-table"
import { AddTransactionButton } from "@/components/transactions/add-transaction-button"
import { ImportCsvDialog } from "@/components/transactions/import-csv-dialog"
import { PageHeader } from "@/components/finance/primitives"
import { getT } from "@/lib/i18n-server"
import { Tag } from "lucide-react"

export default async function TransactionsPage() {
  const session = await auth()
  if (!session?.user?.id) redirect("/login")
  const user = await prisma.user.findUnique({ where: { id: session.user.id }, include: { activeOrg: true } })
  if (!user) redirect("/login")
  const orgId = user.activeOrgId

  const [transactions, accounts, categories, total] = await Promise.all([
    prisma.transaction.findMany({ where: { organizationId: orgId }, include: { category: true, account: true, project: true, transferAccount: { select: { id: true, name: true } } }, orderBy: [{ date: "desc" }, { id: "desc" }], take: 101 }),
    prisma.account.findMany({ where: { organizationId: orgId } }),
    prisma.category.findMany({ where: { organizationId: orgId } }),
    prisma.transaction.count({ where: { organizationId: orgId } }),
  ])

  const plainAccounts = accounts.map((a) => ({ id: a.id, name: a.name, type: a.type }))
  const plainCategories = categories.map((c) => ({ id: c.id, name: c.name, type: c.type }))
  const hasMore = transactions.length > 100
  const page = hasMore ? transactions.slice(0, 100) : transactions
  const plainTransactions = page.map((t) => ({
    id: t.id, type: t.type, amount: Number(t.amount), description: t.description,
    date: t.date.toISOString(), accountId: t.accountId, categoryId: t.categoryId,
    projectId: t.projectId, tags: t.tags,
    category: t.category ? { id: t.category.id, name: t.category.name, type: t.category.type, color: t.category.color } : null,
    account: { id: t.account.id, name: t.account.name },
    transferAccount: t.transferAccount ? { id: t.transferAccount.id, name: t.transferAccount.name } : null,
    project: t.project ? { id: t.project.id, name: t.project.name } : null,
  }))
  const nextCursor = hasMore ? page[page.length - 1].id : null

  const t = await getT()

  return (
    <div className="animate-rise space-y-4">
      <PageHeader
        title={t("tx.title")}
        description={t("tx.desc")}
        actions={
          <>
            <Link href="/dashboard/categories">
              <Button variant="outline" size="sm" className="gap-1.5"><Tag className="h-3.5 w-3.5" /> {t("tx.categories")}</Button>
            </Link>
            <ImportCsvDialog accounts={plainAccounts} />
            <AddTransactionButton accounts={plainAccounts} categories={plainCategories} />
          </>
        }
      />
      <TransactionTable transactions={plainTransactions} currency={user.activeOrg.currency} nextCursor={nextCursor} total={total} />
    </div>
  )
}
