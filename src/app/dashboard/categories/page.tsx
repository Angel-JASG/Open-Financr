"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Plus, Pencil, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

type Category = { id: string; name: string; type: string; color: string }

const PRESET_COLORS = ["#10b981", "#ef4444", "#3b82f6", "#f59e0b", "#8b5cf6", "#ec4899", "#06b6d4", "#f97316", "#84cc16", "#6366f1"]

export default function CategoriesPage() {
  const router = useRouter()
  const [categories, setCategories] = useState<Category[]>([])
  const [open, setOpen] = useState(false)
  const [editCat, setEditCat] = useState<Category | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => { fetch("/api/categories").then((r) => r.json()).then(setCategories) }, [])

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    const form = new FormData(e.currentTarget)
    const data = { name: form.get("name"), type: form.get("type"), color: form.get("color") }
    const url = editCat ? `/api/categories/${editCat.id}` : "/api/categories"
    const method = editCat ? "PUT" : "POST"
    const res = await fetch(url, { method, body: JSON.stringify(data), headers: { "Content-Type": "application/json" } })
    setLoading(false)
    if (res.ok) { toast.success(editCat ? "Categoría actualizada" : "Categoría creada"); setOpen(false); setEditCat(null); router.refresh() }
    else toast.error("Error")
  }

  async function deleteCat(id: string) {
    await fetch(`/api/categories/${id}`, { method: "DELETE" })
    toast.success("Eliminada")
    router.refresh()
  }

  const incomeCats = categories.filter((c) => c.type === "income")
  const expenseCats = categories.filter((c) => c.type === "expense")

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Categorías</h1>
          <p className="text-muted-foreground">Organiza tus ingresos y gastos</p>
        </div>
        <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) setEditCat(null) }}>
          <DialogTrigger className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 h-9">
            <Plus className="h-4 w-4" /> Nueva categoría
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>{editCat ? "Editar" : "Nueva"} categoría</DialogTitle></DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2"><Label>Nombre</Label><Input name="name" required defaultValue={editCat?.name} /></div>
              <div className="space-y-2">
                <Label>Tipo</Label>
                <Select name="type" defaultValue={editCat?.type || "expense"}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="income">Ingreso</SelectItem><SelectItem value="expense">Gasto</SelectItem></SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Color</Label>
                <div className="flex flex-wrap gap-2">
                  {PRESET_COLORS.map((c) => (
                    <label key={c} className="cursor-pointer">
                      <input type="radio" name="color" value={c} defaultChecked={editCat?.color === c || (!editCat && c === PRESET_COLORS[0])} className="peer sr-only" />
                      <div className={cn("h-7 w-7 rounded-full border-2 border-transparent peer-checked:border-foreground", c === "#10b981" && "bg-emerald-500", c === "#ef4444" && "bg-red-500", c === "#3b82f6" && "bg-blue-500", c === "#f59e0b" && "bg-amber-500", c === "#8b5cf6" && "bg-violet-500", c === "#ec4899" && "bg-pink-500", c === "#06b6d4" && "bg-cyan-500", c === "#f97316" && "bg-orange-500", c === "#84cc16" && "bg-lime-500", c === "#6366f1" && "bg-indigo-500")} />
                    </label>
                  ))}
                </div>
              </div>
              <Button type="submit" className="w-full" disabled={loading}>{loading ? "Guardando..." : editCat ? "Actualizar" : "Crear"}</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-emerald-600">Ingresos</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {incomeCats.map((c) => (
              <div key={c.id} className="flex items-center justify-between border-b pb-2 last:border-0">
                <div className="flex items-center gap-2">
                  <div className="h-3 w-3 rounded-full" style={{ backgroundColor: c.color }} />
                  <span className="text-sm">{c.name}</span>
                </div>
                <div className="flex gap-1">
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => { setEditCat(c); setOpen(true) }}><Pencil className="h-3 w-3" /></Button>
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => deleteCat(c.id)}><Trash2 className="h-3 w-3" /></Button>
                </div>
              </div>
            ))}
            {incomeCats.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">Sin categorías de ingreso</p>}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-red-600">Gastos</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {expenseCats.map((c) => (
              <div key={c.id} className="flex items-center justify-between border-b pb-2 last:border-0">
                <div className="flex items-center gap-2">
                  <div className="h-3 w-3 rounded-full" style={{ backgroundColor: c.color }} />
                  <span className="text-sm">{c.name}</span>
                </div>
                <div className="flex gap-1">
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => { setEditCat(c); setOpen(true) }}><Pencil className="h-3 w-3" /></Button>
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => deleteCat(c.id)}><Trash2 className="h-3 w-3" /></Button>
                </div>
              </div>
            ))}
            {expenseCats.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">Sin categorías de gasto</p>}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
