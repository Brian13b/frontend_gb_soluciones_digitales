export function formatDate(dateString) {
  if (!dateString) return "—"
  const date = new Date(dateString)
  return date.toLocaleDateString("es-AR", { day: "2-digit", month: "short" })
}
 
export function formatTime(dateString) {
  if (!dateString) return "—"
  const date = new Date(dateString)
  return date.toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" })
}
 
export function formatDateTime(dateString) {
  if (!dateString) return "—"
  return `${formatDate(dateString)} · ${formatTime(dateString)}`
}
 
export function initials(name) {
  if (!name) return "?"
  return name
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase()
}

export function formatMoney(value, currency = "ARS") {
  const n = Number(value || 0)
  const formatted = n.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  return `${currency === "USD" ? "US$" : "$"} ${formatted}`
}

/** "2026-12-31" -> "31 dic 2026" (sin desfase de zona horaria) */
export function formatDay(isoDate, withYear = true) {
  if (!isoDate) return "—"
  const [y, m, d] = isoDate.split("-").map(Number)
  return new Date(y, m - 1, d).toLocaleDateString("es-AR", {
    day: "2-digit",
    month: "short",
    ...(withYear && { year: "numeric" }),
  })
}

export function todayISO(offsetDays = 0) {
  const d = new Date()
  d.setDate(d.getDate() + offsetDays)
  const pad = (n) => String(n).padStart(2, "0")
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function timeAgo(dateString) {
  if (!dateString) return "—"
  const mins = Math.max(0, Math.round((Date.now() - new Date(dateString).getTime()) / 60000))
  if (mins < 1) return "ahora"
  if (mins < 60) return `hace ${mins} min`
  const hours = Math.round(mins / 60)
  if (hours < 24) return `hace ${hours} h`
  const days = Math.round(hours / 24)
  return days === 1 ? "ayer" : `hace ${days} días`
}

/** Días enteros desde hoy hasta una fecha ISO "YYYY-MM-DD" (negativo si ya pasó). */
export function daysUntil(isoDate) {
  if (!isoDate) return null
  const [y, m, d] = isoDate.split("-").map(Number)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return Math.round((new Date(y, m - 1, d) - today) / 86400000)
}

/** "Web de Pinturas Sur – Ñandú" -> "web-de-pinturas-sur-nandu" */
export function slugify(text) {
  return String(text || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
}
