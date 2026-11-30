import { useMemo, useState } from "react"
import { ChevronLeft, ChevronRight, Plus, Circle, CheckCircle2 } from "lucide-react"
import AppShell from "../components/layout/AppShell"
import PageHeader from "../components/ui/PageHeader"
import Button from "../components/ui/Button"
import TaskModal from "../components/tasks/TaskModal"
import TasksError from "../components/tasks/TasksError"
import WeekGrid from "../components/tasks/WeekGrid"
import { useTasks } from "../hooks/useTasks"
import { useProjects } from "../hooks/useProjects"
import { TASK_PRIORITIES } from "../utils/constants"
import { todayISO, formatDay } from "../utils/formatters"
import { addDays, mondayOf, parseISO, hm, DEFAULT_DURATION } from "../utils/calendar"

const WEEKDAYS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"]
const pad = (n) => String(n).padStart(2, "0")
const iso = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`
const VIEW_KEY = "gb_calendar_view"

function buildMonth(year, month) {
  const first = new Date(year, month, 1)
  const offset = (first.getDay() + 6) % 7 // la semana arranca en lunes
  const start = new Date(year, month, 1 - offset)
  return Array.from({ length: 42 }, (_, i) => {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i)
    return { date: iso(d.getFullYear(), d.getMonth(), d.getDate()), day: d.getDate(), inMonth: d.getMonth() === month }
  })
}

const byTime = (a, b) => (hm(a.start_time) || "99:99").localeCompare(hm(b.start_time) || "99:99")

function readView() {
  try {
    return localStorage.getItem(VIEW_KEY) === "week" ? "week" : "month"
  } catch {
    return "month"
  }
}

function weekLabel(weekStart) {
  const a = parseISO(weekStart)
  const b = parseISO(addDays(weekStart, 6))
  const sameMonth = a.getMonth() === b.getMonth()
  const day = (d, withMonth) => d.toLocaleDateString("es-AR", { day: "numeric", ...(withMonth && { month: "short" }) })
  return `${day(a, !sameMonth)} – ${day(b, true)} ${b.getFullYear()}`
}

export default function CalendarPage() {
  const today = todayISO()
  const [view, setViewState] = useState(readView)
  const [selected, setSelected] = useState(today)
  const [editing, setEditing] = useState(null)
  const { tasks, error, createTask, updateTask, moveTask, removeTask, dismissError, reload } = useTasks()
  const { projects } = useProjects()

  const setView = (v) => {
    setViewState(v)
    try { localStorage.setItem(VIEW_KEY, v) } catch { /* sin persistencia */ }
  }

  // El mes visible sale de la fecha seleccionada: mes y semana comparten el mismo "ahora"
  const sel = parseISO(selected)
  const [selYear, selMonthNumber] = selected.split("-").map(Number)
  const selMonth = selMonthNumber - 1
  const cells = useMemo(() => buildMonth(selYear, selMonth), [selYear, selMonth])
  const weekStart = mondayOf(selected)

  const byDate = useMemo(() => {
    const map = new Map()
    tasks.forEach((t) => { if (t.due_date) map.set(t.due_date, [...(map.get(t.due_date) || []), t]) })
    return map
  }, [tasks])
  const projectById = useMemo(() => new Map(projects.map((p) => [String(p.id), p])), [projects])

  const monthLabel = sel.toLocaleDateString("es-AR", { month: "long", year: "numeric" })
  const shiftMonth = (delta) => setSelected(iso(selYear, selMonth + delta, 1))
  const shift = (dir) => (view === "week" ? setSelected(addDays(selected, 7 * dir)) : shiftMonth(dir))
  const goToday = () => setSelected(today)

  const dayTasks = (byDate.get(selected) || []).slice().sort((a, b) => Number(a.status === "done") - Number(b.status === "done") || byTime(a, b))
  const undated = tasks.filter((t) => !t.due_date && t.status !== "done")

  const save = (data) => {
    if (editing.task) {
      const statusChanged = data.status !== editing.task.status
      updateTask(editing.task.id, data)
      if (statusChanged) moveTask(editing.task.id, data.status)
    } else createTask(data)
    setEditing(null)
  }
  const toggleDone = (t) => moveTask(t.id, t.status === "done" ? "todo" : "done")

  // Arrastrar una tarea a otro día u hora la reprograma
  const reschedule = (id, date, time) => {
    const t = tasks.find((x) => x.id === id)
    if (!t) return
    updateTask(id, { due_date: date, start_time: time, duration_minutes: t.duration_minutes || DEFAULT_DURATION })
    setSelected(date)
  }

  const newTask = (defaults) => setEditing({ defaults: { due_date: selected, ...defaults } })

  return (
    <AppShell>
      <div className="flex flex-col h-full min-h-0">
        <PageHeader
          title="Calendario"
          subtitle="Organizá el día por tarea y proyecto"
          actions={
            <Button size="sm" onClick={() => newTask()}>
              <Plus size={16} /> Nueva tarea
            </Button>
          }
        />
        <TasksError message={error} onRetry={reload} onDismiss={dismissError} />

        <div className={`flex-1 min-h-0 overflow-y-auto px-5 md:px-8 py-5 grid grid-cols-1 gap-5 content-start ${view === "month" ? "xl:grid-cols-[minmax(0,1fr)_22rem]" : ""}`}>
          <section aria-label={view === "week" ? "Semana" : "Mes"} className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <h2 className="text-base font-semibold text-ink first-letter:uppercase mr-auto">
                {view === "week" ? weekLabel(weekStart) : monthLabel}
              </h2>

              <div role="group" aria-label="Vista del calendario" className="flex p-0.5 rounded-lg bg-ink/[0.06]">
                {[["month", "Mes"], ["week", "Semana"]].map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={view === id}
                    onClick={() => setView(id)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                      view === id ? "bg-charcoal-850 text-ink shadow-soft" : "text-ink/55 hover:text-ink"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <Button variant="secondary" size="sm" onClick={goToday}>Hoy</Button>
              <button type="button" onClick={() => shift(-1)} aria-label={view === "week" ? "Semana anterior" : "Mes anterior"} className="p-2 rounded-lg text-ink/60 hover:text-ink hover:bg-ink/5"><ChevronLeft size={18} /></button>
              <button type="button" onClick={() => shift(1)} aria-label={view === "week" ? "Semana siguiente" : "Mes siguiente"} className="p-2 rounded-lg text-ink/60 hover:text-ink hover:bg-ink/5"><ChevronRight size={18} /></button>
            </div>

            {view === "week" ? (
              <WeekGrid
                weekStart={weekStart}
                tasks={tasks}
                today={today}
                selected={selected}
                projectById={projectById}
                onSelectDay={setSelected}
                onSlotClick={(date, time) => setEditing({ defaults: { due_date: date, start_time: time, duration_minutes: DEFAULT_DURATION } })}
                onTaskClick={(t) => setEditing({ task: t })}
                onTaskDrop={reschedule}
              />
            ) : (
              <div className="rounded-2xl border border-ink/[0.08] overflow-hidden bg-charcoal-850">
                <div className="grid grid-cols-7 border-b border-ink/[0.08] bg-ink/[0.03]">
                  {WEEKDAYS.map((d) => <div key={d} className="py-2 text-center text-xs font-semibold text-ink/50">{d}</div>)}
                </div>
                <div className="grid grid-cols-7">
                  {cells.map((c, i) => {
                    const list = (byDate.get(c.date) || []).slice().sort(byTime)
                    const isToday = c.date === today
                    const isSel = c.date === selected
                    return (
                      <button
                        key={c.date}
                        type="button"
                        onClick={() => setSelected(c.date)}
                        aria-label={`${formatDay(c.date)}, ${list.length} tareas`}
                        aria-pressed={isSel}
                        className={`relative flex flex-col items-stretch justify-start min-h-[3.75rem] sm:min-h-[5.75rem] p-1.5 sm:p-2 text-left border-ink/[0.06] transition-colors
                          ${i % 7 !== 6 ? "border-r" : ""} ${i < 35 ? "border-b" : ""}
                          ${isSel ? "bg-gb-500/15" : "hover:bg-ink/[0.04]"} ${c.inMonth ? "" : "opacity-40"}`}
                      >
                        <span className={`inline-flex shrink-0 self-start size-6 items-center justify-center rounded-full text-xs tnum ${
                          isToday ? "bg-gb-500 text-white font-bold" : "text-ink/80"
                        }`}>{c.day}</span>

                        <div className="hidden sm:block mt-1 space-y-0.5">
                          {list.slice(0, 3).map((t) => (
                            <div key={t.id} className="flex items-center gap-1.5 text-[11px] leading-tight">
                              <span className={`size-1.5 rounded-full shrink-0 ${TASK_PRIORITIES[t.priority]?.dot}`} />
                              <span className={`truncate ${t.status === "done" ? "text-ink/45 line-through" : "text-ink/75"}`}>
                                {t.start_time && <span className="tnum text-ink/50">{hm(t.start_time)} </span>}
                                {t.title}
                              </span>
                            </div>
                          ))}
                          {list.length > 3 && <p className="text-[11px] text-ink/45">+{list.length - 3} más</p>}
                        </div>
                        {list.length > 0 && (
                          <span className="sm:hidden absolute bottom-1.5 left-1/2 -translate-x-1/2 flex gap-0.5">
                            {list.slice(0, 3).map((t) => <span key={t.id} className={`size-1.5 rounded-full ${TASK_PRIORITIES[t.priority]?.dot}`} />)}
                          </span>
                        )}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}
          </section>

          {view === "month" && (
            <aside aria-label="Agenda del día" className="space-y-5">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-base font-semibold text-ink">
                    {selected === today ? "Hoy" : formatDay(selected)}
                    <span className="ml-2 text-sm font-normal text-ink/45 tnum">{dayTasks.length} {dayTasks.length === 1 ? "tarea" : "tareas"}</span>
                  </h2>
                  <button type="button" onClick={() => newTask()} className="p-1.5 rounded-lg text-ink/50 hover:text-ink hover:bg-ink/5" aria-label="Agregar tarea a este día"><Plus size={16} /></button>
                </div>
                <ul className="space-y-2">
                  {dayTasks.map((t) => (
                    <li key={t.id} className="flex items-start gap-2.5 rounded-xl border border-ink/[0.08] bg-charcoal-850 p-3">
                      <button type="button" onClick={() => toggleDone(t)} aria-label={t.status === "done" ? "Marcar como pendiente" : "Marcar como hecha"} className="mt-0.5 text-ink/40 hover:text-emerald-400 transition-colors">
                        {t.status === "done" ? <CheckCircle2 size={18} className="text-emerald-400" /> : <Circle size={18} />}
                      </button>
                      <button type="button" onClick={() => setEditing({ task: t })} className="flex-1 min-w-0 text-left">
                        <p className={`text-sm font-medium ${t.status === "done" ? "text-ink/40 line-through" : "text-ink"}`}>{t.title}</p>
                        <p className="text-xs text-ink/50 mt-0.5 truncate">
                          {t.start_time && <span className="tnum">{hm(t.start_time)} · </span>}
                          {projectById.get(String(t.project_id))?.title || "Sin proyecto"} · {TASK_PRIORITIES[t.priority]?.label}
                        </p>
                      </button>
                    </li>
                  ))}
                  {dayTasks.length === 0 && <li className="text-sm text-ink/40 py-6 text-center rounded-xl border border-dashed border-ink/10">Día libre. Agregá una tarea con el botón +.</li>}
                </ul>
              </div>

              {undated.length > 0 && (
                <div>
                  <h2 className="text-sm font-semibold text-ink mb-2">Sin fecha <span className="font-normal text-ink/45 tnum">{undated.length}</span></h2>
                  <ul className="space-y-1.5">
                    {undated.slice(0, 6).map((t) => (
                      <li key={t.id}>
                        <button type="button" onClick={() => updateTask(t.id, { due_date: selected })} className="w-full text-left text-sm text-ink/70 hover:text-ink hover:bg-ink/5 rounded-lg px-3 py-2 transition-colors">
                          {t.title}
                          <span className="block text-xs text-ink/40">Tocá para agendar el {formatDay(selected, false)}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </aside>
          )}
        </div>
      </div>

      {editing && (
        <TaskModal
          key={editing.task?.id || `new-${selected}-${editing.defaults?.start_time || ""}`}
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
