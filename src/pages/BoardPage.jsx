import { useMemo, useState } from "react"
import { Plus } from "lucide-react"
import AppShell from "../components/layout/AppShell"
import PageHeader from "../components/ui/PageHeader"
import Button from "../components/ui/Button"
import Select from "../components/ui/Select"
import TaskCard from "../components/tasks/TaskCard"
import TaskModal from "../components/tasks/TaskModal"
import TasksError from "../components/tasks/TasksError"
import { useTasks } from "../hooks/useTasks"
import { useProjects } from "../hooks/useProjects"
import { TASK_COLUMNS } from "../utils/constants"

export default function BoardPage() {
  const { tasks, loading, error, createTask, updateTask, moveTask, removeTask, dismissError, reload } = useTasks()
  const { projects } = useProjects()
  const [projectFilter, setProjectFilter] = useState("")
  const [editing, setEditing] = useState(null) // { task?, defaults? }
  const [dragId, setDragId] = useState(null)
  const [overCol, setOverCol] = useState(null)

  const projectById = useMemo(() => new Map(projects.map((p) => [String(p.id), p])), [projects])
  const visible = tasks.filter((t) => !projectFilter || String(t.project_id) === projectFilter)
  const byColumn = (id) => visible.filter((t) => t.status === id).sort((a, b) => (a.position ?? 0) - (b.position ?? 0))

  const save = (data) => {
    if (editing.task) {
      const statusChanged = data.status !== editing.task.status
      updateTask(editing.task.id, data)
      if (statusChanged) moveTask(editing.task.id, data.status)
    } else createTask(data)
    setEditing(null)
  }

  const drop = (status, index) => {
    if (dragId) moveTask(dragId, status, index)
    setDragId(null)
    setOverCol(null)
  }

  const openCount = tasks.filter((t) => t.status !== "done").length

  return (
    <AppShell>
      <div className="flex flex-col h-full min-h-0">
        <PageHeader
          title="Tablero"
          subtitle={`${openCount} ${openCount === 1 ? "tarea abierta" : "tareas abiertas"}`}
          actions={
            <Button size="sm" onClick={() => setEditing({ defaults: { project_id: projectFilter } })}>
              <Plus size={16} /> Nueva tarea
            </Button>
          }
        >
          <Select value={projectFilter} onChange={(e) => setProjectFilter(e.target.value)} className="sm:max-w-xs" aria-label="Filtrar por proyecto">
            <option value="">Todos los proyectos</option>
            {projects.map((p) => <option key={p.id} value={String(p.id)}>{p.title}</option>)}
          </Select>
        </PageHeader>
        <TasksError message={error} onRetry={reload} onDismiss={dismissError} />

        <div className="flex-1 min-h-0 overflow-x-auto px-5 md:px-8 py-5 snap-x snap-mandatory md:snap-none">
          <div className="grid grid-flow-col auto-cols-[85%] sm:auto-cols-[20rem] md:auto-cols-fr gap-4 h-full min-w-min">
            {TASK_COLUMNS.map((col) => {
              const items = byColumn(col.id)
              return (
                <section
                  key={col.id}
                  aria-label={col.label}
                  onDragOver={(e) => { e.preventDefault(); setOverCol(col.id) }}
                  onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOverCol(null) }}
                  onDrop={(e) => { e.preventDefault(); drop(col.id) }}
                  className={`snap-start flex flex-col min-h-[16rem] rounded-2xl border p-3 transition-colors ${
                    overCol === col.id ? "border-gb-500/50 bg-gb-500/[0.06]" : "border-ink/[0.07] bg-ink/[0.025]"
                  }`}
                >
                  <header className="flex items-center gap-2 px-1 pb-3">
                    <span className={`size-2 rounded-full ${col.dot}`} />
                    <h2 className="text-sm font-semibold text-ink">{col.label}</h2>
                    <span className="text-xs text-ink/40 tnum">{items.length}</span>
                    <button
                      type="button"
                      onClick={() => setEditing({ defaults: { status: col.id, project_id: projectFilter } })}
                      className="ml-auto p-1 rounded-lg text-ink/40 hover:text-ink hover:bg-ink/5"
                      aria-label={`Agregar tarea en ${col.label}`}
                    >
                      <Plus size={16} />
                    </button>
                  </header>

                  <div className="flex-1 space-y-2 overflow-y-auto">
                    {items.map((t, i) => (
                      <TaskCard
                        key={t.id}
                        task={t}
                        project={projectById.get(String(t.project_id))}
                        onOpen={() => setEditing({ task: t })}
                        onAdvance={() => moveTask(t.id, TASK_COLUMNS[TASK_COLUMNS.findIndex((c) => c.id === t.status) + 1].id)}
                        dragProps={{
                          draggable: true,
                          onDragStart: () => setDragId(t.id),
                          onDragEnd: () => { setDragId(null); setOverCol(null) },
                          onDrop: (e) => { e.preventDefault(); e.stopPropagation(); drop(col.id, i) },
                        }}
                      />
                    ))}
                    {items.length === 0 && (
                      <p className="text-xs text-ink/45 text-center py-8">{loading ? "Cargando…" : "Sin tareas. Arrastrá una acá o creá una nueva."}</p>
                    )}
                  </div>
                </section>
              )
            })}
          </div>
        </div>
      </div>

      {editing && (
        <TaskModal
          key={editing.task?.id || "new"}
          open
          task={editing.task}
          defaults={editing.defaults}
          projects={projects}
          onClose={() => setEditing(null)}
          onSave={save}
          onDelete={(id) => { removeTask(id); setEditing(null) }}
        />
      )}
    </AppShell>
  )
}
