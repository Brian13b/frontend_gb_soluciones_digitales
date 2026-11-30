export const ESTADOS = {
  ABIERTA: { label: "Pendiente", color: "text-emerald-300", bg: "bg-emerald-400/10", ring: "ring-emerald-400/20" },
  CONTACTADA: { label: "Contactada", color: "text-amber-300", bg: "bg-amber-400/10", ring: "ring-amber-400/20" },
  FINALIZADA: { label: "Finalizada", color: "text-white/50", bg: "bg-white/5", ring: "ring-white/10" },
}
 
export const CANALES = {
  web: { label: "Sitio Web" },
  whatsapp: { label: "WhatsApp" },
}

export const QUOTE_STATUSES = {
  borrador: { label: "Borrador", color: "text-white/60", bg: "bg-white/5", ring: "ring-white/10" },
  enviado: { label: "Enviado", color: "text-sky-300", bg: "bg-sky-400/10", ring: "ring-sky-400/20" },
  aprobado: { label: "Aprobado", color: "text-emerald-300", bg: "bg-emerald-400/10", ring: "ring-emerald-400/20" },
  rechazado: { label: "Rechazado", color: "text-red-300", bg: "bg-red-400/10", ring: "ring-red-400/20" },
  vencido: { label: "Vencido", color: "text-amber-300", bg: "bg-amber-400/10", ring: "ring-amber-400/20" },
}

export const CURRENCIES = ["ARS", "USD"]

export const TASK_COLUMNS = [
  { id: "todo", label: "Por hacer", dot: "bg-ink/40" },
  { id: "doing", label: "En curso", dot: "bg-sky-400" },
  { id: "done", label: "Hecho", dot: "bg-emerald-400" },
]

export const TASK_PRIORITIES = {
  alta: { label: "Alta", color: "text-red-300", bg: "bg-red-400/10", ring: "ring-red-400/20", dot: "bg-red-400" },
  media: { label: "Media", color: "text-amber-300", bg: "bg-amber-400/10", ring: "ring-amber-400/20", dot: "bg-amber-400" },
  baja: { label: "Baja", color: "text-sky-300", bg: "bg-sky-400/10", ring: "ring-sky-400/20", dot: "bg-sky-400" },
}

export const PROJECT_STATUSES = {
  idea: { label: "Idea", color: "text-gray-300", bg: "bg-gray-500/20" },
  en_desarrollo: { label: "En desarrollo", color: "text-blue-300", bg: "bg-blue-500/20" },
  pausado: { label: "Pausado", color: "text-yellow-300", bg: "bg-yellow-500/20" },
  finalizado: { label: "Finalizado", color: "text-green-300", bg: "bg-green-500/20" },
}

export const TX_TYPES = {
  ingreso: { label: "Ingreso", color: "text-emerald-300", bg: "bg-emerald-400/10", ring: "ring-emerald-400/20" },
  gasto: { label: "Gasto", color: "text-red-300", bg: "bg-red-400/10", ring: "ring-red-400/20" },
}

export const TX_CATEGORIES = {
  ingreso: ["Proyecto", "Mantenimiento", "Hosting y dominio", "Consultoría", "Otro"],
  gasto: ["Hosting y dominio", "Software y licencias", "Publicidad", "Impuestos", "Sueldos y honorarios", "Equipamiento", "Servicios", "Otro"],
}
