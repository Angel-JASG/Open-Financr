import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { redirect, notFound } from "next/navigation"
import Link from "next/link"
import { serialize } from "@/lib/serialize"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { formatDate } from "@/lib/utils"
import { ProjectChart } from "@/components/projects/project-chart"
import { ArrowUpRight, ArrowDownRight, Columns3, StickyNote, Calendar, ReceiptText } from "lucide-react"
import { ProjectAddTx } from "@/components/projects/project-add-tx"
import { PageHeader, Metric, EmptyState } from "@/components/finance/primitives"
import { CurrencyDisplay } from "@/components/finance/currency-display"
import { ChartCard } from "@/components/finance/chart-theme"
import { getT } from "@/lib/i18n-server"
import { getLocale } from "@/lib/i18n-server"

type Params = Promise<{ id: string }>

const priorityMeta: Record<string, { labelKey: "kanban.priority.high" | "kanban.priority.medium" | "kanban.priority.low"; className: string }> = {
  high: { labelKey: "kanban.priority.high", className: "border-0 bg-danger-soft text-danger" },
  medium: { labelKey: "kanban.priority.medium", className: "border-0 bg-warning-soft text-warning" },
  low: { labelKey: "kanban.priority.low", className: "border-0 bg-muted-faint text-muted" },
}

export default async function ProjectDetailPage({ params }: { params: Params }) {
  const session = await auth()
  if (!session?.user?.id) redirect("/login")
  const user = await prisma.user.findUnique({ where: { id: session.user.id }, include: { activeOrg: true } })
  if (!user) redirect("/login")

  const { id } = await params
  const project = await prisma.project.findUnique({
    where: { id },
    include: {
      transactions: { include: { category: true, account: true }, orderBy: { date: "desc" } },
      tasks: { orderBy: { createdAt: "desc" } },
      notes: { orderBy: { updatedAt: "desc" } },
      events: { orderBy: { date: "asc" } },
    },
  })
  if (!project || project.organizationId !== user.activeOrgId) notFound()

  const accounts = await prisma.account.findMany({ where: { organizationId: user.activeOrgId } })
  const categories = await prisma.category.findMany({ where: { organizationId: user.activeOrgId } })

  const income = project.transactions.filter((t) => t.type === "income").reduce((s, t) => s + Number(t.amount), 0)
  const expenses = project.transactions.filter((t) => t.type === "expense").reduce((s, t) => s + Number(t.amount), 0)
  const profit = income - expenses
  const cur = user.activeOrg.currency
  const t = await getT()
  const locale = await getLocale()

  const monthly: Record<string, { income: number; expense: number; label: string }> = {}
  for (const tx of project.transactions) {
    const d = new Date(tx.date)
    const key = `${d.getFullYear()}-${String(d.getMonth()).padStart(2, "0")}`
    if (!monthly[key]) monthly[key] = { income: 0, expense: 0, label: d.toLocaleDateString(locale, { year: "numeric", month: "short" }) }
    if (tx.type === "income") monthly[key].income += Number(tx.amount)
    else monthly[key].expense += Number(tx.amount)
  }
  const chartData = Object.entries(monthly).sort((a, b) => a[0].localeCompare(b[0])).map(([, d]) => ({ month: d.label, ingresos: d.income, gastos: d.expense }))

  return (
    <div className="animate-rise space-y-4">
      <Link href="/dashboard/projects" className="inline-flex items-center rounded-md px-2 py-1 text-[13px] text-muted transition-colors hover:bg-hover hover:text-foreground">&larr; {t("proj.back")}</Link>
      <PageHeader
        title={project.name}
        description={project.description || undefined}
        actions={<ProjectAddTx accounts={serialize(accounts)} categories={serialize(categories)} projectId={project.id} />}
      />

      <section aria-label={t("proj.summaryAria")} className="grid grid-cols-2 gap-4 rounded-lg border border-line bg-surface p-5 shadow-card lg:grid-cols-4">
        <Metric label={t("proj.field.budget")} value={<CurrencyDisplay value={Number(project.budget)} currency={cur} />} />
        <Metric label={t("proj.income")} value={<CurrencyDisplay value={income} currency={cur} tone="income" />} />
        <Metric label={t("proj.expenses")} value={<CurrencyDisplay value={expenses} currency={cur} tone="expense" />} />
        <Metric label={t("proj.profit")} value={<CurrencyDisplay value={profit} currency={cur} tone={profit >= 0 ? "income" : "expense"} />} />
      </section>

      <Tabs defaultValue="transactions">
        <TabsList className="h-auto flex-wrap gap-1">
          <TabsTrigger value="transactions"><ArrowDownRight className="mr-1 h-3.5 w-3.5" aria-hidden />{t("proj.tab.transactions")}</TabsTrigger>
          <TabsTrigger value="chart">{t("proj.tab.chart")}</TabsTrigger>
          <TabsTrigger value="kanban"><Columns3 className="mr-1 h-3.5 w-3.5" aria-hidden />{t("proj.tab.kanban", { n: project.tasks.length })}</TabsTrigger>
          <TabsTrigger value="notes"><StickyNote className="mr-1 h-3.5 w-3.5" aria-hidden />{t("proj.tab.notes", { n: project.notes.length })}</TabsTrigger>
          <TabsTrigger value="calendar"><Calendar className="mr-1 h-3.5 w-3.5" aria-hidden />{t("proj.tab.events", { n: project.events.length })}</TabsTrigger>
        </TabsList>

        <TabsContent value="transactions" className="mt-3">
          <div className="overflow-hidden rounded-lg border border-line bg-surface shadow-card">
            {project.transactions.length === 0 ? (
              <EmptyState
                icon={ReceiptText}
                title={t("proj.tx.empty.title")}
                hint={t("proj.tx.empty.hint")}
              />
            ) : (
              <ul className="divide-y divide-soft">
                {project.transactions.map((tx) => {
                  const isIncome = tx.type === "income"
                  return (
                    <li key={tx.id} className="flex items-center justify-between gap-3 p-4">
                      <div className="flex min-w-0 items-center gap-3">
                        <span aria-hidden className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md ${isIncome ? "bg-income-soft text-income" : "bg-expense-soft text-expense"}`}>
                          {isIncome ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownRight className="h-4 w-4" />}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">{tx.description || tx.category?.name || t("tx.noDescription")}</p>
                          <p className="truncate text-xs text-muted">{tx.category?.name} · {tx.account.name} · {formatDate(tx.date)}</p>
                        </div>
                      </div>
                      <CurrencyDisplay value={Number(tx.amount)} currency={cur} signed tone={isIncome ? "income" : "expense"} className="shrink-0 text-sm font-semibold" />
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </TabsContent>

        <TabsContent value="chart" className="mt-3">
          <ChartCard
            title={t("proj.chart.title")}
            description={t("proj.chart.desc")}
            empty={chartData.length === 0 ? t("proj.chart.empty") : undefined}
          >
            {chartData.length > 0 && <ProjectChart data={chartData} />}
          </ChartCard>
        </TabsContent>

        <TabsContent value="kanban" className="mt-3">
          <div className="grid gap-3 md:grid-cols-3">
            {(["todo", "in_progress", "done"] as const).map((status) => {
              const statusTasks = project.tasks.filter((tx) => tx.status === status)
              const colLabel = status === "todo" ? t("kanban.col.todo") : status === "in_progress" ? t("kanban.col.progress") : t("kanban.col.done")
              return (
                <section key={status} aria-label={colLabel} className="rounded-lg border border-line bg-surface p-4 shadow-card">
                  <h3 className="text-sm font-semibold tracking-tight">{colLabel}</h3>
                  <ul className="mt-2 space-y-2">
                    {statusTasks.map((task) => {
                      const meta = priorityMeta[task.priority] ?? priorityMeta.low
                      return (
                        <li key={task.id} className="flex items-center gap-2 border-b border-soft pb-2 text-sm last:border-0 last:pb-0">
                          <span className={`inline-flex h-5 shrink-0 items-center rounded-full px-2 text-[10px] font-medium ${meta.className}`}>{t(meta.labelKey)}</span>
                          <span className="truncate">{task.title}</span>
                        </li>
                      )
                    })}
                  </ul>
                  {statusTasks.length === 0 && <p className="py-4 text-center text-xs text-muted">{t("proj.tasks.empty")}</p>}
                </section>
              )
            })}
          </div>
        </TabsContent>

        <TabsContent value="notes" className="mt-3">
          {project.notes.length === 0 ? (
            <div className="rounded-lg border border-line bg-surface shadow-card">
              <EmptyState icon={StickyNote} title={t("proj.notes.empty.title")} hint={t("proj.notes.empty.hint")} />
            </div>
          ) : (
            <ul className="grid gap-3 md:grid-cols-3">
              {project.notes.map((n) => (
                <li key={n.id} className={`rounded-lg border border-line bg-surface p-4 shadow-card ${n.color ?? ""}`}>
                  <p className="text-sm font-medium">{n.title}</p>
                  <p className="mt-1 text-xs whitespace-pre-wrap text-muted">{n.content || t("notes.noContent")}</p>
                  <p className="tnum mt-2 text-[10px] text-muted">{formatDate(n.updatedAt)}</p>
                </li>
              ))}
            </ul>
          )}
        </TabsContent>

        <TabsContent value="calendar" className="mt-3">
          {project.events.length === 0 ? (
            <div className="rounded-lg border border-line bg-surface shadow-card">
              <EmptyState icon={Calendar} title={t("proj.events.empty.title")} hint={t("proj.events.empty.hint")} />
            </div>
          ) : (
            <ul className="space-y-2">
              {project.events.map((e) => (
                <li key={e.id} className="flex items-center justify-between gap-3 rounded-lg border border-line bg-surface p-4 shadow-card">
                  <div className="flex min-w-0 items-center gap-3">
                    <span aria-hidden className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-xs font-bold ${e.type === "bill" ? "bg-danger-soft text-danger" : e.type === "income" ? "bg-income-soft text-income" : "bg-info-soft text-info"}`}>
                      {new Date(e.date).getDate()}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{e.title}</p>
                      <p className="text-xs text-muted">{formatDate(e.date)} · {e.type === "bill" ? t("proj.type.bill") : e.type === "income" ? t("proj.type.income") : e.type === "reminder" ? t("proj.type.reminder") : t("proj.type.plan")}</p>
                    </div>
                  </div>
                  {e.amount && <CurrencyDisplay value={Number(e.amount)} currency={cur} tone={e.type === "income" ? "income" : "expense"} className="shrink-0 text-sm font-semibold" />}
                </li>
              ))}
            </ul>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
