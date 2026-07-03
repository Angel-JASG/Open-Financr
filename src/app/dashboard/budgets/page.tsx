"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Plus, Trash2 } from "lucide-react"
import { formatCurrency } from "@/lib/utils"
import { toast } from "sonner"

const triggerClass = "inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 h-9"

type Budget = { id: string; amount: string; month: number; year: number; categoryId: string | null; category: { id: string; name: string; color: string } | null; actual: number }
type Category = { id: string; name: string; type: string }

export default function BudgetsPage() {
  const router = useRouter()
  const [budgets, setBudgets] = useState<Budget[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const now = new Date()

  useEffect(() => {
    fetch("/api/budgets").then((r) => r.json()).then(setBudgets)
    fetch("/api/categories").then((r) => r.json()).then(setCategories)
  }, [])

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setLoading(true)
    const form = new FormData(e.currentTarget)
    const res = await fetch("/api/budgets", {
      method: "POST",
      body: JSON.stringify({
        amount: parseFloat(form.get("amount") as string),
        month: parseInt(form.get("month") as string),
        year: parseInt(form.get("year") as string),
        categoryId: form.get("categoryId") || null,
      }),
      headers: { "Content-Type": "application/json" },
    })
    setLoading(false)
    if (res.ok) { toast.success("Presupuesto creado"); setOpen(false); router.refresh() } else toast.error("Error")
  }

  async function deleteBudget(id: string) { await fetch(`/api/budgets/${id}`, { method: "DELETE" }); router.refresh() }

  const expenseCats = categories.filter((c) => c.type === "expense")
  const currentMonthBudgets = budgets.filter((b) => b.month === now.getMonth() + 1 && b.year === now.getFullYear())

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Presupuestos</h1>
          <p className="text-muted-foreground">Controla tus gastos por categoría</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger className={triggerClass}><Plus className="h-4 w-4" /> Nuevo presupuesto</DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Nuevo presupuesto</DialogTitle></DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2"><Label>Monto</Label><Input name="amount" type="number" step="0.01" required /></div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2"><Label>Mes</Label>
                  <select name="month" defaultValue={now.getMonth() + 1} className="flex h-9 w-full rounded-lg border border-input bg-background px-3 py-1 text-sm">
                    {["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"].map((n, i) => <option key={i} value={i + 1}>{n}</option>)}
                  </select>
                </div>
                <div className="space-y-2"><Label>Año</Label><Input name="year" type="number" defaultValue={now.getFullYear()} required /></div>
              </div>
              <div className="space-y-2"><Label>Categoría</Label>
                <select name="categoryId" className="flex h-9 w-full rounded-lg border border-input bg-background px-3 py-1 text-sm">
                  <option value="">Sin categoría (presupuesto general)</option>
                  {expenseCats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <Button type="submit" className="w-full" disabled={loading}>{loading ? "Creando..." : "Crear presupuesto"}</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader><CardTitle>Presupuesto {now.toLocaleDateString("es-MX", { month: "long", year: "numeric" })}</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          {currentMonthBudgets.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">Sin presupuestos este mes. Crea uno para empezar.</p>
          ) : (
            currentMonthBudgets.map((b) => {
              const budgetAmount = Number(b.amount)
              const actual = b.actual || 0
              const percent = budgetAmount > 0 ? Math.min(100, (actual / budgetAmount) * 100) : 0
              const overBudget = actual > budgetAmount
              return (
                <div key={b.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      {b.category && <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: b.category.color }} />}
                      <span>{b.category?.name || "General"}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`text-xs ${overBudget ? "text-red-600 font-semibold" : "text-muted-foreground"}`}>
                        {formatCurrency(actual)} / {formatCurrency(budgetAmount)}
                      </span>
                      <span className={`text-xs font-bold ${overBudget ? "text-red-600" : "text-emerald-600"}`}>
                        {percent.toFixed(0)}%
                      </span>
                      <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => deleteBudget(b.id)}><Trash2 className="h-3 w-3" /></Button>
                    </div>
                  </div>
                  <div className="w-full h-2.5 bg-muted rounded-full overflow-hidden">
                    <div className={`h-2.5 rounded-full transition-all ${overBudget ? "bg-red-500" : percent > 80 ? "bg-amber-500" : "bg-emerald-500"}`} style={{ width: `${percent}%` }} />
                  </div>
                </div>
              )
            })
          )}
        </CardContent>
      </Card>
    </div>
  )
}
