"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { formatCurrency } from "@/lib/utils"
import { FileText, TrendingUp, TrendingDown, Download, Wallet, AlertTriangle } from "lucide-react"
import { toast } from "sonner"
import jsPDF from "jspdf"
import autoTable from "jspdf-autotable"
import { IncomeReportTab } from "@/components/reports/income-report"
import { PageHeader, Metric, SectionHeader, EmptyState } from "@/components/finance/primitives"
import { CurrencyDisplay } from "@/components/finance/currency-display"
import { convert, missingRateCurrencies } from "@/lib/fx"
import { useT, useLocale } from "@/components/i18n-provider"

type ReportAccount = { id: string; name: string; type: string; balance: number | string; currency: string }
type ReportCategory = { id: string; name: string }
type ReportTransaction = {
  id: string
  type: string
  amount: number | string
  description: string | null
  date: string
  account?: { currency?: string; name?: string }
  category?: { name?: string }
}
type ReportData = {
  income: number
  expense: number
  base: string
  rates: Record<string, number>
  accounts: ReportAccount[]
  categories: ReportCategory[]
  transactions: ReportTransaction[]
}
type AutoTableDoc = jsPDF & { lastAutoTable?: { finalY: number } }

export default function ReportsPage() {
  const t = useT()
  const locale = useLocale()
  const [data, setData] = useState<ReportData>({ income: 0, expense: 0, base: "MXN", rates: {}, accounts: [], categories: [], transactions: [] })
  const net = data.income - data.expense
  const missingCurrencies = missingRateCurrencies(data.rates, [
    ...data.accounts.map((a) => a.currency),
    ...data.transactions.map((x) => x.account?.currency),
  ]).filter((c) => c !== data.base)

  useEffect(() => {
    async function load() {
      const [txRes, accRes, catRes, ratesRes, orgRes] = await Promise.all([
        fetch("/api/transactions"), fetch("/api/accounts"), fetch("/api/categories"),
        fetch("/api/market?type=rates"), fetch("/api/organizations"),
      ])
      const tx = (await txRes.json()) as ReportTransaction[]
      const rates = (await ratesRes.json())?.rates ?? { USD: 1 }
      const org = await orgRes.json()
      const base = org?.active?.currency ?? "MXN"
      const toBase = (amount: number, from: string) => convert(amount, from, base, rates)
      setData({
        income: tx.filter((x) => x.type === "income").reduce((s, x) => s + toBase(Number(x.amount), x.account?.currency ?? base), 0),
        expense: tx.filter((x) => x.type === "expense").reduce((s, x) => s + toBase(Number(x.amount), x.account?.currency ?? base), 0),
        base,
        rates,
        accounts: (await accRes.json()) as ReportAccount[],
        categories: (await catRes.json()) as ReportCategory[],
        transactions: tx,
      })
    }
    void load()
  }, [])

  function exportCSV() {
    const headers = "Fecha,Tipo,Monto,Descripción,Categoría,Cuenta\n"
    const rows = data.transactions.map((x) =>
      `${new Date(x.date).toLocaleDateString(locale)},${x.type === "income" ? t("reports.typeIncome") : t("reports.typeExpense")},${Number(x.amount)},${x.description || ""},${x.category?.name || ""},${x.account?.name || ""}`
    ).join("\n")
    const blob = new Blob([headers + rows], { type: "text/csv" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url; a.download = "reporte_financiero.csv"; a.click()
    URL.revokeObjectURL(url)
    toast.success(t("reports.csvDone"))
  }

  function exportPDF() {
    const doc = new jsPDF()
    doc.setFontSize(18)
    doc.text(t("reports.pdfTitle"), 14, 20)
    doc.setFontSize(12)
    doc.text(t("reports.pdfGenerated", { date: new Date().toLocaleDateString(locale) }), 14, 30)
    doc.text(t("reports.pdfIncome", { v: formatCurrency(data.income, data.base) }), 14, 40)
    doc.text(t("reports.pdfExpense", { v: formatCurrency(data.expense, data.base) }), 14, 48)
    doc.text(t("reports.pdfNet", { v: formatCurrency(net, data.base) }), 14, 56)

    if (data.accounts.length > 0) {
      doc.text(t("reports.pdfAccounts"), 14, 70)
      autoTable(doc, {
        startY: 74,
        head: [[t("reports.col.account"), t("reports.col.type"), t("reports.col.balance")]],
        body: data.accounts.map((a) => [a.name, a.type, formatCurrency(convert(Number(a.balance), a.currency, data.base, data.rates), data.base)]),
      })
    }

    if (data.transactions.length > 0) {
      const finalY = (doc as AutoTableDoc).lastAutoTable?.finalY || 74
      doc.text(t("reports.pdfTransactions"), 14, finalY + 8)
      autoTable(doc, {
        startY: finalY + 12,
        head: [["Fecha", "Tipo", "Monto", "Descripción"]],
        body: data.transactions.slice(0, 50).map((x) => [
          new Date(x.date).toLocaleDateString(locale),
          x.type === "income" ? t("reports.typeIncome") : t("reports.typeExpense"),
          formatCurrency(Number(x.amount)),
          x.description || "",
        ]),
      })
    }

    doc.save("reporte_financiero.pdf")
    toast.success(t("reports.pdfDone"))
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("reports.title")}
        description={t("reports.desc")}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={exportCSV} aria-label={t("reports.exportCsv")}>
              <Download className="h-4 w-4 mr-2" aria-hidden />CSV
            </Button>
            <Button size="sm" onClick={exportPDF} aria-label={t("reports.exportPdf")}>
              <FileText className="h-4 w-4 mr-2" aria-hidden />PDF
            </Button>
          </>
        }
      />

      {missingCurrencies.length > 0 && (
        <div role="status" className="flex items-start gap-2.5 rounded-lg border border-warning/30 bg-warning-soft px-4 py-3">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden />
          <p className="text-sm text-muted">{t("fx.missing", { currencies: missingCurrencies.join(", ") })}</p>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        <section aria-label={t("reports.periodBalance")} className="rounded-lg border border-line bg-surface p-4 shadow-card">
          <Metric
            label={t("reports.periodBalance")}
            value={<CurrencyDisplay value={net} currency={data.base} tone={net >= 0 ? "income" : "expense"} />}
            sub={
              <span className="flex flex-wrap gap-x-3">
                <span>{t("reports.income")} <CurrencyDisplay value={data.income} currency={data.base} tone="income" /></span>
                <span>{t("reports.expenses")} <CurrencyDisplay value={data.expense} currency={data.base} tone="expense" /></span>
              </span>
            }
          />
        </section>
        <section aria-label={t("reports.totalIncome")} className="rounded-lg border border-line bg-surface p-4 shadow-card">
          <Metric
            label={t("reports.totalIncome")}
            value={<CurrencyDisplay value={data.income} currency={data.base} tone="income" />}
            sub={<span className="inline-flex items-center gap-1 text-income"><TrendingUp className="h-3.5 w-3.5" aria-hidden />{t("reports.incomeSub")}</span>}
          />
        </section>
        <section aria-label={t("reports.totalExpenses")} className="rounded-lg border border-line bg-surface p-4 shadow-card">
          <Metric
            label={t("reports.totalExpenses")}
            value={<CurrencyDisplay value={data.expense} currency={data.base} tone="expense" />}
            sub={<span className="inline-flex items-center gap-1 text-expense"><TrendingDown className="h-3.5 w-3.5" aria-hidden />{t("reports.expenseSub")}</span>}
          />
        </section>
      </div>

      <Tabs defaultValue="overview">
        <TabsList aria-label={t("reports.tabsAria")}>
          <TabsTrigger value="overview">{t("reports.tab.overview")}</TabsTrigger>
          <TabsTrigger value="income">{t("reports.tab.income")}</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-4 space-y-6">
          {data.accounts.length > 0 ? (
            <section aria-label={t("reports.accounts.title")} className="rounded-lg border border-line bg-surface shadow-card">
              <div className="px-4 pt-4 pb-2">
                <SectionHeader title={t("reports.accounts.title")} description={t("reports.accounts.count", { n: data.accounts.length })} />
              </div>
              <div className="overflow-hidden">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-y border-line bg-muted-faint text-left text-[13px] text-muted">
                      <th scope="col" className="px-4 py-2 font-medium">{t("reports.col.account")}</th>
                      <th scope="col" className="hidden px-4 py-2 font-medium md:table-cell">{t("reports.col.type")}</th>
                      <th scope="col" className="px-4 py-2 text-right font-medium">{t("reports.col.balance")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.accounts.map((a) => (
                      <tr key={a.id} className="border-b border-soft last:border-0">
                        <td className="px-4 py-2.5 font-medium">{a.name}</td>
                        <td className="hidden px-4 py-2.5 text-muted capitalize md:table-cell">{a.type}</td>
                        <td className="px-4 py-2.5 text-right">
                          <CurrencyDisplay
                            value={convert(Number(a.balance), a.currency, data.base, data.rates)}
                            currency={data.base}
                            tone={Number(a.balance) >= 0 ? "income" : "expense"}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ) : (
            <div className="rounded-lg border border-line bg-surface shadow-card">
              <EmptyState icon={Wallet} title={t("reports.noAccounts.title")} hint={t("reports.noAccounts.hint")} />
            </div>
          )}
        </TabsContent>

        <TabsContent value="income" className="mt-4">
          <IncomeReportTab />
        </TabsContent>
      </Tabs>
    </div>
  )
}
