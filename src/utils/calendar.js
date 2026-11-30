const pad = (n) => String(n).padStart(2, "0")

export const isoOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

export function parseISO(iso) {
  const [y, m, d] = iso.split("-").map(Number)
  return new Date(y, m - 1, d)
}

export function addDays(iso, n) {
  const d = parseISO(iso)
  d.setDate(d.getDate() + n)
  return isoOf(d)
}

/** Lunes de la semana que contiene la fecha (la semana arranca en lunes). */
export function mondayOf(iso) {
  return addDays(iso, -((parseISO(iso).getDay() + 6) % 7))
}

/** "09:30:00" -> "09:30"; vacío si no hay hora. */
export const hm = (t) => (t ? String(t).slice(0, 5) : "")

export function toMinutes(t) {
  const [h, m] = hm(t).split(":").map(Number)
  return h * 60 + (m || 0)
}

export const fromMinutes = (min) => `${pad(Math.floor(min / 60))}:${pad(min % 60)}`

export const DEFAULT_DURATION = 60

export const DURATIONS = [
  { value: 30, label: "30 min" },
  { value: 60, label: "1 hora" },
  { value: 90, label: "1 h 30" },
  { value: 120, label: "2 horas" },
  { value: 180, label: "3 horas" },
  { value: 240, label: "4 horas" },
]
