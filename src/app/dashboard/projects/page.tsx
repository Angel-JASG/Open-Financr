import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { formatCurrency } from "@/lib/utils"
import { FolderKanban } from "lucide-react"
import { CreateProjectDialog } from "@/components/projects/create-project-dialog"

export default async function ProjectsPage() {
  const session = await auth()
  if (!session?.user?.id) redirect("/login")

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    include: { activeOrg: true },
  })
  if (!user) redirect("/login")

  const projects = await prisma.project.findMany({
    where: { organizationId: user.activeOrgId },
    include: { transactions: { select: { type: true, amount: true } } },
  })

  const projectsWithProfit = projects.map((p) => {
    const income = p.transactions.filter((t) => t.type === "income").reduce((s, t) => s + Number(t.amount), 0)
    const expenses = p.transactions.filter((t) => t.type === "expense").reduce((s, t) => s + Number(t.amount), 0)
    return { ...p, income, expenses, profit: income - expenses }
  })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Proyectos</h1>
          <p className="text-muted-foreground">Analiza la rentabilidad de tus proyectos</p>
        </div>
        <CreateProjectDialog />
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {projectsWithProfit.map((p) => (
          <Link key={p.id} href={`/dashboard/projects/${p.id}`} className="block transition-transform hover:scale-[1.02]">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <FolderKanban className="h-4 w-4" />{p.name}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {p.description && <p className="text-sm text-muted-foreground">{p.description}</p>}
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div><span className="text-muted-foreground">Ingresos:</span><p className="font-semibold text-emerald-600">{formatCurrency(p.income, user.activeOrg.currency)}</p></div>
                <div><span className="text-muted-foreground">Gastos:</span><p className="font-semibold text-red-600">{formatCurrency(p.expenses, user.activeOrg.currency)}</p></div>
              </div>
              <div className="pt-2 border-t">
                <span className="text-sm text-muted-foreground">Rentabilidad:</span>
                <p className={`text-lg font-bold ${p.profit >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                  {formatCurrency(p.profit, user.activeOrg.currency)}
                </p>
              </div>
            </CardContent>
          </Card>
          </Link>
        ))}
        {projects.length === 0 && (
          <Card className="col-span-full"><CardContent className="py-12 text-center text-muted-foreground">No hay proyectos. Crea uno para empezar a trackear rentabilidad.</CardContent></Card>
        )}
      </div>
    </div>
  )
}
