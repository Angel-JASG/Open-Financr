"use client"

import { useState } from "react"
import { Plus, type LucideIcon } from "lucide-react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { cn } from "@/lib/utils"

/** Standard "Nuevo…" trigger + dialog shell. Unifies all create dialogs. */
export function CreateDialog({
  label,
  title,
  description,
  open: controlledOpen,
  onOpenChange,
  children,
  size = "sm",
  icon: Icon = Plus,
}: {
  label: string
  title: string
  description?: string
  open?: boolean
  onOpenChange?: (open: boolean) => void
  children: React.ReactNode
  size?: "sm" | "xs"
  icon?: LucideIcon
}) {
  const [internal, setInternal] = useState(false)
  const open = controlledOpen ?? internal
  const setOpen = onOpenChange ?? setInternal

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {/* DialogTrigger renders its own <button>; style it directly, never nest <Button> */}
      <DialogTrigger
        className={cn(
          "inline-flex items-center justify-center gap-1.5 rounded-md bg-primary font-medium text-primary-foreground transition-colors hover:bg-primary/90",
          size === "sm" ? "h-8 px-3 text-[13px]" : "h-7 px-2.5 text-xs"
        )}
      >
        <Icon className="h-3.5 w-3.5" aria-hidden />
        {label}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[460px]">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  )
}
