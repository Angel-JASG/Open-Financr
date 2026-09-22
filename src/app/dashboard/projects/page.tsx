import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import Link from "next/link"
import { FolderKanban } from "lucide-react"
import { CreateProjectDialog } from "@/components/projects/create-project-dialog"
import { PageHeader, EmptyState } from "@/components/finance/primitives"
import { CurrencyDisplay } from "@/components/finance/currency-display"
import { getT } from "@/lib/i18n-server"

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

  const t = await getT()

  return (
    <div className="animate-rise space-y-4">
      <PageHeader
        title={t("proj.title")}
        description={t("proj.desc")}
        actions={<CreateProjectDialog />}
      />
      {projects.length === 0 ? (
        <div className="rounded-lg border border-line bg-surface shadow-card">
          <EmptyState
            icon={FolderKanban}
            title={t("proj.empty.title")}
            hint={t("proj.empty.hint")}
            action={<CreateProjectDialog />}
          />
        </div>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {projectsWithProfit.map((p) => (
            <li key={p.id}>
              <Link
                href={`/dashboard/projects/${p.id}`}
                aria-label={t("proj.viewAria", { name: p.name })}
                className="block rounded-lg border border-line bg-surface p-4 shadow-card transition-colors hover:border-muted"
              >
                <div className="flex items-center gap-2">
                  <span aria-hidden className="flex h-8 w-8 items-center justify-center rounded-md bg-muted-faint text-muted">
                    <FolderKanban className="h-4 w-4" />
                  </span>
                  <p className="truncate text-sm font-medium">{p.name}</p>
                </div>
                {p.description && <p className="mt-2 truncate text-[13px] text-muted">{p.description}</p>}
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <div>
                    <p className="text-xs text-muted">{t("proj.income")}</p>
                    <CurrencyDisplay value={p.income} currency={user.activeOrg.currency} tone="income" className="text-sm font-semibold" />
                  </div>
                  <div>
                    <p className="text-xs text-muted">{t("proj.expenses")}</p>
                    <CurrencyDisplay value={p.expenses} currency={user.activeOrg.currency} tone="expense" className="text-sm font-semibold" />
                  </div>
                </div>
                <div className="mt-3 border-t border-soft pt-3">
                  <p className="text-xs text-muted">{t("proj.profit")}</p>
                  <CurrencyDisplay
                    value={p.profit}
                    currency={user.activeOrg.currency}
                    tone={p.profit >= 0 ? "income" : "expense"}
                    className="tnum mt-0.5 text-xl font-semibold tracking-tight"
                  />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
