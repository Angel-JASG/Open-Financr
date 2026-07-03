"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

const triggerClass = "inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 h-9"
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
    if (res.ok) { toast.success(editNote ? "Actualizada" : "Creada"); setOpen(false); setEditNote(null); router.refresh() }
    else toast.error("Error")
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
    setNotes((p) => p.filter((n) => n.id !== id)); toast.success("Eliminada")
  }

  return (
    <div className="space-y-6 h-[calc(100vh-8rem)] flex flex-col">
      <div className="flex items-center justify-between shrink-0">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Pizarrón</h1>
          <p className="text-muted-foreground">Arrastra las notas libremente por el espacio</p>
        </div>
        <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) setEditNote(null) }}>
          <DialogTrigger className={triggerClass}><Plus className="h-4 w-4" /> Nueva nota</DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>{editNote ? "Editar" : "Nueva"} nota</DialogTitle></DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <Input name="title" placeholder="Título" required defaultValue={editNote?.title} />
              <Textarea name="content" placeholder="Contenido..." rows={6} defaultValue={editNote?.content || ""} />
              <div className="flex gap-2">
                {NOTE_COLORS.map((c) => (
                  <label key={c} className="cursor-pointer">
                    <input type="radio" name="color" value={c} defaultChecked={editNote?.color === c || (!editNote && c === NOTE_COLORS[0])} className="sr-only peer" />
                    <div className={cn("h-6 w-6 rounded border-2 border-transparent peer-checked:border-foreground", c.split(" ")[0])} />
                  </label>
                ))}
              </div>
              <Button type="submit" className="w-full" disabled={loading}>{loading ? "Guardando..." : editNote ? "Actualizar" : "Crear"}</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div ref={boardRef} className="flex-1 relative rounded-lg border bg-muted/20 overflow-hidden min-h-[500px]">
        {notes.length === 0 ? (
          <div className="absolute inset-0 flex items-center justify-center text-muted-foreground">Haz clic en Nueva nota para empezar tu pizarrón</div>
        ) : (
          notes.map((note) => (
            <div
              key={note.id}
              className={cn(
                "absolute rounded-lg border shadow-md p-3 w-48 min-h-[120px] flex flex-col transition-shadow select-none",
                note.color || NOTE_COLORS[0],
                dragging === note.id ? "shadow-xl z-50 cursor-grabbing opacity-90" : "cursor-grab hover:shadow-lg"
              )}
              style={{ left: note.noteX, top: note.noteY }}
              onMouseDown={(e) => handleMouseDown(e, note.id)}
            >
              <div className="flex items-start justify-between gap-1 mb-1">
                <p className="text-sm font-semibold truncate flex-1">{note.title}</p>
                <div className="flex gap-0.5 shrink-0" onMouseDown={(e) => e.stopPropagation()}>
                  <Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => { setEditNote(note); setOpen(true) }}>
                    <svg className="h-3 w-3" viewBox="0 0 15 15"><path d="M11.8536 1.14645C11.6583 0.951184 11.3417 0.951184 11.1465 1.14645L3.71455 8.57836C3.62459 8.66832 3.55263 8.77461 3.50251 8.89155L2.04044 12.303C1.9599 12.491 2.00189 12.709 2.14646 12.8536C2.29103 12.9981 2.50905 13.0401 2.69697 12.9596L6.10847 11.4975C6.2254 11.4474 6.3317 11.3754 6.42166 11.2855L13.8536 3.85355C14.0488 3.65829 14.0488 3.34171 13.8536 3.14645L11.8536 1.14645Z" fill="currentColor"/></svg>
                  </Button>
                  <Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => deleteNote(note.id)}>
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </div>
              <p className="text-xs flex-1 whitespace-pre-wrap overflow-hidden">{note.content || "Sin contenido"}</p>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
