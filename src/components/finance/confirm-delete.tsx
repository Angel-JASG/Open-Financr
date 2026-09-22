"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { toast } from "sonner"
import { Trash2 } from "lucide-react"
import { useT } from "@/components/i18n-provider"

/** Standard icon delete button + confirm dialog. Replaces ad-hoc deletes. */
export function ConfirmDelete({
  name,
  onConfirm,
  title,
}: {
  name: string
  onConfirm: () => Promise<Response> | Promise<void>
  title?: string
}) {
  const router = useRouter()
  const t = useT()
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const label = title ?? t("confirm.delete")

  async function run() {
    setBusy(true)
    try {
      const res = await onConfirm()
      if (res instanceof Response && !res.ok) throw new Error()
      toast.success(t("confirm.deleted"))
      setOpen(false)
      router.refresh()
    } catch {
      toast.error(t("confirm.error"))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        aria-label={t("confirm.aria", { title: label, name })}
        className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted transition-colors hover:bg-danger-soft hover:text-danger"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </DialogTrigger>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{label}</DialogTitle>
          <DialogDescription>
            {t("confirm.body", { name })}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" size="sm" onClick={() => setOpen(false)} disabled={busy}>
            {t("confirm.cancel")}
          </Button>
          <Button variant="destructive" size="sm" onClick={run} disabled={busy}>
            {busy ? t("confirm.deleting") : t("confirm.delete")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
