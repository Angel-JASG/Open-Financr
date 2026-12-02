"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { GripVertical, ArrowLeft, ArrowRight, Trash2, KanbanSquare } from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { DndContext, closestCorners, PointerSensor, useSensor, useSensors, DragEndEvent, useDroppable } from "@dnd-kit/core"
import { SortableContext, verticalListSortingStrategy, useSortable } from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { PageHeader, EmptyState } from "@/components/finance/primitives"
import { CreateDialog } from "@/components/finance/create-dialog"
import { FormField } from "@/components/finance/form-field"
import { NativeSelect } from "@/components/finance/native-select"
import { useT } from "@/components/i18n-provider"

type Task = { id: string; title: string; description: string | null; status: string; priority: string; dueDate: string | null }
const PRIORITY_TONES: Record<string, string> = {
  low: "bg-muted-faint text-muted",
  medium: "bg-warning-soft text-warning",
  high: "bg-danger-soft text-danger",
}

function DroppableColumn({ id, children }: { id: string; children: React.ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id })
  return (
    <div ref={setNodeRef} className={cn("min-h-[120px] space-y-2 rounded-lg bg-muted-faint p-2 transition-colors", isOver && "bg-primary-soft ring-1 ring-primary")}>
      {children}
    </div>
  )
}

function SortableTask({ task, onDelete, onMoveLeft, onMoveRight }: { task: Task; onDelete: (id: string) => void; onMoveLeft: (id: string) => void; onMoveRight: (id: string) => void }) {
  const t = useT()
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: task.id })
  const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.5 : 1 }

  return (
    <div ref={setNodeRef} style={style} className="rounded-lg border border-line bg-surface p-3 shadow-card">
      <div className="flex items-start gap-2">
        <div {...attributes} {...listeners} className="mt-0.5 shrink-0 cursor-grab touch-none text-muted active:cursor-grabbing" title={t("kanban.dragTitle")}>
          <GripVertical className="h-4 w-4" aria-hidden />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{task.title}</p>
          <div className="mt-2 flex items-center gap-1">
            <span className={cn("rounded px-1.5 py-0.5 text-[11px] font-medium", PRIORITY_TONES[task.priority] || "bg-muted-faint text-muted")}>
              {task.priority === "high" ? t("kanban.priority.high") : task.priority === "medium" ? t("kanban.priority.medium") : t("kanban.priority.low")}
            </span>
            <span className="flex-1" />
            <Button variant="ghost" size="icon" className="h-6 w-6 text-muted hover:text-foreground" onClick={() => onMoveLeft(task.id)} aria-label={t("kanban.moveLeft", { title: task.title })}>
              <ArrowLeft className="h-3.5 w-3.5" />
            </Button>
            <Button variant="ghost" size="icon" className="h-6 w-6 text-muted hover:text-foreground" onClick={() => onMoveRight(task.id)} aria-label={t("kanban.moveRight", { title: task.title })}>
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
            <Button variant="ghost" size="icon" className="h-6 w-6 text-muted hover:bg-danger-soft hover:text-danger" onClick={() => onDelete(task.id)} aria-label={t("kanban.deleteAria", { title: task.title })}>
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function KanbanPage() {
  const router = useRouter()
  const t = useT()
  const [tasks, setTasks] = useState<Task[]>([])
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const tasksRef = useRef(tasks)

  useEffect(() => {
    tasksRef.current = tasks
  }, [tasks])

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
    if (res.ok) { toast.success(t("kanban.created")); setOpen(false); router.refresh() } else toast.error(t("kanban.error"))
  }

  async function deleteTask(id: string) {
    await fetch(`/api/tasks/${id}`, { method: "DELETE" })
    setTasks((prev) => prev.filter((t) => t.id !== id))
    toast.success(t("kanban.deleted"))
  }

  const columns = [
    { id: "todo", title: t("kanban.col.todo"), tasks: tasks.filter((t) => t.status === "todo") },
    { id: "in_progress", title: t("kanban.col.progress"), tasks: tasks.filter((t) => t.status === "in_progress") },
    { id: "done", title: t("kanban.col.done"), tasks: tasks.filter((t) => t.status === "done") },
  ]

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("kanban.title")}
        description={t("kanban.desc")}
        actions={
          <CreateDialog label={t("kanban.new")} title={t("kanban.new")} description={t("kanban.newDesc")} open={open} onOpenChange={setOpen}>
            <form onSubmit={createTask} className="space-y-3 pt-1">
              <FormField label={t("kanban.field.title")} htmlFor="task-title">
                <Input id="task-title" name="title" placeholder={t("kanban.field.titlePlaceholder")} required />
              </FormField>
              <FormField label={t("kanban.field.priority")} htmlFor="task-priority">
                <NativeSelect id="task-priority" name="priority" defaultValue="medium">
                  <option value="low">{t("kanban.priority.low")}</option>
                  <option value="medium">{t("kanban.priority.medium")}</option>
                  <option value="high">{t("kanban.priority.high")}</option>
                </NativeSelect>
              </FormField>
              <Button type="submit" className="w-full" disabled={loading}>{loading ? t("kanban.creating") : t("kanban.create")}</Button>
            </form>
          </CreateDialog>
        }
      />

      {tasks.length === 0 ? (
        <div className="rounded-lg border border-line bg-surface shadow-card">
          <EmptyState icon={KanbanSquare} title={t("kanban.empty.title")} hint={t("kanban.empty.hint")} />
        </div>
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCorners} onDragEnd={handleDragEnd}>
          <div className="grid gap-4 md:grid-cols-3">
            {columns.map((col) => (
              <section key={col.id} aria-label={col.title}>
                <div className="mb-2 flex items-center justify-between px-1">
                  <h2 className="text-sm font-medium">{col.title}</h2>
                  <span className="tnum rounded-md border border-line bg-surface px-1.5 py-0.5 text-xs text-muted">{col.tasks.length}</span>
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
                      <p className="py-6 text-center text-xs text-muted">{t("kanban.drop")}</p>
                    )}
                  </DroppableColumn>
                </SortableContext>
              </section>
            ))}
          </div>
        </DndContext>
      )}
    </div>
  )
}
