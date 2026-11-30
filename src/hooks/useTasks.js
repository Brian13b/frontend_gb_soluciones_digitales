import { useCallback, useEffect, useSyncExternalStore } from "react"
import { tasksService, readLegacyTasks, clearLegacyTasks } from "../services/tasks.service"

// Store compartido: Tablero, Calendario e Inicio ven siempre las mismas tareas.
// Los cambios se reflejan al instante y se confirman con el backend (si falla, se vuelve atrás).
let state = { tasks: [], loading: false, loaded: false, error: null }
const listeners = new Set()

function setState(patch) {
  state = { ...state, ...patch }
  listeners.forEach((l) => l())
}
const subscribe = (cb) => { listeners.add(cb); return () => listeners.delete(cb) }
const getSnapshot = () => state

const byPosition = (a, b) => (a.position ?? 0) - (b.position ?? 0)

async function importLegacyTasks() {
  const legacy = readLegacyTasks()
  if (!legacy.length) return
  try {
    for (const t of legacy) {
      await tasksService.create({
        title: t.title,
        description: t.description || null,
        status: t.status || "todo",
        priority: t.priority || "media",
        due_date: t.due_date || null,
        project_id: t.project_id || null,
      })
    }
    clearLegacyTasks()
  } catch (err) {
    console.error("No se pudieron importar las tareas locales", err) // quedan guardadas para reintentar
  }
}

async function load() {
  if (state.loading) return
  setState({ loading: true, error: null })
  try {
    await importLegacyTasks()
    setState({ tasks: await tasksService.list(), loaded: true })
  } catch (err) {
    setState({ error: err.message || "No se pudieron cargar las tareas" })
  } finally {
    setState({ loading: false })
  }
}

/** Posición intermedia entre dos vecinos para insertar sin reordenar toda la columna. */
function positionFor(tasks, id, status, index) {
  const column = tasks.filter((t) => t.status === status && t.id !== id).sort(byPosition)
  const at = Math.min(Math.max(index ?? column.length, 0), column.length)
  const prev = column[at - 1]?.position
  const next = column[at]?.position
  if (prev == null && next == null) return 1
  if (prev == null) return next - 1
  if (next == null) return prev + 1
  return (prev + next) / 2
}

async function mutate(id, patch) {
  const before = state.tasks
  setState({ tasks: before.map((t) => (t.id === id ? { ...t, ...patch } : t)) })
  try {
    const saved = await tasksService.update(id, patch)
    setState({ tasks: state.tasks.map((t) => (t.id === id ? saved : t)) })
  } catch (err) {
    setState({ tasks: before, error: err.message || "No se pudo guardar el cambio" })
  }
}

export function useTasks() {
  const snap = useSyncExternalStore(subscribe, getSnapshot)

  useEffect(() => {
    if (!state.loaded && !state.loading) load()
  }, [])

  const createTask = useCallback(async (data) => {
    try {
      const created = await tasksService.create({
        ...data,
        description: data.description || null,
        project_id: data.project_id || null,
      })
      setState({ tasks: [...state.tasks, created], error: null })
      return created
    } catch (err) {
      setState({ error: err.message || "No se pudo crear la tarea" })
      return null
    }
  }, [])

  const updateTask = useCallback((id, patch) => mutate(id, patch), [])

  const moveTask = useCallback(
    (id, status, index) => mutate(id, { status, position: positionFor(state.tasks, id, status, index) }),
    []
  )

  const removeTask = useCallback(async (id) => {
    const before = state.tasks
    setState({ tasks: before.filter((t) => t.id !== id) })
    try {
      await tasksService.delete(id)
    } catch (err) {
      setState({ tasks: before, error: err.message || "No se pudo eliminar la tarea" })
    }
  }, [])

  const dismissError = useCallback(() => setState({ error: null }), [])
  const reload = useCallback(() => load(), [])

  return { ...snap, createTask, updateTask, moveTask, removeTask, dismissError, reload }
}
