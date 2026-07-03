import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { redirect, notFound } from "next/navigation"
import { serialize } from "@/lib/serialize"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { formatCurrency, formatDate } from "@/lib/utils"
import { ProjectChart } from "@/components/projects/project-chart"
import { ArrowUpRight, ArrowDownRight, Wallet, Columns3, StickyNote, Calendar } from "lucide-react"
import { ProjectAddTx } from "@/components/projects/project-add-tx"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"

type Params = Promise<{ id: string }>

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

  const monthly: Record<string, { income: number; expense: number }> = {}
  for (const t of project.transactions) {
    const m = new Date(t.date).toLocaleDateString("es-MX", { year: "numeric", month: "short" })
    if (!monthly[m]) monthly[m] = { income: 0, expense: 0 }
    if (t.type === "income") monthly[m].income += Number(t.amount)
    else monthly[m].expense += Number(t.amount)
  }
  const chartData = Object.entries(monthly).sort((a, b) => a[0].localeCompare(b[0])).map(([m, d]) => ({ month: m, ingresos: d.income, gastos: d.expense }))

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <a href="/dashboard/projects" className="inline-flex items-center justify-center rounded-lg px-3 py-1.5 text-sm hover:bg-muted">&larr; Proyectos</a>
      </div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{project.name}</h1>
          {project.description && <p className="text-muted-foreground">{project.description}</p>}
        </div>
        <ProjectAddTx accounts={serialize(accounts)} categories={serialize(categories)} projectId={project.id} />
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card><CardHeader className="pb-2"><CardTitle className="text-xs text-muted-foreground">Presupuesto</CardTitle></CardHeader><CardContent><p className="text-lg font-bold">{formatCurrency(Number(project.budget), user.activeOrg.currency)}</p></CardContent></Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-xs text-muted-foreground">Ingresos</CardTitle></CardHeader><CardContent><p className="text-lg font-bold text-emerald-600">{formatCurrency(income, user.activeOrg.currency)}</p></CardContent></Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-xs text-muted-foreground">Gastos</CardTitle></CardHeader><CardContent><p className="text-lg font-bold text-red-600">{formatCurrency(expenses, user.activeOrg.currency)}</p></CardContent></Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-xs text-muted-foreground">Rentabilidad</CardTitle></CardHeader><CardContent><p className={`text-lg font-bold ${profit >= 0 ? "text-emerald-600" : "text-red-600"}`}>{formatCurrency(profit, user.activeOrg.currency)}</p></CardContent></Card>
      </div>

      <Tabs defaultValue="transactions">
        <TabsList className="flex-wrap h-auto gap-1">
          <TabsTrigger value="transactions"><ArrowDownRight className="h-3.5 w-3.5 mr-1" />Transacciones</TabsTrigger>
          <TabsTrigger value="chart">Gráfica</TabsTrigger>
          <TabsTrigger value="kanban"><Columns3 className="h-3.5 w-3.5 mr-1" />Kanban ({project.tasks.length})</TabsTrigger>
          <TabsTrigger value="notes"><StickyNote className="h-3.5 w-3.5 mr-1" />Notas ({project.notes.length})</TabsTrigger>
          <TabsTrigger value="calendar"><Calendar className="h-3.5 w-3.5 mr-1" />Eventos ({project.events.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="transactions" className="mt-4">
          <Card>
            <CardContent className="p-0">
              <div className="divide-y">
                {project.transactions.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-12">Sin transacciones en este proyecto</p>
                ) : project.transactions.map((t) => (
                  <div key={t.id} className="flex items-center justify-between p-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-muted">
                        {t.type === "income" ? <ArrowUpRight className="h-4 w-4 text-emerald-500" /> : <ArrowDownRight className="h-4 w-4 text-red-500" />}
                      </div>
                      <div>
                        <p className="text-sm font-medium">{t.description || t.category?.name || "Sin descripción"}</p>
                        <p className="text-xs text-muted-foreground">{t.category?.name} · {t.account.name} · {formatDate(t.date)}</p>
                      </div>
                    </div>
                    <span className={`text-sm font-semibold ${t.type === "income" ? "text-emerald-600" : "text-red-600"}`}>
                      {t.type === "income" ? "+" : "-"}{formatCurrency(Number(t.amount), user.activeOrg.currency)}
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="chart" className="mt-4">
          <Card><CardHeader><CardTitle>Evolución mensual</CardTitle></CardHeader><CardContent><ProjectChart data={chartData} /></CardContent></Card>
        </TabsContent>

        <TabsContent value="kanban" className="mt-4">
          <div className="grid gap-4 md:grid-cols-3">
            {(["todo", "in_progress", "done"] as const).map((status) => {
              const statusTasks = project.tasks.filter((t) => t.status === status)
              return (
                <Card key={status}>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">{status === "todo" ? "Por hacer" : status === "in_progress" ? "En progreso" : "Hecho"}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {statusTasks.map((t) => (
                      <div key={t.id} className="flex items-center gap-2 text-sm border-b pb-2 last:border-0">
                        <Badge variant="outline" className="text-[10px] px-1 py-0 capitalize">{t.priority === "high" ? "Alta" : t.priority === "medium" ? "Media" : "Baja"}</Badge>
                        <span className="truncate">{t.title}</span>
                      </div>
                    ))}
                    {statusTasks.length === 0 && <p className="text-xs text-muted-foreground text-center py-4">Vacío</p>}
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </TabsContent>

        <TabsContent value="notes" className="mt-4">
          <div className="grid gap-4 md:grid-cols-3">
            {project.notes.map((n) => (
              <Card key={n.id} className={n.color ? `border-2 ${n.color.includes("bg-") ? "" : "border-amber-200"}` : "border-amber-200 bg-amber-50 dark:bg-amber-950"}>
                <CardHeader className="pb-1"><CardTitle className="text-sm">{n.title}</CardTitle></CardHeader>
                <CardContent>
                  <p className="text-xs whitespace-pre-wrap">{n.content || "Sin contenido"}</p>
                  <p className="text-[10px] text-muted-foreground mt-2">{formatDate(n.updatedAt)}</p>
                </CardContent>
              </Card>
            ))}
            {project.notes.length === 0 && <Card className="col-span-full"><CardContent className="py-8 text-center text-muted-foreground text-sm">Sin notas en este proyecto</CardContent></Card>}
          </div>
        </TabsContent>

        <TabsContent value="calendar" className="mt-4">
          <div className="space-y-2">
            {project.events.map((e) => (
              <Card key={e.id}>
                <CardContent className="flex items-center justify-between p-4">
                  <div className="flex items-center gap-3">
                    <div className={`h-9 w-9 rounded-full flex items-center justify-center text-xs font-bold ${e.type === "bill" ? "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300" : e.type === "income" ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300" : "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300"}`}>
                      {new Date(e.date).getDate()}
                    </div>
                    <div>
                      <p className="text-sm font-medium">{e.title}</p>
                      <p className="text-xs text-muted-foreground">{formatDate(e.date)} · {e.type === "bill" ? "Pago" : e.type === "income" ? "Ingreso" : e.type === "reminder" ? "Recordatorio" : "Plan"}</p>
                    </div>
                  </div>
                  {e.amount && <span className={`text-sm font-semibold ${e.type === "income" ? "text-emerald-600" : "text-red-600"}`}>{formatCurrency(Number(e.amount))}</span>}
                </CardContent>
              </Card>
            ))}
            {project.events.length === 0 && <Card><CardContent className="py-8 text-center text-muted-foreground text-sm">Sin eventos en este proyecto</CardContent></Card>}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
