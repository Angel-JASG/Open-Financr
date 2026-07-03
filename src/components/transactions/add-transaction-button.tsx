"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Plus } from "lucide-react"
import { toast } from "sonner"

const triggerClass = "inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 h-9"
const selectClass = "flex h-9 w-full rounded-lg border border-input bg-background px-3 py-1 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"

interface Props {
  accounts: { id: string; name: string }[]
  categories: { id: string; name: string; type: string }[]
  projectId?: string
}

export function AddTransactionButton({ accounts, categories, projectId }: Props) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [type, setType] = useState("expense")
  const filteredCategories = categories.filter((c) => c.type === type)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    const form = new FormData(e.currentTarget)
    const res = await fetch("/api/transactions", {
      method: "POST",
      body: JSON.stringify({
        type, amount: parseFloat(form.get("amount") as string),
        description: form.get("description"),
        date: form.get("date") || new Date().toISOString().split("T")[0],
        accountId: form.get("accountId"),
        categoryId: form.get("categoryId") || null,
        projectId: projectId || null, tags: [],
      }),
      headers: { "Content-Type": "application/json" },
    })
    setLoading(false)
    if (res.ok) { toast.success("Transacción creada"); setOpen(false); router.refresh() }
    else toast.error("Error al crear")
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger className={triggerClass + (projectId ? " px-3 py-1.5 h-8 text-xs" : "")}>
        <Plus className="h-4 w-4" />{projectId ? " Nueva" : " Nueva transacción"}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[460px]">
        <DialogHeader><DialogTitle>Nueva transacción</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex gap-2">
            <Button type="button" variant={type === "expense" ? "default" : "outline"} className="flex-1" onClick={() => setType("expense")}>Gasto</Button>
            <Button type="button" variant={type === "income" ? "default" : "outline"} className="flex-1" onClick={() => setType("income")}>Ingreso</Button>
          </div>
          <div className="space-y-2"><Label htmlFor="amount">Monto</Label><Input id="amount" name="amount" type="number" step="0.01" required placeholder="0.00" /></div>
          <div className="space-y-2"><Label htmlFor="desc">Descripción</Label><Input id="desc" name="description" placeholder="Ej: Supermercado" /></div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2"><Label htmlFor="date">Fecha</Label><Input id="date" name="date" type="date" required defaultValue={new Date().toISOString().split("T")[0]} /></div>
            <div className="space-y-2">
              <Label htmlFor="accountId">Cuenta</Label>
              <select name="accountId" id="accountId" required className={selectClass}>
                <option value="">Seleccionar...</option>
                {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="categoryId">Categoría</Label>
            <select name="categoryId" id="categoryId" className={selectClass}>
              <option value="">Sin categoría</option>
              {filteredCategories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <Button type="submit" className="w-full" disabled={loading}>{loading ? "Guardando..." : "Crear transacción"}</Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
