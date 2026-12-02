import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { serialize } from "@/lib/serialize"
import { formatCurrency } from "@/lib/utils"
import { OverviewChart } from "@/components/dashboard/overview-chart"
import { ExpenseBreakdown } from "@/components/dashboard/expense-breakdown"
import { UpcomingPayments } from "@/components/dashboard/upcoming-payments"
import { ActiveGoals } from "@/components/dashboard/active-goals"
import { NetWorthChart } from "@/components/dashboard/net-worth-chart"
import { PageHeader, Metric } from "@/components/finance/primitives"
import { CurrencyDisplay } from "@/components/finance/currency-display"
import { generateNotifications } from "@/lib/notifications"
import { computeHealthScore } from "@/lib/finance"
import { getRates, convertDetailed, missingRateCurrencies } from "@/lib/fx"
import { getT } from "@/lib/i18n-server"
import { OnboardingChecklist } from "@/components/dashboard/onboarding-checklist"
import { AlertTriangle } from "lucide-react"

export default async function DashboardPage() {
  const session = await auth()
  if (!session?.user?.id) redirect("/login")
  const user = await prisma.user.findUnique({ where: { id: session.user.id }, include: { activeOrg: true } })
  if (!user) redirect("/login")
  const orgId = user.activeOrgId
  const today = new Date()

  await generateNotifications(user.id, orgId)

  const [accounts, transactions, upcomingEvents, cryptoHoldings, goals, categoryCount] = await Promise.all([
    prisma.account.findMany({ where: { organizationId: orgId } }),
    prisma.transaction.findMany({ where: { organizationId: orgId }, include: { category: true, account: true }, orderBy: { date: "desc" } }),
    prisma.event.findMany({ where: { organizationId: orgId, OR: [{ status: "pending" }, { isRecurring: true }] }, orderBy: { date: "asc" }, take: 20 }),
    prisma.cryptoHolding.findMany({ where: { organizationId: orgId } }),
    prisma.goal.findMany({ where: { organizationId: orgId }, orderBy: { createdAt: "desc" }, take: 5 }),
    prisma.category.count({ where: { organizationId: orgId } }),
  ])

  const cur = user.activeOrg.currency
  const n = (v: unknown) => Number(v || 0)
  const rates = await getRates()
  // Convert any account/transaction currency into the org's base currency.
  const toBase = (amount: number, from: string) => convertDetailed(amount, from, cur, rates).value
  const missingCurrencies = missingRateCurrencies(rates, [
    ...accounts.map((a) => a.currency),
    ...transactions.map((t) => t.account.currency),
    ...cryptoHoldings.map((h) => h.purchaseCurrency),
  ]).filter((c) => c !== cur)

  // ── Balances ──
  const assets = accounts.filter((a) => a.type !== "credit" || n(a.balance) > 0).reduce((s, a) => s + toBase(n(a.balance), a.currency), 0) +
    cryptoHoldings.reduce((s, h) => s + toBase(n(h.amount) * n(h.purchasePrice), h.purchaseCurrency), 0)
  const liabilities = Math.abs(accounts.filter((a) => a.type === "credit" && n(a.balance) < 0).reduce((s, a) => s + toBase(n(a.balance), a.currency), 0))
  const netWorth = assets - liabilities

  // ── Mes actual ──
  const monthTx = transactions.filter((t) => {
    const d = new Date(t.date)
    return d.getMonth() === today.getMonth() && d.getFullYear() === today.getFullYear()
  })
  const monthIncome = monthTx.filter((t) => t.type === "income").reduce((s, t) => s + toBase(n(t.amount), t.account.currency), 0)
  const monthExpenses = monthTx.filter((t) => t.type === "expense").reduce((s, t) => s + toBase(n(t.amount), t.account.currency), 0)
  const monthFlow = monthIncome - monthExpenses
  const incomeTotal = transactions.filter((t) => t.type === "income").reduce((s, t) => s + toBase(n(t.amount), t.account.currency), 0)
  const expenseTotal = transactions.filter((t) => t.type === "expense").reduce((s, t) => s + toBase(n(t.amount), t.account.currency), 0)

  // ── Fondo de emergencia y salud (misma fórmula actual) ──
  const last3Months = transactions.filter((t) => new Date(t.date) >= new Date(today.getFullYear(), today.getMonth() - 3, 1))
  const monthlyExpenses = last3Months.filter((t) => t.type === "expense").reduce((s, t) => s + toBase(n(t.amount), t.account.currency), 0) / 3
  const emergencyTarget = user.activeOrg.emergencyFundMonths
  const liquidAssets = accounts.filter((a) => ["bank", "cash"].includes(a.type)).reduce((s, a) => s + toBase(n(a.balance), a.currency), 0)
  const { score: healthScore, factors } = computeHealthScore({
    monthlyExpenses, liquidAssets, emergencyTarget, liabilities, incomeTotal, expenseTotal, netWorth,
  })

  // ── Gráficas ──
  const monthlyData: Record<string, { income: number; expense: number; balance: number; label: string }> = {}
  const categoryTotals: Record<string, number> = {}
  let running = 0
  for (const t of [...transactions].sort((a, b) => +new Date(a.date) - +new Date(b.date))) {
    const d = new Date(t.date)
    const key = `${d.getFullYear()}-${String(d.getMonth()).padStart(2, "0")}`
    const label = d.toLocaleDateString("es-MX", { year: "numeric", month: "short" })
    const amount = toBase(n(t.amount), t.account.currency)
    if (!monthlyData[key]) monthlyData[key] = { income: 0, expense: 0, balance: running, label }
    if (t.type === "income") monthlyData[key].income += amount
    else if (t.type === "expense") monthlyData[key].expense += amount
    running += t.type === "income" ? amount : -amount
    monthlyData[key].balance = running
    if (t.type === "expense" && t.category) categoryTotals[t.category.name] = (categoryTotals[t.category.name] || 0) + amount
  }
  const entries = Object.entries(monthlyData).sort((a, b) => a[0].localeCompare(b[0]))
  const chartData = entries.map(([, d]) => ({ month: d.label, ingresos: d.income, gastos: d.expense }))
  const netWorthData = entries.map(([, d]) => ({ month: d.label, balance: d.balance }))
  const categoryData = Object.entries(categoryTotals).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value)

  // ── Atención ──
  const weekFromNow = new Date(today.getTime() + 7 * 86400000)
  const thisWeek = upcomingEvents.filter((e) => new Date(e.date) <= weekFromNow).sort((a, b) => +new Date(a.date) - +new Date(b.date))
  const overdue = upcomingEvents.filter((e) => e.status === "pending" && new Date(e.date) < today)
  const totalUpcoming = thisWeek.filter((e) => e.status === "pending").reduce((s, e) => s + n(e.amount), 0)
  const totalOverdue = overdue.reduce((s, e) => s + n(e.amount), 0)

  const monthName = today.toLocaleDateString("es-MX", { month: "long", year: "numeric" })
  const t = await getT()

  return (
    <div className="animate-rise space-y-5">
      <PageHeader
        title={user.activeOrg.name}
        description={`${user.activeOrg.type === "business" ? t("dashboard.business") : t("dashboard.personal")} · ${cur}`}
      />

      <OnboardingChecklist
        hasAccounts={accounts.length > 0}
        hasCategories={categoryCount > 0}
        hasTransactions={transactions.length > 0}
      />

      {/* 1 · Cómo está mi dinero */}
      <div className="grid gap-4 lg:grid-cols-5">
        <section aria-label={t("dashboard.netWorth")} className="rounded-lg border border-line bg-surface p-5 shadow-card lg:col-span-3">
          <Metric
            label={t("dashboard.netWorth")}
            value={<CurrencyDisplay value={netWorth} currency={cur} tone={netWorth < 0 ? "expense" : "neutral"} />}
            sub={
              <span className="tnum">
                <span className="text-income">▲ {formatCurrency(assets, cur)}</span>
                <span className="mx-1.5 text-muted">·</span>
                <span className="text-expense">▼ {formatCurrency(liabilities, cur)}</span>
                <span className="ml-1.5">{t("dashboard.assetsDebts")}</span>
              </span>
            }
          />
          <dl className="mt-4 grid grid-cols-3 gap-3 border-t border-soft pt-4">
            <div>
              <dt className="text-xs text-muted">{t("dashboard.incomeMonth", { month: monthName })}</dt>
              <dd className={`tnum mt-0.5 text-[15px] font-semibold ${monthIncome === 0 ? "text-muted" : "text-income"}`}>{formatCurrency(monthIncome, cur)}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">{t("dashboard.expensesMonth", { month: monthName })}</dt>
              <dd className={`tnum mt-0.5 text-[15px] font-semibold ${monthExpenses === 0 ? "text-muted" : "text-expense"}`}>{formatCurrency(monthExpenses, cur)}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">{t("dashboard.monthFlow")}</dt>
              <dd className={`tnum mt-0.5 text-[15px] font-semibold ${monthFlow < 0 ? "text-expense" : ""}`}>
                {monthFlow >= 0 ? "+" : "−"}{formatCurrency(Math.abs(monthFlow), cur)}
              </dd>
            </div>
          </dl>
        </section>

        {/* 2 · Salud financiera explicada */}
        <section aria-label={t("dashboard.health")} className="rounded-lg border border-line bg-surface p-5 shadow-card lg:col-span-2">
          <div className="flex items-baseline justify-between">
            <h2 className="text-sm font-semibold tracking-tight">{t("dashboard.health")}</h2>
            <p className="tnum font-display text-sm">
              <span className="text-xl font-semibold">{healthScore}</span>
              <span className="text-muted"> / 100</span>
            </p>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted-faint" role="progressbar" aria-valuenow={healthScore} aria-valuemin={0} aria-valuemax={100} aria-label={t("dashboard.healthAria")}>
            <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${healthScore}%` }} />
          </div>
          <ul className="mt-3 space-y-1.5">
            {factors.map((f) => (
              <li key={f.labelKey} className="flex items-baseline justify-between gap-2 text-[13px]">
                <span className="min-w-0">
                  <span className="font-medium">{t(f.labelKey)}</span>
                  <span className="text-muted"> · {t(f.hintKey, f.hintVars)}</span>
                </span>
                <span className="tnum shrink-0 text-muted">+{f.pts}<span className="opacity-70">/{f.max}</span></span>
              </li>
            ))}
          </ul>
          <p className="mt-3 border-t border-soft pt-2.5 text-xs leading-relaxed text-muted">
            {t("dashboard.healthNote")}
          </p>
        </section>
      </div>

      {/* 3 · Qué necesita atención */}
      {overdue.length > 0 && (
        <div role="alert" className="flex items-center gap-2.5 rounded-lg border border-danger/30 bg-danger-soft px-4 py-3">
          <AlertTriangle className="h-4 w-4 shrink-0 text-danger" aria-hidden />
          <p className="text-sm">
            <span className="font-semibold text-danger">
              {overdue.length > 1 ? t("dashboard.overdueMany", { n: overdue.length }) : t("dashboard.overdueOne", { n: overdue.length })}
            </span>
            <span className="text-muted">{t("dashboard.overdueFor")}</span>
            <CurrencyDisplay value={totalOverdue} currency={cur} tone="danger" className="text-sm" />
          </p>
        </div>
      )}

      {/* 4 · Evolución */}
      {missingCurrencies.length > 0 && (
        <div role="status" className="flex items-start gap-2.5 rounded-lg border border-warning/30 bg-warning-soft px-4 py-3">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden />
          <p className="text-sm text-muted">{t("fx.missing", { currencies: missingCurrencies.join(", ") })}</p>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <NetWorthChart data={netWorthData} />
        <OverviewChart data={chartData} />
      </div>

      {/* 5 · Qué viene + detalle */}
      <div className="grid items-start gap-4 lg:grid-cols-3">
        <UpcomingPayments events={serialize(thisWeek) as never[]} total={totalUpcoming} currency={cur} />
        <ExpenseBreakdown data={categoryData} />
        <ActiveGoals goals={goals.map((g) => ({ id: g.id, name: g.name, targetAmount: n(g.targetAmount), currentAmount: n(g.currentAmount), type: g.type }))} currency={cur} />
      </div>
    </div>
  )
}
