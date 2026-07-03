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

export function CreateAccountDialog() {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    const form = new FormData(e.currentTarget)
    const res = await fetch("/api/accounts", {
      method: "POST",
      body: JSON.stringify({ name: form.get("name"), type: form.get("type"), balance: parseFloat(form.get("balance") as string) || 0 }),
      headers: { "Content-Type": "application/json" },
    })
    setLoading(false)
    if (res.ok) { toast.success("Cuenta creada"); setOpen(false); router.refresh() }
    else toast.error("Error al crear cuenta")
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger className={triggerClass}>
        <Plus className="h-4 w-4" /> Nueva cuenta
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Nueva cuenta</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2"><Label htmlFor="name">Nombre</Label><Input id="name" name="name" placeholder="Banco Principal" required /></div>
          <div className="space-y-2"><Label htmlFor="acc-type">Tipo</Label>
            <select name="type" id="acc-type" defaultValue="bank" className={selectClass}>
              <option value="bank">Banco</option>
              <option value="cash">Efectivo</option>
              <option value="credit">Crédito</option>
              <option value="investment">Inversión</option>
            </select>
          </div>
          <div className="space-y-2"><Label htmlFor="balance">Balance inicial</Label><Input id="balance" name="balance" type="number" step="0.01" placeholder="0.00" /></div>
          <Button type="submit" className="w-full" disabled={loading}>{loading ? "Creando..." : "Crear cuenta"}</Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
