"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Plus, Trash2, GripVertical, ArrowLeft, ArrowRight } from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { DndContext, closestCorners, PointerSensor, useSensor, useSensors, DragEndEvent, useDroppable } from "@dnd-kit/core"
import { SortableContext, verticalListSortingStrategy, useSortable } from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"

const triggerClass = "inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 h-9"

type Task = { id: string; title: string; description: string | null; status: string; priority: string; dueDate: string | null }
const PRIORITY_COLORS: Record<string, string> = { low: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300", medium: "bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300", high: "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300" }
const COLUMN_COLORS: Record<string, string> = { todo: "border-t-slate-400 dark:border-t-slate-600", in_progress: "border-t-amber-400 dark:border-t-amber-500", done: "border-t-emerald-400 dark:border-t-emerald-500" }

function DroppableColumn({ id, children }: { id: string; children: React.ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id })
  return (
    <div ref={setNodeRef} className={`space-y-2 min-h-[100px] rounded-lg border border-dashed p-2 transition-colors ${isOver ? "border-primary bg-primary/5" : "border-muted-foreground/25"}`}>
      {children}
    </div>
  )
}

function SortableTask({ task, onDelete, onMoveLeft, onMoveRight }: { task: Task; onDelete: (id: string) => void; onMoveLeft: (id: string) => void; onMoveRight: (id: string) => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: task.id })
  const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.5 : 1 }

  return (
    <Card ref={setNodeRef} style={style} className={cn("border-t-2", COLUMN_COLORS[task.status])}>
      <CardContent className="p-3">
        <div className="flex items-start gap-2">
          <div {...attributes} {...listeners} className="mt-0.5 cursor-grab active:cursor-grabbing touch-none shrink-0">
            <GripVertical className="h-4 w-4 text-muted-foreground" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium">{task.title}</p>
            <div className="flex items-center gap-1.5 mt-1.5">
              <Badge className={cn("text-[10px] px-1.5 py-0 font-normal", PRIORITY_COLORS[task.priority] || "")}>
                {task.priority === "high" ? "Alta" : task.priority === "medium" ? "Media" : "Baja"}
              </Badge>
              <Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => onMoveLeft(task.id)} title="Mover izquierda">
                <ArrowLeft className="h-3 w-3" />
              </Button>
              <Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => onMoveRight(task.id)} title="Mover derecha">
                <ArrowRight className="h-3 w-3" />
              </Button>
              <Button variant="ghost" size="icon" className="h-5 w-5 ml-auto" onClick={() => onDelete(task.id)}>
                <Trash2 className="h-3 w-3" />
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export default function KanbanPage() {
  const router = useRouter()
  const [tasks, setTasks] = useState<Task[]>([])
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const tasksRef = useRef(tasks)
  tasksRef.current = tasks

  useEffect(() => {
    fetch("/api/tasks").then((r) => r.json()).then(setTasks)
  }, [])

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }))

  // ponytail: stable drag handler using ref to avoid callback recreation loop
  const handleDragEnd = useCallback((event: DragEndEvent) => {
    const { active, over } = event
    if (!over) return
    const taskId = active.id as string
    const overId = over.id as string
    const currentTasks = tasksRef.current
    const task = currentTasks.find((t) => t.id === taskId)
    if (!task) return

    const overTask = currentTasks.find((t) => t.id === overId)
    let newStatus = task.status
    if (overTask) newStatus = overTask.status
    else if (["todo", "in_progress", "done"].includes(overId)) newStatus = overId

    if (newStatus && newStatus !== task.status) {
      setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, status: newStatus } : t)))
      fetch(`/api/tasks/${taskId}`, {
        method: "PUT", body: JSON.stringify({ status: newStatus }),
        headers: { "Content-Type": "application/json" },
      })
    }
  }, [])

  function moveTask(taskId: string, direction: "left" | "right") {
    const currentTasks = tasksRef.current
    const task = currentTasks.find((t) => t.id === taskId)
    if (!task) return
    const order = ["todo", "in_progress", "done"]
    const idx = order.indexOf(task.status)
    const newIdx = direction === "right" ? Math.min(idx + 1, 2) : Math.max(idx - 1, 0)
    if (order[newIdx] !== task.status) {
      const newStatus = order[newIdx]
      setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, status: newStatus } : t)))
      fetch(`/api/tasks/${taskId}`, {
        method: "PUT", body: JSON.stringify({ status: newStatus }),
        headers: { "Content-Type": "application/json" },
      })
    }
  }

  async function createTask(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setLoading(true)
    const form = new FormData(e.currentTarget)
    const res = await fetch("/api/tasks", {
      method: "POST",
      body: JSON.stringify({ title: form.get("title"), priority: form.get("priority") || "medium" }),
      headers: { "Content-Type": "application/json" },
    })
    setLoading(false)
    if (res.ok) { toast.success("Tarea creada"); setOpen(false); router.refresh() } else toast.error("Error")
  }

  async function deleteTask(id: string) {
    await fetch(`/api/tasks/${id}`, { method: "DELETE" })
    setTasks((prev) => prev.filter((t) => t.id !== id))
    toast.success("Eliminada")
  }

  const columns = [
    { id: "todo", title: "Por hacer", tasks: tasks.filter((t) => t.status === "todo") },
    { id: "in_progress", title: "En progreso", tasks: tasks.filter((t) => t.status === "in_progress") },
    { id: "done", title: "Hecho", tasks: tasks.filter((t) => t.status === "done") },
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Kanban</h1>
          <p className="text-muted-foreground">Arrastra tareas entre columnas</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger className={triggerClass}><Plus className="h-4 w-4" /> Nueva tarea</DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Nueva tarea</DialogTitle></DialogHeader>
            <form onSubmit={createTask} className="space-y-4">
              <Input name="title" placeholder="Título de la tarea" required />
              <Select name="priority" defaultValue="medium">
                <SelectTrigger><SelectValue placeholder="Prioridad" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Baja</SelectItem><SelectItem value="medium">Media</SelectItem><SelectItem value="high">Alta</SelectItem>
                </SelectContent>
              </Select>
              <Button type="submit" className="w-full" disabled={loading}>{loading ? "Creando..." : "Crear tarea"}</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <DndContext sensors={sensors} collisionDetection={closestCorners} onDragEnd={handleDragEnd}>
        <div className="grid gap-6 md:grid-cols-3">
          {columns.map((col) => (
            <div key={col.id}>
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-sm">{col.title}</h3>
                <Badge variant="secondary" className="text-xs">{col.tasks.length}</Badge>
              </div>
              <SortableContext items={col.tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
                <DroppableColumn id={col.id}>
                  {col.tasks.map((task) => (
                    <SortableTask
                      key={task.id}
                      task={task}
                      onDelete={deleteTask}
                      onMoveLeft={(id) => moveTask(id, "left")}
                      onMoveRight={(id) => moveTask(id, "right")}
                    />
                  ))}
                  {col.tasks.length === 0 && (
                    <p className="text-xs text-muted-foreground text-center py-8">Arrastra tareas aquí</p>
                  )}
                </DroppableColumn>
              </SortableContext>
            </div>
          ))}
        </div>
      </DndContext>
    </div>
  )
}
