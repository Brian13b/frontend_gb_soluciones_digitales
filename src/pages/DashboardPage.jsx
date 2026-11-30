import { useMemo } from "react"
import { Link } from "react-router-dom"
import { MessageCircle, Circle } from "lucide-react"
import AppShell from "../components/layout/AppShell"
import { useDashboard } from "../hooks/useDashboard"
import { useTasks } from "../hooks/useTasks"
import { hm } from "../utils/calendar"
import { ESTADOS } from "../utils/constants"
import { formatMoney, formatDay, timeAgo, daysUntil, todayISO } from "../utils/formatters"

const PROJECT_LABELS = { idea: "Ideas", en_desarrollo: "En desarrollo", pausado: "Pausados", finalizado: "Finalizados" }

const ESTADO_DOT = {
  ABIERTA: "bg-emerald-400",
  CONTACTADA: "bg-amber-300",
  FINALIZADA: "bg-ink/30",
}

function today() {
  const s = new Date().toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "long" })
  return s.charAt(0).toUpperCase() + s.slice(1)
}

function leadName(c) {
  const contact = c.contacts?.[0]
  if (contact?.name) return contact.name
  if (contact?.phone) return contact.phone
  if (contact?.email) return contact.email
  return c.channel === "whatsapp" ? `+${c.session_id}` : "Visitante de la web"
}

function whatsappLink(c) {
  const raw = c.contacts?.[0]?.phone || (c.channel === "whatsapp" ? c.session_id : "")
  const digits = String(raw).replace(/\D/g, "")
  return digits.length >= 8 ? `https://wa.me/${digits}` : null
}

function Section({ title, aside, children }) {
  return (
    <section className="glass rounded-2xl p-5 mb-5 last:mb-0">
      <div className="flex items-baseline justify-between gap-4 mb-3">
        <h2 className="text-sm font-semibold text-ink">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  )
}

function RowSkeleton({ n = 3 }) {
  return Array.from({ length: n }, (_, i) => (
    <div key={i} className="h-12 my-1 rounded-lg bg-ink/[0.04] animate-pulse" />
  ))
}

function Unavailable({ label }) {
  return <p className="text-sm text-ink/40 py-3">No se pudo cargar {label}. Se vuelve a intentar al reabrir la app.</p>
}

export default function DashboardPage() {
  const { conversations, projects, quotes, clients, failed, loading } = useDashboard()
  const { tasks, loaded: tasksLoaded, error: tasksError, moveTask } = useTasks()
  const todayStr = todayISO()

  const clientName = useMemo(() => new Map(clients.map((c) => [c.id, c.name])), [clients])
  const projectName = useMemo(() => new Map(projects.map((p) => [String(p.id), p.title])), [projects])

  // Tareas de hoy y atrasadas, las vencidas primero
  const dueTasks = useMemo(
    () =>
      tasks
        .filter((t) => t.status !== "done" && t.due_date && t.due_date <= todayStr)
        .sort((a, b) => a.due_date.localeCompare(b.due_date) || (hm(a.start_time) || "99:99").localeCompare(hm(b.start_time) || "99:99")),
    [tasks, todayStr]
  )
  const overdueCount = dueTasks.filter((t) => t.due_date < todayStr).length

  // Presupuestos aprobados que todavía no tienen proyecto: el paso que sigue es crearlo
  const toStart = useMemo(() => quotes.filter((q) => q.status === "aprobado" && !q.project_id), [quotes])

  // Avance de cada proyecto en desarrollo a partir de sus tareas
  const progress = useMemo(() => {
    const acc = new Map()
    for (const t of tasks) {
      if (!t.project_id) continue
      const row = acc.get(String(t.project_id)) || { total: 0, done: 0, next: null }
      row.total += 1
      if (t.status === "done") row.done += 1
      else if (t.due_date && (!row.next || t.due_date < row.next)) row.next = t.due_date
      acc.set(String(t.project_id), row)
    }
    return acc
  }, [tasks])

  const open = useMemo(() => conversations.filter((c) => c.estado !== "FINALIZADA"), [conversations])

  const projectCounts = useMemo(() => {
    const acc = {}
    for (const p of projects) acc[p.status] = (acc[p.status] || 0) + 1
    return acc
  }, [projects])
  const activeProjects = projects.filter((p) => p.status === "en_desarrollo")

  // Dinero por moneda: nunca se suman ARS y USD
  const ledger = useMemo(() => {
    const acc = {}
    for (const q of quotes) {
      const row = (acc[q.currency] ||= { aprobado: 0, enviado: 0 })
      if (q.status === "aprobado") row.aprobado += Number(q.total)
      if (q.status === "enviado") row.enviado += Number(q.total)
    }
    return Object.entries(acc).filter(([, v]) => v.aprobado || v.enviado)
  }, [quotes])

  const expiring = useMemo(
    () =>
      quotes
        .filter((q) => q.status === "enviado" && q.valid_until && daysUntil(q.valid_until) <= 7)
        .sort((a, b) => a.valid_until.localeCompare(b.valid_until)),
    [quotes]
  )
  const awaiting = quotes.filter((q) => q.status === "enviado").length

  const summary = [
    tasksLoaded && { to: "/calendario", n: dueTasks.length, one: "tarea para hoy", many: "tareas para hoy" },
    !failed.includes("conversations") && { to: "/conversaciones", n: open.length, one: "conversación abierta", many: "conversaciones abiertas" },
    !failed.includes("quotes") && { to: "/presupuestos", n: awaiting, one: "presupuesto esperando respuesta", many: "presupuestos esperando respuesta" },
    !failed.includes("projects") && { to: "/proyectos", n: activeProjects.length, one: "proyecto en desarrollo", many: "proyectos en desarrollo" },
  ].filter(Boolean)

  return (
    <AppShell>
      <div className="px-5 md:px-10 py-8 md:py-10">
        <header className="mb-8 md:mb-10">
          <h1 className="text-2xl font-bold text-ink tracking-tight">{today()}</h1>
          {!loading && summary.length > 0 && (
            <p className="mt-2 text-sm text-ink/55 leading-relaxed">
              {summary.map((s, i) => (
                <span key={s.to}>
                  {i > 0 && <span className="text-ink/45"> · </span>}
                  <Link to={s.to} className="hover:text-ink underline-offset-4 hover:underline decoration-ink/30">
                    <span className="tnum font-semibold text-ink/85">{s.n}</span> {s.n === 1 ? s.one : s.many}
                  </Link>
                </span>
              ))}
            </p>
          )}
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_21rem] gap-x-14 gap-y-10">
          <div className="min-w-0">
            <Section
              title="Para hoy"
              aside={
                <Link to="/calendario" className="text-xs text-ink/45 hover:text-ink">
                  Ver calendario
                </Link>
              }
            >
              {tasksError && !tasksLoaded ? (
                <Unavailable label="las tareas" />
              ) : !tasksLoaded ? (
                <RowSkeleton n={2} />
              ) : dueTasks.length === 0 ? (
                <p className="text-sm text-ink/45 py-3 max-w-md">
                  Nada pendiente para hoy.{" "}
                  <Link to="/tablero" className="underline underline-offset-4 hover:text-ink">Ir al tablero</Link>
                </p>
              ) : (
                <ul className="-mx-3">
                  {dueTasks.slice(0, 8).map((t) => {
                    const late = t.due_date < todayStr
                    return (
                      <li key={t.id} className="flex items-center gap-1 rounded-lg hover:bg-ink/[0.04] transition-colors">
                        <button
                          type="button"
                          onClick={() => moveTask(t.id, "done")}
                          aria-label={`Marcar como hecha: ${t.title}`}
                          className="p-3 text-ink/40 hover:text-emerald-400 transition-colors"
                        >
                          <Circle size={18} />
                        </button>
                        <Link to="/tablero" className="flex-1 min-w-0 pr-3 py-3">
                          <span className="block text-sm font-medium text-ink truncate">{t.title}</span>
                          <span className="block text-xs text-ink/50 truncate">
                            {t.start_time && <span className="tnum">{hm(t.start_time)} · </span>}
                            {projectName.get(String(t.project_id)) || "Sin proyecto"}
                          </span>
                        </Link>
                        {late && (
                          <span className="mr-3 text-xs font-semibold text-red-300 whitespace-nowrap">
                            venció {formatDay(t.due_date, false)}
                          </span>
                        )}
                      </li>
                    )
                  })}
                </ul>
              )}
              {overdueCount > 0 && (
                <p className="mt-2 text-xs text-ink/45 tnum">{overdueCount} {overdueCount === 1 ? "atrasada" : "atrasadas"}</p>
              )}
            </Section>

            <Section
              title="Conversaciones para atender"
              aside={
                open.length > 0 && (
                  <Link to="/conversaciones" className="text-xs text-ink/45 hover:text-ink">
                    Ver todas
                  </Link>
                )
              }
            >
              {loading ? (
                <RowSkeleton n={4} />
              ) : failed.includes("conversations") ? (
                <Unavailable label="las conversaciones" />
              ) : open.length === 0 ? (
                <p className="text-sm text-ink/45 py-3 max-w-md">
                  No hay conversaciones abiertas. Cuando alguien escriba por la web o por WhatsApp aparece acá, y si activás las
                  notificaciones te avisamos en el celular.
                </p>
              ) : (
                <ul className="-mx-3">
                  {open.slice(0, 8).map((c) => {
                    const wa = whatsappLink(c)
                    return (
                      <li key={c.id} className="group flex items-center gap-1 rounded-lg hover:bg-ink/[0.04] transition-colors">
                        <Link to={`/conversaciones?id=${c.id}`} className="flex-1 min-w-0 flex items-center gap-3 px-3 py-3">
                          <span
                            className={`size-2 shrink-0 rounded-full ${ESTADO_DOT[c.estado] || "bg-ink/30"}`}
                            title={ESTADOS[c.estado]?.label}
                          />
                          <span className="flex-1 min-w-0">
                            <span className="block text-sm font-medium text-ink truncate">{leadName(c)}</span>
                            <span className="block text-xs text-ink/40 truncate">
                              {c.channel === "whatsapp" ? "WhatsApp" : "Sitio web"} · {c.message_count} mensajes ·{" "}
                              {ESTADOS[c.estado]?.label}
                            </span>
                          </span>
                          <span className="text-xs text-ink/40 tnum whitespace-nowrap">{timeAgo(c.updated_at)}</span>
                        </Link>
                        {wa && (
                          <a
                            href={wa}
                            target="_blank"
                            rel="noreferrer"
                            title="Abrir en WhatsApp"
                            aria-label={`Escribir por WhatsApp a ${leadName(c)}`}
                            className="mr-2 p-2 rounded-md text-ink/45 hover:text-gb-300 hover:bg-ink/[0.06]"
                          >
                            <MessageCircle size={16} />
                          </a>
                        )}
                      </li>
                    )
                  })}
                </ul>
              )}
            </Section>
          </div>

          <div className="min-w-0">
            <Section
              title="Presupuestos"
              aside={
                <Link to="/presupuestos" className="text-xs text-ink/45 hover:text-ink">
                  Ver todos
                </Link>
              }
            >
              {loading ? (
                <RowSkeleton n={2} />
              ) : failed.includes("quotes") ? (
                <Unavailable label="los presupuestos" />
              ) : ledger.length === 0 ? (
                <p className="text-sm text-ink/45 py-1">Todavía no hay presupuestos enviados ni aprobados.</p>
              ) : (
                <dl className="divide-y divide-ink/[0.07]">
                  {ledger.map(([cur, v]) => (
                    <div key={cur} className="py-3 first:pt-0 last:pb-0 space-y-1.5">
                      {v.aprobado > 0 && (
                        <div className="flex items-baseline justify-between gap-3">
                          <dt className="text-sm text-ink/55">Aprobados</dt>
                          <dd className="text-base font-semibold text-ink tnum">{formatMoney(v.aprobado, cur)}</dd>
                        </div>
                      )}
                      {v.enviado > 0 && (
                        <div className="flex items-baseline justify-between gap-3">
                          <dt className="text-sm text-ink/55">Esperando respuesta</dt>
                          <dd className="text-sm text-ink/80 tnum">{formatMoney(v.enviado, cur)}</dd>
                        </div>
                      )}
                    </div>
                  ))}
                </dl>
              )}

              {toStart.length > 0 && (
                <div className="mt-5 pt-4 border-t border-ink/[0.07]">
                  <p className="text-xs text-ink/45 mb-2">Aprobados, falta crear el proyecto</p>
                  <ul className="-mx-3">
                    {toStart.slice(0, 4).map((q) => (
                      <li key={q.id}>
                        <Link to="/presupuestos" className="flex items-baseline justify-between gap-3 px-3 py-2 rounded-lg hover:bg-ink/[0.04]">
                          <span className="min-w-0">
                            <span className="block text-sm text-ink truncate">{q.client_name || q.title}</span>
                            <span className="block text-xs text-ink/40 tnum">{q.number}</span>
                          </span>
                          <span className="text-xs text-gb-300 whitespace-nowrap">Crear proyecto</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {expiring.length > 0 && (
                <div className="mt-5 pt-4 border-t border-ink/[0.07]">
                  <p className="text-xs text-ink/45 mb-2">Por vencer</p>
                  <ul className="-mx-3">
                    {expiring.slice(0, 4).map((q) => {
                      const d = daysUntil(q.valid_until)
                      return (
                        <li key={q.id}>
                          <Link to="/presupuestos" className="flex items-baseline justify-between gap-3 px-3 py-2 rounded-lg hover:bg-ink/[0.04]">
                            <span className="min-w-0">
                              <span className="block text-sm text-ink truncate">{q.client_name || q.title}</span>
                              <span className="block text-xs text-ink/40 tnum">{q.number}</span>
                            </span>
                            <span className={`text-xs whitespace-nowrap ${d < 0 ? "text-amber-300" : "text-ink/50"}`}>
                              {d < 0 ? `venció ${formatDay(q.valid_until, false)}` : d === 0 ? "vence hoy" : `en ${d} día${d === 1 ? "" : "s"}`}
                            </span>
                          </Link>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              )}
            </Section>

            <Section
              title="Trabajos en curso"
              aside={
                <Link to="/proyectos" className="text-xs text-ink/45 hover:text-ink">
                  Ver todos
                </Link>
              }
            >
              {loading ? (
                <RowSkeleton n={2} />
              ) : failed.includes("projects") ? (
                <Unavailable label="los proyectos" />
              ) : projects.length === 0 ? (
                <p className="text-sm text-ink/45 py-1">Todavía no cargaste proyectos.</p>
              ) : (
                <>
                  {activeProjects.length > 0 ? (
                    <ul className="-mx-3">
                      {activeProjects.slice(0, 5).map((p) => {
                        const pr = progress.get(String(p.id))
                        return (
                          <li key={p.id}>
                            <Link to="/proyectos" className="flex items-baseline justify-between gap-3 px-3 py-2.5 rounded-lg hover:bg-ink/[0.04]">
                              <span className="min-w-0">
                                <span className="block text-sm text-ink truncate">{p.title}</span>
                                <span className="block text-xs text-ink/50 truncate">{clientName.get(p.client_id) || "Sin cliente"}</span>
                              </span>
                              <span className="text-xs text-ink/50 tnum whitespace-nowrap text-right">
                                {pr ? (
                                  <>
                                    {pr.done} de {pr.total} {pr.total === 1 ? "tarea" : "tareas"}
                                    {pr.next && <span className="block text-ink/40">próxima {formatDay(pr.next, false)}</span>}
                                  </>
                                ) : (
                                  "sin tareas"
                                )}
                              </span>
                            </Link>
                          </li>
                        )
                      })}
                    </ul>
                  ) : (
                    <p className="text-sm text-ink/45 py-1">Ninguno en desarrollo ahora.</p>
                  )}
                  <p className="mt-3 text-xs text-ink/40 tnum leading-relaxed">
                    {Object.entries(PROJECT_LABELS)
                      .filter(([k]) => k !== "en_desarrollo" && projectCounts[k])
                      .map(([k, label]) => `${label} ${projectCounts[k]}`)
                      .join(" · ")}
                  </p>
                </>
              )}
            </Section>
          </div>
        </div>
      </div>
    </AppShell>
  )
}
