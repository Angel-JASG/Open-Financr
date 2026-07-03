"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { useSession } from "next-auth/react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Building2, Plus, Check, ChevronsUpDown } from "lucide-react"
import { toast } from "sonner"

type Org = { id: string; name: string; type: string; _count: { members: number } }
type MemberOrg = { organization: Org; role: string }

export function OrgSwitcher() {
  const { data: session } = useSession()
  const router = useRouter()
  const [orgs, setOrgs] = useState<MemberOrg[]>([])
  const [activeOrg, setActiveOrg] = useState<Org | null>(null)
  const [openCreate, setOpenCreate] = useState(false)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    fetch("/api/organizations")
      .then((r) => r.json())
      .then((data) => {
        setOrgs(data.memberships || [])
        setActiveOrg(data.active)
      })
  }, [])

  async function switchOrg(orgId: string) {
    const res = await fetch("/api/organizations/switch", {
      method: "POST",
      body: JSON.stringify({ orgId }),
      headers: { "Content-Type": "application/json" },
    })
    if (res.ok) {
      router.refresh()
      window.location.reload()
    }
  }

  async function createOrg(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    const form = new FormData(e.currentTarget)
    const res = await fetch("/api/organizations", {
      method: "POST",
      body: JSON.stringify({ name: form.get("name"), type: form.get("type") }),
      headers: { "Content-Type": "application/json" },
    })
    setLoading(false)
    if (res.ok) {
      toast.success("Organización creada")
      setOpenCreate(false)
      window.location.reload()
    } else {
      toast.error("Error al crear organización")
    }
  }

  return (
    <div className="flex items-center gap-2">
      <DropdownMenu>
        <DropdownMenuTrigger
          className="inline-flex h-8 items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-input bg-background px-3 text-xs font-medium shadow-sm hover:bg-accent hover:text-accent-foreground"
        >
          <Building2 className="h-3.5 w-3.5" />
          <span className="max-w-[120px] truncate">{activeOrg?.name || "..."}</span>
          <ChevronsUpDown className="h-3 w-3 opacity-50" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-56">
          <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground">Organizaciones</div>
          <DropdownMenuSeparator />
          {orgs.map((m) => (
            <DropdownMenuItem
              key={m.organization.id}
              onClick={() => switchOrg(m.organization.id)}
              className="flex items-center justify-between"
            >
              <div className="flex items-center gap-2">
                <Building2 className="h-4 w-4" />
                <div>
                  <p className="text-sm font-medium">{m.organization.name}</p>
                  <p className="text-xs text-muted-foreground capitalize">{m.organization.type === "business" ? "Empresa" : "Personal"}</p>
                </div>
              </div>
              {activeOrg?.id === m.organization.id && <Check className="h-4 w-4 text-emerald-500" />}
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator />
          <Dialog open={openCreate} onOpenChange={setOpenCreate}>
            <DialogTrigger>
              <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="cursor-pointer">
                <Plus className="h-4 w-4 mr-2" />
                Nueva organización
              </DropdownMenuItem>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Nueva organización</DialogTitle></DialogHeader>
              <form onSubmit={createOrg} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="org-name">Nombre</Label>
                  <Input id="org-name" name="name" placeholder="Mi Empresa" required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="org-type">Tipo</Label>
                  <Select name="type" defaultValue="personal">
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="personal">Personal</SelectItem>
                      <SelectItem value="business">Empresa</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? "Creando..." : "Crear organización"}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
