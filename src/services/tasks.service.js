import { api } from "./api"

export const tasksService = {
  list(filters = {}) {
    return api.get("/api/tasks", { limit: 1000, ...filters })
  },

  create(payload) {
    return api.post("/api/tasks", payload)
  },

  update(id, patch) {
    return api.patch(`/api/tasks/${id}`, patch)
  },

  delete(id) {
    return api.delete(`/api/tasks/${id}`)
  },
}

// ── Migración única desde la versión que guardaba las tareas solo en el navegador ──
const LEGACY_KEY = "gb_tasks_v1"

export function readLegacyTasks() {
  try {
    const list = JSON.parse(localStorage.getItem(LEGACY_KEY) || "[]")
    return Array.isArray(list) ? list : []
  } catch {
    return []
  }
}

export function clearLegacyTasks() {
  try { localStorage.removeItem(LEGACY_KEY) } catch { /* nada que limpiar */ }
}
