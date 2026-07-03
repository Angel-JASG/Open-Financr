"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Plus } from "lucide-react"
import { toast } from "sonner"

const triggerClass = "inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 h-9"

export function CreateProjectDialog() {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    const form = new FormData(e.currentTarget)
    const res = await fetch("/api/projects", {
      method: "POST",
      body: JSON.stringify({ name: form.get("name"), description: form.get("description"), budget: parseFloat(form.get("budget") as string) || 0 }),
      headers: { "Content-Type": "application/json" },
    })
    setLoading(false)
    if (res.ok) { toast.success("Proyecto creado"); setOpen(false); router.refresh() } else toast.error("Error")
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger className={triggerClass}>
        <Plus className="h-4 w-4" /> Nuevo proyecto
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Nuevo proyecto</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2"><Label htmlFor="name">Nombre</Label><Input id="name" name="name" required /></div>
          <div className="space-y-2"><Label htmlFor="description">Descripción</Label><Textarea id="description" name="description" /></div>
          <div className="space-y-2"><Label htmlFor="budget">Presupuesto</Label><Input id="budget" name="budget" type="number" step="0.01" /></div>
          <Button type="submit" className="w-full" disabled={loading}>{loading ? "Creando..." : "Crear proyecto"}</Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
