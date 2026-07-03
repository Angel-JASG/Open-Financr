"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Plus, FileText, Trash2, Download } from "lucide-react"
import { formatCurrency, formatDate } from "@/lib/utils"
import { toast } from "sonner"
import jsPDF from "jspdf"

const triggerClass = "inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 h-9"

export default function InvoicesPage() {
  const router = useRouter()
  const [invoices, setInvoices] = useState<any[]>([])
  const [clients, setClients] = useState<any[]>([])
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    fetch("/api/invoices").then((r) => r.json()).then(setInvoices)
    fetch("/api/clients").then((r) => r.json()).then(setClients)
  }, [])

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setLoading(true)
    const form = new FormData(e.currentTarget)
    const res = await fetch("/api/invoices", {
      method: "POST",
      body: JSON.stringify({
        type: "income", clientName: form.get("clientName"), clientRfc: form.get("clientRfc"),
        concept: form.get("concept"), subtotal: parseFloat(form.get("subtotal") as string),
        issuedAt: form.get("issuedAt") || new Date().toISOString(),
      }),
      headers: { "Content-Type": "application/json" },
    })
    setLoading(false)
    if (res.ok) { toast.success("Factura creada"); setOpen(false); router.refresh() } else toast.error("Error")
  }

  async function deleteInvoice(id: string) { await fetch(`/api/invoices/${id}`, { method: "DELETE" }); router.refresh() }

  function downloadPDF(inv: any) {
    const doc = new jsPDF()
    doc.setFontSize(20)
    doc.text("FACTURA", 105, 20, { align: "center" })
    doc.setFontSize(10)
    doc.text(`Folio: ${inv.folio}`, 14, 35)
    doc.text(`Fecha: ${formatDate(inv.issuedAt)}`, 14, 42)
    doc.text(`Cliente: ${inv.clientName}`, 14, 49)
    if (inv.clientRfc) doc.text(`RFC: ${inv.clientRfc}`, 14, 56)
    doc.text(`Concepto: ${inv.concept}`, 14, 63)
    doc.text(`Subtotal: ${formatCurrency(Number(inv.subtotal))}`, 14, 73)
    doc.text(`IVA (16%): ${formatCurrency(Number(inv.iva))}`, 14, 80)
    doc.setFontSize(12)
    doc.text(`Total: ${formatCurrency(Number(inv.total))}`, 14, 90)
    doc.save(`factura_${inv.folio}.pdf`)
    toast.success("PDF descargado")
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Facturación</h1>
          <p className="text-muted-foreground">Emite facturas electrónicas</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger className={triggerClass}><Plus className="h-4 w-4" /> Nueva factura</DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader><DialogTitle>Nueva factura</DialogTitle></DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2"><Label>Cliente</Label><Input name="clientName" required placeholder="Razón social" /></div>
                <div className="space-y-2"><Label>RFC</Label><Input name="clientRfc" placeholder="XAXX010101000" /></div>
              </div>
              <div className="space-y-2"><Label>Concepto</Label><Input name="concept" required placeholder="Servicios profesionales" /></div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2"><Label>Subtotal</Label><Input name="subtotal" type="number" step="0.01" required /></div>
                <div className="space-y-2"><Label>Fecha</Label><Input name="issuedAt" type="date" defaultValue={new Date().toISOString().split("T")[0]} /></div>
              </div>
              <Button type="submit" className="w-full" disabled={loading}>{loading ? "Creando..." : "Crear factura"}</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card><CardHeader className="pb-2"><CardTitle className="text-xs text-muted-foreground">Emitidas</CardTitle></CardHeader><CardContent><p className="text-2xl font-bold">{invoices.length}</p></CardContent></Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-xs text-muted-foreground">Total facturado</CardTitle></CardHeader><CardContent><p className="text-2xl font-bold text-emerald-600">{formatCurrency(invoices.reduce((s, i) => s + Number(i.total), 0))}</p></CardContent></Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-xs text-muted-foreground">Pendientes</CardTitle></CardHeader><CardContent><p className="text-2xl font-bold text-amber-600">{invoices.filter((i) => i.status === "pending").length}</p></CardContent></Card>
      </div>

      <div className="space-y-2">
        {invoices.map((inv) => (
          <Card key={inv.id}>
            <CardContent className="flex items-center justify-between p-4">
              <div className="flex items-center gap-4">
                <FileText className="h-8 w-8 text-muted-foreground" />
                <div>
                  <p className="font-semibold">Folio: {inv.folio}</p>
                  <p className="text-sm text-muted-foreground">{inv.clientName} {inv.clientRfc && `· ${inv.clientRfc}`}</p>
                  <p className="text-xs text-muted-foreground">{inv.concept} · {formatDate(inv.issuedAt)}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <p className="font-semibold">{formatCurrency(Number(inv.total))}</p>
                  <Badge variant={inv.status === "paid" ? "default" : "outline"} className="text-[10px]">{inv.status === "paid" ? "Pagada" : "Pendiente"}</Badge>
                </div>
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => downloadPDF(inv)}><Download className="h-4 w-4" /></Button>
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => deleteInvoice(inv.id)}><Trash2 className="h-4 w-4" /></Button>
              </div>
            </CardContent>
          </Card>
        ))}
        {invoices.length === 0 && <Card><CardContent className="py-12 text-center text-muted-foreground">Sin facturas. Crea tu primera factura.</CardContent></Card>}
      </div>
    </div>
  )
}
