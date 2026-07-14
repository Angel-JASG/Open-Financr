"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Progress } from "@/components/ui/progress"
import { formatCurrency } from "@/lib/utils"
import { Plus, Trash2, Edit2, Target, PiggyBank, TrendingUp, Calculator } from "lucide-react"
import { toast } from "sonner"
import { SimulatorWidget } from "@/components/simulator-widget"

interface Goal {
  id: string
  name: string
  targetAmount: number
  currentAmount: number
  deadline: string | null
  type: string
  createdAt: string
}

const triggerClass = "inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 h-9"
const GOAL_ICONS: Record<string, typeof Target> = { savings: PiggyBank, investment: TrendingUp, debt: Target }
const GOAL_LABELS: Record<string, string> = { savings: "Ahorro", investment: "Inversión", debt: "Deuda" }

export default function GoalsPage() {
  const router = useRouter()
  const [goals, setGoals] = useState<Goal[]>([])
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Goal | null>(null)

  const [form, setForm] = useState({ name: "", targetAmount: "", currentAmount: "", deadline: "", type: "savings" })

  useEffect(() => {
    fetch("/api/goals").then((r) => r.json()).then(setGoals)
  }, [])

  function resetForm() {
    setForm({ name: "", targetAmount: "", currentAmount: "", deadline: "", type: "savings" })
    setEditing(null)
  }

  function openEdit(g: Goal) {
    setEditing(g)
    setForm({
      name: g.name,
      targetAmount: g.targetAmount.toString(),
      currentAmount: g.currentAmount.toString(),
      deadline: g.deadline ? g.deadline.slice(0, 10) : "",
      type: g.type,
    })
    setOpen(true)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const payload = {
      name: form.name,
      targetAmount: parseFloat(form.targetAmount),
      currentAmount: parseFloat(form.currentAmount || "0"),
      deadline: form.deadline || null,
      type: form.type,
    }
    const url = editing ? `/api/goals/${editing.id}` : "/api/goals"
    const method = editing ? "PUT" : "POST"
    const res = await fetch(url, { method, body: JSON.stringify(payload), headers: { "Content-Type": "application/json" } })
    if (res.ok) {
      toast.success(editing ? "Meta actualizada" : "Meta creada")
      setOpen(false)
      resetForm()
      const updated = await fetch("/api/goals").then((r) => r.json())
      setGoals(updated)
    } else toast.error("Error al guardar")
  }

  async function deleteGoal(id: string) {
    const res = await fetch(`/api/goals/${id}`, { method: "DELETE" })
    if (res.ok) { toast.success("Eliminado"); setGoals((p) => p.filter((g) => g.id !== id)) }
    else toast.error("Error")
  }

  function daysUntil(dateStr: string | null) {
    if (!dateStr) return null
    const days = Math.ceil((new Date(dateStr).getTime() - Date.now()) / 86400000)
    return days
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Metas financieras</h1>
          <p className="text-muted-foreground">Visualiza y gestiona tus objetivos de ahorro, inversión y deuda</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger className={triggerClass} onClick={() => { resetForm(); setOpen(true) }}><Plus className="h-4 w-4" /> Nueva meta</DialogTrigger>
          <DialogContent className="sm:max-w-[480px]">
            <DialogHeader><DialogTitle>{editing ? "Editar meta" : "Nueva meta"}</DialogTitle></DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2"><Label>Nombre</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Fondo de emergencia, Auto nuevo, etc." required /></div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2"><Label>Meta ($)</Label><Input value={form.targetAmount} onChange={(e) => setForm({ ...form, targetAmount: e.target.value })} type="number" step="0.01" required /></div>
                <div className="space-y-2"><Label>Progreso actual ($)</Label><Input value={form.currentAmount} onChange={(e) => setForm({ ...form, currentAmount: e.target.value })} type="number" step="0.01" required /></div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2"><Label>Tipo</Label>
                  <select className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                    <option value="savings">Ahorro</option>
                    <option value="investment">Inversión</option>
                    <option value="debt">Pago de deuda</option>
                  </select>
                </div>
                <div className="space-y-2"><Label>Fecha límite</Label><Input value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} type="date" /></div>
              </div>
              <Button type="submit" className="w-full">{editing ? "Guardar cambios" : "Crear meta"}</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {goals.length === 0 ? (
        <Card><CardContent className="py-16 text-center text-muted-foreground">
          <Target className="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p>Sin metas configuradas.</p>
          <p className="text-sm mt-1">Crea tu primera meta para empezar a visualizar tu progreso.</p>
        </CardContent></Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {goals.map((g) => {
            const progress = Math.min(100, (g.currentAmount / g.targetAmount) * 100)
            const remaining = g.targetAmount - g.currentAmount
            const dLeft = daysUntil(g.deadline)
            const Icon = GOAL_ICONS[g.type] || Target
            return (
              <Card key={g.id} className="relative overflow-hidden">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Icon className="h-4 w-4 text-muted-foreground" />
                      <CardTitle className="text-sm font-medium">{g.name}</CardTitle>
                    </div>
                    <Badge variant="outline" className="text-[10px]">{GOAL_LABELS[g.type] || g.type}</Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div>
                    <div className="flex items-baseline justify-between mb-1">
                      <span className="text-2xl font-bold">{formatCurrency(g.currentAmount)}</span>
                      <span className="text-xs text-muted-foreground">de {formatCurrency(g.targetAmount)}</span>
                    </div>
                    <Progress value={progress} className="h-2" />
                    <div className="flex justify-between mt-1 text-xs text-muted-foreground">
                      <span>{progress.toFixed(0)}%</span>
                      <span>Faltan {formatCurrency(remaining)}</span>
                    </div>
                  </div>
                  {dLeft !== null && (
                    <p className={`text-xs ${dLeft < 0 ? "text-red-500" : dLeft < 30 ? "text-amber-500" : "text-muted-foreground"}`}>
                      {dLeft < 0 ? `Venció hace ${Math.abs(dLeft)} días` : `${dLeft} días restantes`}
                    </p>
                  )}
                  <div className="flex gap-2 pt-1">
                    <Button variant="ghost" size="sm" className="h-8 gap-1" onClick={() => openEdit(g)}><Edit2 className="h-3 w-3" /> Editar</Button>
                    <Button variant="ghost" size="sm" className="h-8 gap-1 text-red-600 hover:text-red-700" onClick={() => deleteGoal(g.id)}><Trash2 className="h-3 w-3" /> Eliminar</Button>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      <div className="pt-4">
        <SimulatorWidget />
      </div>
    </div>
  )
}
