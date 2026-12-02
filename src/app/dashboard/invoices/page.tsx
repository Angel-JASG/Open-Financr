import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { ReceiptText } from "lucide-react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { formatDate } from "@/lib/utils"
import { PageHeader, EmptyState } from "@/components/finance/primitives"
import { CurrencyDisplay } from "@/components/finance/currency-display"
import { CreateInvoiceDialog } from "@/components/invoices/create-invoice-dialog"
import { getT } from "@/lib/i18n-server"
import { Disclaimer } from "@/components/finance/disclaimer"

export default async function InvoicesPage() {
  const session = await auth()
  if (!session?.user?.id) redirect("/login")
  const user = await prisma.user.findUnique({ where: { id: session.user.id }, include: { activeOrg: true } })
  if (!user) redirect("/login")
  const orgId = user.activeOrgId

  const [invoices, clients] = await Promise.all([
    prisma.invoice.findMany({ where: { organizationId: orgId }, include: { client: true }, orderBy: { issuedAt: "desc" } }),
    prisma.client.findMany({ where: { organizationId: orgId }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ])
  const cur = user.activeOrg.currency
  const now = new Date()
  const t = await getT()

  return (
    <div className="animate-rise space-y-4">
      <Disclaimer textKey="disclaimer.invoices" />
      <PageHeader
        title={t("inv.title")}
        description={t("inv.desc")}
        actions={<CreateInvoiceDialog clients={clients} />}
      />

      {invoices.length === 0 ? (
        <div className="rounded-lg border border-line bg-surface shadow-card">
          <EmptyState
            icon={ReceiptText}
            title={t("inv.empty.title")}
            hint={t("inv.empty.hint")}
            action={<CreateInvoiceDialog clients={clients} />}
          />
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-line bg-surface shadow-card">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="pl-4">{t("inv.col.folio")}</TableHead>
                <TableHead>{t("inv.col.client")}</TableHead>
                <TableHead className="hidden sm:table-cell">{t("inv.col.issued")}</TableHead>
                <TableHead className="hidden lg:table-cell">{t("inv.col.due")}</TableHead>
                <TableHead>{t("inv.col.status")}</TableHead>
                <TableHead className="pr-4 text-right">{t("inv.col.amount")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {invoices.map((inv) => {
                const overdue = inv.status === "pending" && inv.dueAt && new Date(inv.dueAt) < now
                const badge = inv.status === "paid"
                  ? { label: t("inv.status.paid"), className: "border-0 bg-success-soft text-success" }
                  : overdue
                    ? { label: t("inv.status.overdue"), className: "border-0 bg-danger-soft text-danger" }
                    : inv.status === "cancelled"
                      ? { label: t("inv.status.cancelled"), className: "border-0 bg-muted-faint text-muted" }
                      : { label: t("inv.status.pending"), className: "border-0 bg-warning-soft text-warning" }
                return (
                  <TableRow key={inv.id}>
                    <TableCell className="pl-4">
                      <p className="tnum text-[13.5px] font-medium">{inv.folio}</p>
                      <p className="text-xs text-muted sm:hidden">{formatDate(inv.issuedAt)}</p>
                    </TableCell>
                    <TableCell>
                      <p className="max-w-44 truncate text-[13.5px] font-medium">{inv.client?.name || inv.clientName}</p>
                      <p className="max-w-44 truncate text-xs text-muted">{inv.concept}</p>
                    </TableCell>
                    <TableCell className="hidden text-[13px] text-muted sm:table-cell">{formatDate(inv.issuedAt)}</TableCell>
                    <TableCell className="hidden text-[13px] text-muted lg:table-cell">{inv.dueAt ? formatDate(inv.dueAt) : "—"}</TableCell>
                    <TableCell>
                      <Badge className={badge.className}>{badge.label}</Badge>
                    </TableCell>
                    <TableCell className="pr-4 text-right">
                      <CurrencyDisplay value={Number(inv.total)} currency={cur} className="text-[13.5px] font-semibold" />
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      )}
      {invoices.length > 0 && (
        <p className="tnum text-xs text-muted" role="status">
          {invoices.length !== 1 ? t("inv.countMany", { n: invoices.length }) : t("inv.countOne", { n: invoices.length })}
        </p>
      )}
    </div>
  )
}
