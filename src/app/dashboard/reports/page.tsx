"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { formatCurrency } from "@/lib/utils"
import { FileText, TrendingUp, TrendingDown, Download } from "lucide-react"
import { toast } from "sonner"
import jsPDF from "jspdf"
import "jspdf-autotable"
import { IncomeReportTab } from "@/components/reports/income-report"

export default function ReportsPage() {
  const [data, setData] = useState({ income: 0, expense: 0, accounts: [] as any[], categories: [] as any[], transactions: [] as any[] })
  const net = data.income - data.expense

  useEffect(() => {
    async function load() {
      const [txRes, accRes, catRes] = await Promise.all([
        fetch("/api/transactions"), fetch("/api/accounts"), fetch("/api/categories"),
      ])
      const tx = await txRes.json()
      setData({
        income: tx.filter((t: any) => t.type === "income").reduce((s: number, t: any) => s + Number(t.amount), 0),
        expense: tx.filter((t: any) => t.type === "expense").reduce((s: number, t: any) => s + Number(t.amount), 0),
        accounts: await accRes.json(),
        categories: await catRes.json(),
        transactions: tx,
      })
    }
    load()
  }, [])

  function exportCSV() {
    const headers = "Fecha,Tipo,Monto,Descripción,Categoría,Cuenta\n"
    const rows = data.transactions.map((t: any) =>
      `${new Date(t.date).toLocaleDateString("es-MX")},${t.type === "income" ? "Ingreso" : "Gasto"},${Number(t.amount)},${t.description || ""},${t.category?.name || ""},${t.account?.name || ""}`
    ).join("\n")
    const blob = new Blob([headers + rows], { type: "text/csv" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url; a.download = "reporte_financiero.csv"; a.click()
    URL.revokeObjectURL(url)
    toast.success("CSV descargado")
  }

  function exportPDF() {
    const doc = new jsPDF()
    doc.setFontSize(18)
    doc.text("Reporte Financiero - Open Financr", 14, 20)
    doc.setFontSize(12)
    doc.text(`Generado: ${new Date().toLocaleDateString("es-MX")}`, 14, 30)
    doc.text(`Ingresos totales: ${formatCurrency(data.income)}`, 14, 40)
    doc.text(`Gastos totales: ${formatCurrency(data.expense)}`, 14, 48)
    doc.text(`Neto: ${formatCurrency(net)}`, 14, 56)

    if (data.accounts.length > 0) {
      doc.text("Cuentas:", 14, 70)
      ;(doc as any).autoTable({
        startY: 74,
        head: [["Cuenta", "Tipo", "Balance"]],
        body: data.accounts.map((a: any) => [a.name, a.type, formatCurrency(Number(a.balance))]),
      })
    }

    if (data.transactions.length > 0) {
      const finalY = (doc as any).lastAutoTable?.finalY || 74
      doc.text("Transacciones:", 14, finalY + 8)
      ;(doc as any).autoTable({
        startY: finalY + 12,
        head: [["Fecha", "Tipo", "Monto", "Descripción"]],
        body: data.transactions.slice(0, 50).map((t: any) => [
          new Date(t.date).toLocaleDateString("es-MX"),
          t.type === "income" ? "Ingreso" : "Gasto",
          formatCurrency(Number(t.amount)),
          t.description || "",
        ]),
      })
    }

    doc.save("reporte_financiero.pdf")
    toast.success("PDF descargado")
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Reportes</h1>
          <p className="text-muted-foreground">Visualiza y exporta el estado de tus finanzas</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={exportCSV}>
            <Download className="h-4 w-4 mr-2" />CSV
          </Button>
          <Button size="sm" onClick={exportPDF}>
            <FileText className="h-4 w-4 mr-2" />PDF
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">P&L</CardTitle><FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="space-y-1 text-sm">
              <div className="flex justify-between"><span className="text-muted-foreground">Ingresos</span><span className="text-emerald-600">{formatCurrency(data.income)}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Gastos</span><span className="text-red-600">{formatCurrency(data.expense)}</span></div>
              <div className="flex justify-between font-semibold pt-1 border-t"><span>Neto</span><span className={net >= 0 ? "text-emerald-600" : "text-red-600"}>{formatCurrency(net)}</span></div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Ingresos totales</CardTitle><TrendingUp className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent><p className="text-2xl font-bold text-emerald-600">{formatCurrency(data.income)}</p></CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Gastos totales</CardTitle><TrendingDown className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent><p className="text-2xl font-bold text-red-600">{formatCurrency(data.expense)}</p></CardContent>
        </Card>
      </div>

      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">General</TabsTrigger>
          <TabsTrigger value="income">Ingresos</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6 mt-6">
          {data.accounts.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Resumen de cuentas</CardTitle>
                <CardDescription>{data.accounts.length} cuentas activas</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {data.accounts.map((a: any) => (
                    <div key={a.id} className="flex justify-between items-center border-b pb-2 last:border-0">
                      <span className="text-sm">{a.name} <span className="text-xs text-muted-foreground capitalize">({a.type})</span></span>
                      <span className={`text-sm font-semibold ${Number(a.balance) >= 0 ? "text-emerald-600" : "text-red-600"}`}>{formatCurrency(Number(a.balance))}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="income" className="mt-6">
          <IncomeReportTab />
        </TabsContent>
      </Tabs>
    </div>
  )
}
