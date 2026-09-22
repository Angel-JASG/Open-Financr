"use client"

import { useState, useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Trash2, StickyNote, Pencil } from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { PageHeader, EmptyState } from "@/components/finance/primitives"
import { CreateDialog } from "@/components/finance/create-dialog"
import { FormField } from "@/components/finance/form-field"
import { useT } from "@/components/i18n-provider"

// ponytail: colores guardados en DB como dato de usuario (exentos de tokens)
const NOTE_COLORS = [
  "bg-amber-100 dark:bg-amber-950 border-amber-300 dark:border-amber-700",
  "bg-emerald-100 dark:bg-emerald-950 border-emerald-300 dark:border-emerald-700",
  "bg-blue-100 dark:bg-blue-950 border-blue-300 dark:border-blue-700",
  "bg-pink-100 dark:bg-pink-950 border-pink-300 dark:border-pink-700",
  "bg-violet-100 dark:bg-violet-950 border-violet-300 dark:border-violet-700",
  "bg-cyan-100 dark:bg-cyan-950 border-cyan-300 dark:border-cyan-700",
]

type Note = { id: string; title: string; content: string; color: string; noteX: number; noteY: number }

export default function NotesPage() {
  const router = useRouter()
  const t = useT()
  const [notes, setNotes] = useState<Note[]>([])
  const [open, setOpen] = useState(false)
  const [editNote, setEditNote] = useState<Note | null>(null)
  const [loading, setLoading] = useState(false)
  const [dragging, setDragging] = useState<string | null>(null)
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 })
  const boardRef = useRef<HTMLDivElement>(null)

  useEffect(() => { fetch("/api/notes").then((r) => r.json()).then(setNotes) }, [])

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setLoading(true)
    const form = new FormData(e.currentTarget)
    const res = await fetch(editNote ? `/api/notes/${editNote.id}` : "/api/notes", {
      method: editNote ? "PUT" : "POST",
      body: JSON.stringify({
        title: form.get("title"), content: form.get("content"), color: form.get("color"),
        noteX: Math.random() * 400 + 40, noteY: Math.random() * 300 + 40,
      }),
      headers: { "Content-Type": "application/json" },
    })
    setLoading(false)
    if (res.ok) { toast.success(editNote ? t("notes.updated") : t("notes.created")); setOpen(false); setEditNote(null); router.refresh() }
    else toast.error(t("notes.error"))
  }

  function handleMouseDown(e: React.MouseEvent, noteId: string) {
    if ((e.target as HTMLElement).closest("button")) return
    e.preventDefault()
    const note = notes.find((n) => n.id === noteId)
    if (!note) return
    setDragging(noteId)
    setDragOffset({ x: e.clientX - note.noteX, y: e.clientY - note.noteY })
  }

  useEffect(() => {
    if (!dragging) return
    function onMove(e: MouseEvent) {
      setNotes((prev) => prev.map((n) =>
        n.id === dragging ? { ...n, noteX: e.clientX - dragOffset.x, noteY: e.clientY - dragOffset.y } : n
      ))
    }
    function onUp() {
      const note = notes.find((n) => n.id === dragging)
      if (note) {
        fetch(`/api/notes/${dragging}`, {
          method: "PUT",
          body: JSON.stringify({ noteX: note.noteX, noteY: note.noteY }),
          headers: { "Content-Type": "application/json" },
        })
      }
      setDragging(null)
    }
    window.addEventListener("mousemove", onMove)
    window.addEventListener("mouseup", onUp)
    return () => { window.removeEventListener("mousemove", onMove); window.removeEventListener("mouseup", onUp) }
  }, [dragging, dragOffset, notes])

  async function deleteNote(id: string) {
    await fetch(`/api/notes/${id}`, { method: "DELETE" })
    setNotes((p) => p.filter((n) => n.id !== id)); toast.success(t("notes.deleted"))
  }

  return (
    <div className="flex h-[calc(100vh-8rem)] flex-col space-y-5">
      <PageHeader
        title={t("notes.title")}
        description={t("notes.desc")}
        actions={
          <CreateDialog
            label={t("notes.new")}
            title={editNote ? t("notes.edit") : t("notes.new")}
            description={editNote ? t("notes.editDesc") : t("notes.newDesc")}
            open={open}
            onOpenChange={(v) => { setOpen(v); if (!v) setEditNote(null) }}
          >
            <form onSubmit={handleSubmit} className="space-y-3 pt-1">
              <FormField label={t("notes.field.title")} htmlFor="note-title">
                <Input id="note-title" name="title" placeholder={t("notes.field.title")} required defaultValue={editNote?.title} />
              </FormField>
              <FormField label={t("notes.field.content")} htmlFor="note-content">
                <Textarea id="note-content" name="content" placeholder={t("notes.field.contentPlaceholder")} rows={5} defaultValue={editNote?.content || ""} />
              </FormField>
              <FormField label={t("notes.field.color")}>
                <div className="flex gap-2">
                  {NOTE_COLORS.map((c) => (
                    <label key={c} className="cursor-pointer">
                      <input type="radio" name="color" value={c} defaultChecked={editNote?.color === c || (!editNote && c === NOTE_COLORS[0])} className="sr-only peer" aria-label={t("notes.colorAria")} />
                      <div className={cn("h-6 w-6 rounded-md border border-line peer-checked:ring-2 peer-checked:ring-primary peer-checked:ring-offset-1", c.split(" ")[0])} />
                    </label>
                  ))}
                </div>
              </FormField>
              <Button type="submit" className="w-full" disabled={loading}>{loading ? t("notes.save") : editNote ? t("notes.update") : t("notes.create")}</Button>
            </form>
          </CreateDialog>
        }
      />

      <div ref={boardRef} className="relative min-h-[500px] flex-1 overflow-hidden rounded-lg border border-line bg-muted-faint">
        {notes.length === 0 ? (
          <div className="absolute inset-0 flex items-center justify-center">
            <EmptyState icon={StickyNote} title={t("notes.empty.title")} hint={t("notes.empty.hint")} />
          </div>
        ) : (
          notes.map((note) => (
            <article
              key={note.id}
              aria-label={note.title}
              className={cn(
                "absolute flex min-h-[120px] w-48 flex-col rounded-lg border p-3 shadow-card select-none",
                note.color || NOTE_COLORS[0],
                dragging === note.id ? "z-50 cursor-grabbing opacity-90 shadow-xl" : "cursor-grab"
              )}
              style={{ left: note.noteX, top: note.noteY }}
              onMouseDown={(e) => handleMouseDown(e, note.id)}
            >
              <div className="mb-1 flex items-start justify-between gap-1">
                <h3 className="flex-1 truncate text-sm font-medium">{note.title}</h3>
                <div className="flex shrink-0 gap-0.5" onMouseDown={(e) => e.stopPropagation()}>
                  <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => { setEditNote(note); setOpen(true) }} aria-label={t("notes.editAria", { title: note.title })}>
                    <Pencil className="h-3 w-3" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-6 w-6 hover:bg-danger-soft hover:text-danger" onClick={() => deleteNote(note.id)} aria-label={t("notes.deleteAria", { title: note.title })}>
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </div>
              <p className="flex-1 overflow-hidden text-[13px] whitespace-pre-wrap text-muted">{note.content || t("notes.noContent")}</p>
            </article>
          ))
        )}
      </div>
    </div>
  )
}
