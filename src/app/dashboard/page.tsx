import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { serialize } from "@/lib/serialize"
import { formatCurrency } from "@/lib/utils"
import { StatsCards } from "@/components/dashboard/stats-cards"
import { FinancialHealthCards } from "@/components/dashboard/financial-health"
import { OverviewChart } from "@/components/dashboard/overview-chart"
import { ExpenseBreakdown } from "@/components/dashboard/expense-breakdown"
import { UpcomingPayments } from "@/components/dashboard/upcoming-payments"
import { ActivityHeatmap } from "@/components/dashboard/activity-heatmap"
import { SmartTips } from "@/components/dashboard/smart-tips"
import { NetWorthChart } from "@/components/dashboard/net-worth-chart"
import { ActiveGoals } from "@/components/dashboard/active-goals"
import { generateNotifications } from "@/lib/notifications"

export default async function DashboardPage() {
  const session = await auth()
  if (!session?.user?.id) redirect("/login")
  const user = await prisma.user.findUnique({ where: { id: session.user.id }, include: { activeOrg: true } })
  if (!user) redirect("/login")
  const orgId = user.activeOrgId
  const today = new Date()

  // Generate real notifications based on current state
  await generateNotifications(user.id, orgId)

  const [accounts, transactions, incomeTotal, expenseTotal, upcomingEvents, cryptoHoldings, budgets, goals] = await Promise.all([
    prisma.account.findMany({ where: { organizationId: orgId } }),
    prisma.transaction.findMany({ where: { organizationId: orgId }, include: { category: true, account: true }, orderBy: { date: "desc" } }),
    prisma.transaction.aggregate({ where: { organizationId: orgId, type: "income" }, _sum: { amount: true } }),
    prisma.transaction.aggregate({ where: { organizationId: orgId, type: "expense" }, _sum: { amount: true } }),
    prisma.event.findMany({ where: { organizationId: orgId, OR: [{ status: "pending" }, { isRecurring: true }] }, orderBy: { date: "asc" }, take: 20 }),
    prisma.cryptoHolding.findMany({ where: { organizationId: orgId } }),
    prisma.budget.findMany({ where: { organizationId: orgId }, include: { category: true } }),
    prisma.goal.findMany({ where: { organizationId: orgId }, orderBy: { createdAt: "desc" }, take: 5 }),
  ])

  // Balances
  const totalBalance = accounts.reduce((sum, a) => sum + Number(a.balance), 0)
  const income = Number(incomeTotal._sum.amount || 0)
  const expenses = Number(expenseTotal._sum.amount || 0)

  // Assets = bank + cash + investment + crypto (positive balances)
  const assets = accounts.filter((a) => a.type !== "credit" || Number(a.balance) > 0).reduce((s, a) => s + Number(a.balance), 0) +
    cryptoHoldings.reduce((s, h) => s + Number(h.amount) * Number(h.purchasePrice), 0)
  const liabilities = Math.abs(accounts.filter((a) => a.type === "credit" && Number(a.balance) < 0).reduce((s, a) => s + Number(a.balance), 0))
  const netWorth = assets - liabilities

  // Emergency fund
  const last3Months = transactions.filter((t) => new Date(t.date) >= new Date(today.getFullYear(), today.getMonth() - 3, 1))
  const monthlyExpenses = last3Months.filter((t) => t.type === "expense").reduce((s, t) => s + Number(t.amount), 0) / 3
  const emergencyFundTarget = user.activeOrg.emergencyFundMonths
  const liquidAssets = accounts.filter((a) => ["bank", "cash"].includes(a.type)).reduce((s, a) => s + Number(a.balance), 0)
  const emergencyFundMonths = monthlyExpenses > 0 ? liquidAssets / monthlyExpenses : 0

  // Health score (0-100)
  const emergencyScore = Math.min(40, (emergencyFundMonths / emergencyFundTarget) * 40)
  const debtRatio = income > 0 ? (liabilities / income) * 12 : 0
  const debtScore = Math.max(0, 20 - (debtRatio > 1 ? 20 : debtRatio * 20))
  const savingsRate = income > 0 ? ((income - expenses) / income) * 100 : 0
  const savingsScore = Math.min(25, Math.max(0, savingsRate) * 1.25)
  const netWorthTrend = netWorth >= 0 ? 15 : 0
  const healthScore = Math.round(Math.min(100, emergencyScore + debtScore + savingsScore + netWorthTrend))

  // Chart data
  const monthlyData: Record<string, { income: number; expense: number; balance: number }> = {}
  const categoryTotals: Record<string, number> = {}
  let runningBalance = 0
  const sortedByDate = [...transactions].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
  for (const t of sortedByDate) {
    const month = new Date(t.date).toLocaleDateString("es-MX", { year: "numeric", month: "short" })
    if (!monthlyData[month]) monthlyData[month] = { income: 0, expense: 0, balance: runningBalance }
    if (t.type === "income") monthlyData[month].income += Number(t.amount)
    else if (t.type === "expense") monthlyData[month].expense += Number(t.amount)
    runningBalance += t.type === "income" ? Number(t.amount) : -Number(t.amount)
    monthlyData[month].balance = runningBalance
    if (t.type === "expense" && t.category) categoryTotals[t.category.name] = (categoryTotals[t.category.name] || 0) + Number(t.amount)
  }
  const chartData = Object.entries(monthlyData).sort((a, b) => a[0].localeCompare(b[0])).map(([m, d]) => ({ month: m, ingresos: d.income, gastos: d.expense }))
  const netWorthData = Object.entries(monthlyData).sort((a, b) => a[0].localeCompare(b[0])).map(([m, d]) => ({ month: m, balance: d.balance }))
  const categoryData = Object.entries(categoryTotals).map(([n, v]) => ({ name: n, value: v })).sort((a, b) => b.value - a.value)

  // Upcoming & overdue
  const weekFromNow = new Date(today.getTime() + 7 * 86400000)
  const thisWeek = upcomingEvents.filter((e) => new Date(e.date) <= weekFromNow).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
  const overdue = upcomingEvents.filter((e) => e.status === "pending" && new Date(e.date) < today)
  const totalUpcoming = thisWeek.filter((e) => e.status === "pending").reduce((s, e) => s + Number(e.amount || 0), 0)
  const totalOverdue = overdue.reduce((s, e) => s + Number(e.amount || 0), 0)

  // Daily activity
  const dailyMap: Record<string, { income: number; expense: number; count: number }> = {}
  for (const t of transactions) {
    const day = new Date(t.date).toISOString().split("T")[0]
    if (!dailyMap[day]) dailyMap[day] = { income: 0, expense: 0, count: 0 }
    dailyMap[day].count++
    if (t.type === "income") dailyMap[day].income += Number(t.amount)
    else dailyMap[day].expense += Number(t.amount)
  }
  const dailyActivity = Object.entries(dailyMap).map(([date, d]) => ({ date, ...d }))

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">{user.activeOrg.name} — {user.activeOrg.type === "business" ? "Empresa" : "Personal"}</p>
      </div>

      <FinancialHealthCards
        netWorth={netWorth} assets={assets} liabilities={liabilities}
        emergencyFundMonths={emergencyFundMonths} monthlyExpenses={monthlyExpenses}
        emergencyFundTarget={emergencyFundTarget} healthScore={healthScore}
        currency={user.activeOrg.currency} riskProfile={user.activeOrg.riskProfile}
        liquidAssets={liquidAssets}
      />

      <StatsCards balance={totalBalance} income={income} expenses={expenses} currency={user.activeOrg.currency} />

      {overdue.length > 0 && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 dark:bg-red-950/30 dark:border-red-800 px-4 py-3">
          <span className="text-red-600 font-semibold text-sm">Pagos vencidos: {formatCurrency(totalOverdue, user.activeOrg.currency)}</span>
          <span className="text-red-500 text-xs">{overdue.length} pendientes</span>
        </div>
      )}

      <ActivityHeatmap data={dailyActivity} currency={user.activeOrg.currency} />

      <div className="grid gap-6 lg:grid-cols-7">
        <div className="lg:col-span-4 space-y-6">
          <NetWorthChart data={netWorthData} />
          <OverviewChart data={chartData} />
        </div>
        <div className="lg:col-span-3 space-y-6">
          <ActiveGoals goals={goals.map((g) => ({ id: g.id, name: g.name, targetAmount: Number(g.targetAmount), currentAmount: Number(g.currentAmount), type: g.type }))} currency={user.activeOrg.currency} />
          <UpcomingPayments events={serialize(thisWeek) as any} total={totalUpcoming} currency={user.activeOrg.currency} cryptoCount={cryptoHoldings.length} />
          <ExpenseBreakdown data={categoryData} />
          <SmartTips data={{
            emergencyFundMonths, emergencyFundTarget, monthlyExpenses,
            liquidAssets: assets, income, expenses, netWorth, liabilities,
            hasCrypto: cryptoHoldings.length > 0,
            hasInvestments: accounts.some((a) => a.type === "investment"),
            hasBudget: budgets.length > 0,
            healthScore, riskProfile: user.activeOrg.riskProfile,
            currency: user.activeOrg.currency,
          }} />
        </div>
      </div>
    </div>
  )
}


