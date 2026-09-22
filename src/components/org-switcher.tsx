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
import { useT } from "@/components/i18n-provider"

type Org = { id: string; name: string; type: string; _count: { members: number } }
type MemberOrg = { organization: Org; role: string }

export function OrgSwitcher() {
  const { data: session } = useSession()
  const router = useRouter()
  const t = useT()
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
      toast.success(t("org.created"))
      setOpenCreate(false)
      window.location.reload()
    } else {
      toast.error(t("org.createError"))
    }
  }

  return (
    <div className="flex items-center gap-2">
      <DropdownMenu>
        <DropdownMenuTrigger
          className="inline-flex h-8 w-full items-center gap-2 rounded-md border border-line bg-background px-2.5 text-[13px] font-medium transition-colors hover:bg-hover"
        >
          <span
            aria-hidden
            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded text-[10px] font-bold ${
              activeOrg?.type === "business" ? "bg-info-soft text-info" : "bg-primary-soft text-primary"
            }`}
          >
            {(activeOrg?.name || "?").charAt(0).toUpperCase()}
          </span>
          <span className="min-w-0 flex-1 truncate text-left">{activeOrg?.name || "…"}</span>
          <span className="shrink-0 rounded-full bg-muted-faint px-1.5 py-0.5 text-[10px] font-medium text-muted">
            {activeOrg?.type === "business" ? t("dashboard.business") : t("dashboard.personal")}
          </span>
          <ChevronsUpDown className="h-3 w-3 shrink-0 opacity-50" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-60 border-line bg-elevated">
          <div className="px-2 py-1.5 text-xs font-semibold text-muted">{t("org.menuTitle")}</div>
          <DropdownMenuSeparator />
          {orgs.map((m) => (
            <DropdownMenuItem
              key={m.organization.id}
              onClick={() => switchOrg(m.organization.id)}
              className="flex items-center justify-between"
            >
              <div className="flex items-center gap-2">
                <Building2 className="h-4 w-4 text-muted" />
                <div>
                  <p className="text-sm font-medium">{m.organization.name}</p>
                  <p className="text-xs text-muted capitalize">{m.organization.type === "business" ? t("dashboard.business") : t("dashboard.personal")}</p>
                </div>
              </div>
              {activeOrg?.id === m.organization.id && <Check className="h-4 w-4 text-primary" />}
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator />
          <Dialog open={openCreate} onOpenChange={setOpenCreate}>
            <DialogTrigger>
              <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="cursor-pointer">
                <Plus className="h-4 w-4 mr-2" />
                {t("org.new")}
              </DropdownMenuItem>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>{t("org.new")}</DialogTitle></DialogHeader>
              <form onSubmit={createOrg} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="org-name">{t("org.field.name")}</Label>
                  <Input id="org-name" name="name" placeholder={t("org.field.namePlaceholder")} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="org-type">{t("org.field.type")}</Label>
                  <Select name="type" defaultValue="personal">
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="personal">{t("dashboard.personal")}</SelectItem>
                      <SelectItem value="business">{t("dashboard.business")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? t("org.creating") : t("org.create")}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
