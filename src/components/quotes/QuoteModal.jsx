import { useState, useEffect, useMemo } from "react"
import { Plus, Trash2, Download, Copy, FolderPlus, CircleDollarSign, Undo2, CheckCircle2 } from "lucide-react"
import Modal from "../ui/Modal"
import Input from "../ui/Input"
import Select from "../ui/Select"
import Button from "../ui/Button"
import Spinner from "../ui/Spinner"
import ConfirmModal from "../ui/ConfirmModal"
import Toast from "../ui/Toast"
import { quotesService } from "../../services/quotes.service"
import { clientsService } from "../../services/clients.service"
import { projectsService } from "../../services/projects.service"
import { QUOTE_STATUSES, CURRENCIES } from "../../utils/constants"
import { formatMoney, todayISO, slugify } from "../../utils/formatters"

const emptyItem = () => ({ description: "", detail: "", quantity: "1", unit_price: "", is_optional: false })
const lineTotal = (it) => (Number(it.quantity) || 0) * (Number(it.unit_price) || 0)
const emptyPackage = () => ({ id: null, name: "", description: "", price: "" })
const emptyMilestone = () => ({ id: null, name: "", percent: "", due_date: "", paid_at: null, transaction_id: null })

// Esquema habitual 30/40/30 ligado a hitos del cronograma
const PRESET_MILESTONES = [
  { name: "Anticipo al aprobar", percent: "30" },
  { name: "Presentación del sistema base", percent: "40" },
  { name: "Entrega final / lanzamiento", percent: "30" },
]

const toMilestones = (list = []) =>
  list.map((m) => ({
    id: m.id,
    name: m.name,
    percent: String(m.percent),
    due_date: m.due_date || "",
    paid_at: m.paid_at || null,
    transaction_id: m.transaction_id || null,
  }))

const newQuote = () => ({
  title: "",
  client_id: "",
  project_id: "",
  status: "borrador",
  currency: "ARS",
  issue_date: todayISO(),
  valid_until: todayISO(15),
  discount_percent: "0",
  tax_percent: "0",
  payment_terms: "50% al aprobar el presupuesto, 50% contra entrega.",
  delivery_time: "",
  notes: "",
  internal_notes: "",
  summary: "",
  scope: "",
  roles: "",
  schedule: "",
  support_months: "",
  client_pays_hosting: false,
  selected_package_id: "",
  items: [emptyItem()],
  packages: [],
  milestones: [],
})

const textareaClass =
  "w-full px-4 py-3 rounded-xl bg-charcoal-900/80 border border-ink/10 text-ink placeholder-ink/40 outline-none focus:border-gb-500/60 focus:ring-2 focus:ring-gb-500/20 transition-all duration-200 resize-none disabled:opacity-50"

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="block mb-2 text-sm font-medium text-ink/70">{label}</span>
      {children}
    </label>
  )
}

export default function QuoteModal({ open, quoteId, onClose, onSaved }) {
  const isNew = !quoteId
  const [form, setForm] = useState(newQuote)
  const [number, setNumber] = useState(null)
  const [clients, setClients] = useState([])
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [toast, setToast] = useState(null)

  const showToast = (type, message) => setToast({ type, message, key: Date.now() })

  useEffect(() => {
    if (!open) return
    let cancelled = false
    ;(async () => {
      setLoading(true)
      try {
        const [c, p] = await Promise.all([clientsService.list(), projectsService.list()])
        if (cancelled) return
        setClients(c)
        setProjects(p)

        if (isNew) {
          setForm(newQuote())
          setNumber(null)
        } else {
          const q = await quotesService.getById(quoteId)
          if (cancelled) return
          setNumber(q.number)
          setForm({
            title: q.title,
            client_id: q.client_id || "",
            project_id: q.project_id || "",
            status: q.status,
            currency: q.currency,
            issue_date: q.issue_date || "",
            valid_until: q.valid_until || "",
            discount_percent: String(q.discount_percent ?? 0),
            tax_percent: String(q.tax_percent ?? 0),
            payment_terms: q.payment_terms || "",
            delivery_time: q.delivery_time || "",
            notes: q.notes || "",
            internal_notes: q.internal_notes || "",
            summary: q.summary || "",
            scope: q.scope || "",
            roles: q.roles || "",
            schedule: q.schedule || "",
            support_months: q.support_months == null ? "" : String(q.support_months),
            client_pays_hosting: !!q.client_pays_hosting,
            selected_package_id: q.selected_package_id || "",
            items: q.items.length
              ? q.items.map((i) => ({
                  description: i.description,
                  detail: i.detail || "",
                  quantity: String(i.quantity),
                  unit_price: String(i.unit_price),
                  is_optional: !!i.is_optional,
                }))
              : [emptyItem()],
            packages: q.packages.map((p) => ({
              id: p.id,
              name: p.name,
              description: p.description || "",
              price: String(p.price),
            })),
            milestones: toMilestones(q.milestones),
          })
        }
      } catch (err) {
        showToast("error", err.message || "Error al cargar")
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [open, quoteId, isNew])

  const set = (field, value) => setForm((f) => ({ ...f, [field]: value }))
  const setItem = (idx, field, value) =>
    setForm((f) => ({ ...f, items: f.items.map((it, i) => (i === idx ? { ...it, [field]: value } : it)) }))
  const addItem = () => setForm((f) => ({ ...f, items: [...f.items, emptyItem()] }))
  const removeItem = (idx) =>
    setForm((f) => ({ ...f, items: f.items.length > 1 ? f.items.filter((_, i) => i !== idx) : f.items }))

  const setList = (key, idx, field, value) =>
    setForm((f) => ({ ...f, [key]: f[key].map((x, i) => (i === idx ? { ...x, [field]: value } : x)) }))
  const addTo = (key, make) => setForm((f) => ({ ...f, [key]: [...f[key], make()] }))
  const removeFrom = (key, idx) => setForm((f) => ({ ...f, [key]: f[key].filter((_, i) => i !== idx) }))

  // Los ítems opcionales se muestran aparte y no suman al total
  const totals = useMemo(() => {
    const subtotal = form.items.reduce((s, it) => s + (it.is_optional ? 0 : lineTotal(it)), 0)
    const optional = form.items.reduce((s, it) => s + (it.is_optional ? lineTotal(it) : 0), 0)
    const discount = (subtotal * (Number(form.discount_percent) || 0)) / 100
    const tax = ((subtotal - discount) * (Number(form.tax_percent) || 0)) / 100
    return { subtotal, optional, discount, tax, total: subtotal - discount + tax }
  }, [form.items, form.discount_percent, form.tax_percent])

  // Base de los hitos: precio del paquete elegido o total del presupuesto
  const selectedPackage = form.packages.find((p) => p.id && p.id === form.selected_package_id)
  const paymentBase = selectedPackage ? Number(selectedPackage.price) || 0 : totals.total
  const percentSum = form.milestones.reduce((s, m) => s + (Number(m.percent) || 0), 0)

  // Si el cliente tiene proyectos, se sugieren solo esos (más los propios sin cliente)
  const visibleProjects = form.client_id ? projects.filter((p) => !p.client_id || p.client_id === form.client_id) : projects

  const buildPayload = () => ({
    title: form.title.trim(),
    client_id: form.client_id || null,
    project_id: form.project_id || null,
    status: form.status,
    currency: form.currency,
    issue_date: form.issue_date || null,
    valid_until: form.valid_until || null,
    discount_percent: Number(form.discount_percent) || 0,
    tax_percent: Number(form.tax_percent) || 0,
    payment_terms: form.payment_terms.trim() || null,
    delivery_time: form.delivery_time.trim() || null,
    notes: form.notes.trim() || null,
    internal_notes: form.internal_notes.trim() || null,
    summary: form.summary.trim() || null,
    scope: form.scope.trim() || null,
    roles: form.roles.trim() || null,
    schedule: form.schedule.trim() || null,
    support_months: form.support_months === "" ? null : Number(form.support_months),
    client_pays_hosting: form.client_pays_hosting,
    selected_package_id: form.selected_package_id || null,
    items: form.items
      .filter((it) => it.description.trim())
      .map((it) => ({
        description: it.description.trim(),
        detail: it.detail.trim() || null,
        quantity: Number(it.quantity) || 1,
        unit_price: Number(it.unit_price) || 0,
        is_optional: !!it.is_optional,
      })),
    packages: form.packages
      .filter((p) => p.name.trim())
      .map((p) => ({ id: p.id || null, name: p.name.trim(), description: p.description.trim() || null, price: Number(p.price) || 0 })),
    milestones: form.milestones
      .filter((m) => m.name.trim())
      .map((m) => ({ id: m.id || null, name: m.name.trim(), percent: Number(m.percent) || 0, due_date: m.due_date || null })),
  })

  const save = async () => {
    if (!form.title.trim()) return showToast("error", "Ponele un título al presupuesto")
    const payload = buildPayload()
    if (payload.items.length === 0) return showToast("error", "Agregá al menos un ítem con descripción")
    if (payload.milestones.length > 0) {
      if (payload.milestones.some((m) => m.percent <= 0)) return showToast("error", "Cada hito de pago necesita un porcentaje mayor a 0")
      const sum = payload.milestones.reduce((a, m) => a + m.percent, 0)
      if (Math.abs(sum - 100) > 0.001) return showToast("error", `Los hitos de pago suman ${sum}%, deben sumar 100%`)
    }

    setSaving(true)
    try {
      const saved = isNew ? await quotesService.create(payload) : await quotesService.update(quoteId, payload)
      onSaved?.()
      showToast("success", isNew ? `Presupuesto ${saved.number} creado` : "Presupuesto guardado")
      if (isNew) onClose()
    } catch (err) {
      showToast("error", err.message || "Error al guardar")
    } finally {
      setSaving(false)
    }
  }

  // Presupuesto aprobado -> proyecto en desarrollo, ligado al cliente (que pasa a Activo)
  const createProject = async () => {
    setSaving(true)
    try {
      const base = slugify(form.title) || slugify(number) || "proyecto"
      const payload = {
        title: form.title.trim(),
        status: "en_desarrollo",
        client_id: form.client_id || null,
        is_own_project: false,
        started_at: todayISO(),
        short_description: `Presupuesto ${number}`,
      }
      let project
      try {
        project = await projectsService.create({ ...payload, slug: base })
      } catch (err) {
        if (err.status !== 409) throw err
        project = await projectsService.create({ ...payload, slug: `${base}-${slugify(number)}` })
      }
      await quotesService.update(quoteId, { ...buildPayload(), project_id: project.id })
      setForm((f) => ({ ...f, project_id: project.id }))
      setProjects((list) => [...list, project])

      let activated = false
      if (form.client_id) {
        try {
          await clientsService.update(form.client_id, { status: "activo" })
          activated = true
        } catch { /* el proyecto ya quedó creado; el cliente se puede activar a mano */ }
      }
      onSaved?.()
      showToast("success", activated ? "Proyecto creado y cliente activado" : "Proyecto creado")
    } catch (err) {
      showToast("error", err.message || "No se pudo crear el proyecto")
    } finally {
      setSaving(false)
    }
  }

  const collect = async (milestoneId, undo = false) => {
    setSaving(true)
    try {
      const q = undo
        ? await quotesService.uncollectMilestone(quoteId, milestoneId)
        : await quotesService.collectMilestone(quoteId, milestoneId)
      setForm((f) => ({ ...f, milestones: toMilestones(q.milestones) }))
      onSaved?.()
      showToast("success", undo ? "Cobro deshecho: se quitó el ingreso de Finanzas" : "Cobro registrado en Finanzas")
    } catch (err) {
      showToast("error", err.message || "No se pudo actualizar el cobro")
    } finally {
      setSaving(false)
    }
  }

  const downloadPdf = async () => {
    setSaving(true)
    try {
      await quotesService.downloadPdf(quoteId, number)
    } catch (err) {
      showToast("error", err.message || "No se pudo generar el PDF")
    } finally {
      setSaving(false)
    }
  }

  const duplicate = async () => {
    setSaving(true)
    try {
      const copy = await quotesService.duplicate(quoteId)
      onSaved?.()
      showToast("success", `Duplicado como ${copy.number}`)
      onClose()
    } catch (err) {
      showToast("error", err.message || "No se pudo duplicar")
    } finally {
      setSaving(false)
    }
  }

  const remove = async () => {
    setConfirmDelete(false)
    setSaving(true)
    try {
      await quotesService.delete(quoteId)
      onSaved?.()
      onClose()
    } catch (err) {
      showToast("error", err.message || "No se pudo eliminar")
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <Modal open={open} onClose={onClose} title={isNew ? "Nuevo presupuesto" : `Presupuesto ${number || ""}`} maxWidth="max-w-3xl">
        {loading ? (
          <div className="flex justify-center py-12">
            <Spinner size={24} />
          </div>
        ) : (
          <div className="space-y-5">
            <Input label="Título" value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="Ej: Sitio web institucional" disabled={saving} />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Select label="Cliente" value={form.client_id} onChange={(e) => set("client_id", e.target.value)} disabled={saving}>
                <option value="">Sin cliente</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                    {c.company_name ? ` · ${c.company_name}` : ""}
                  </option>
                ))}
              </Select>
              <Select label="Proyecto (opcional)" value={form.project_id} onChange={(e) => set("project_id", e.target.value)} disabled={saving}>
                <option value="">Sin proyecto</option>
                {visibleProjects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </Select>
              <Select label="Estado" value={form.status} onChange={(e) => set("status", e.target.value)} disabled={saving}>
                {Object.entries(QUOTE_STATUSES).map(([value, s]) => (
                  <option key={value} value={value}>
                    {s.label}
                  </option>
                ))}
              </Select>
              <Select label="Moneda" value={form.currency} onChange={(e) => set("currency", e.target.value)} disabled={saving}>
                {CURRENCIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
              <Input label="Fecha de emisión" type="date" value={form.issue_date} onChange={(e) => set("issue_date", e.target.value)} disabled={saving} />
              <Input label="Válido hasta (opcional)" type="date" value={form.valid_until} onChange={(e) => set("valid_until", e.target.value)} disabled={saving} />
            </div>

            <details className="group rounded-xl border border-ink/[0.08] bg-ink/[0.02]" open={!!(form.summary || form.scope || form.roles || form.schedule)}>
              <summary className="cursor-pointer select-none px-4 py-3 text-sm font-semibold text-ink/60 uppercase tracking-wider">
                Contenido de la propuesta <span className="normal-case font-normal text-ink/40">(opcional, va al PDF)</span>
              </summary>
              <div className="px-4 pb-4 space-y-4">
                <Field label="Resumen ejecutivo">
                  <textarea rows={4} className={textareaClass} value={form.summary} onChange={(e) => set("summary", e.target.value)} placeholder="Qué problema resuelve la solución y cómo" disabled={saving} />
                </Field>
                <Field label="Alcance y soluciones clave">
                  <textarea rows={4} className={textareaClass} value={form.scope} onChange={(e) => set("scope", e.target.value)} placeholder="Funcionalidades principales incluidas" disabled={saving} />
                </Field>
                <Field label="Experiencia por roles">
                  <textarea rows={4} className={textareaClass} value={form.roles} onChange={(e) => set("roles", e.target.value)} placeholder="Qué puede hacer cada tipo de usuario" disabled={saving} />
                </Field>
                <Field label="Plan de trabajo y cronograma">
                  <textarea rows={4} className={textareaClass} value={form.schedule} onChange={(e) => set("schedule", e.target.value)} placeholder="Ej: Semana 1: setup. Semanas 2-3: motor central…" disabled={saving} />
                </Field>
              </div>
            </details>

            <div>
              <h4 className="text-sm font-semibold text-ink/60 mb-3 uppercase tracking-wider">Ítems</h4>
              <div className="space-y-3">
                {form.items.map((it, idx) => (
                  <div key={idx} className="rounded-xl border border-ink/[0.08] bg-ink/[0.03] p-3 space-y-3">
                    <div className="flex gap-2">
                      <input
                        value={it.description}
                        onChange={(e) => setItem(idx, "description", e.target.value)}
                        placeholder="Descripción del ítem"
                        disabled={saving}
                        className="flex-1 min-w-0 px-3 py-2.5 rounded-lg bg-charcoal-900/80 border border-ink/10 text-sm text-ink placeholder-ink/40 outline-none focus:border-gb-500/60"
                      />
                      <button
                        type="button"
                        onClick={() => removeItem(idx)}
                        disabled={form.items.length === 1 || saving}
                        title="Quitar ítem"
                        className="shrink-0 px-2.5 rounded-lg text-ink/45 hover:text-red-300 hover:bg-red-500/10 disabled:opacity-30 disabled:pointer-events-none"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                    <textarea
                      value={it.detail}
                      onChange={(e) => setItem(idx, "detail", e.target.value)}
                      rows={2}
                      placeholder="Detalle (opcional, aparece debajo en el PDF)"
                      disabled={saving}
                      className="w-full px-3 py-2 rounded-lg bg-charcoal-900/80 border border-ink/10 text-xs text-ink placeholder-ink/40 outline-none focus:border-gb-500/60 resize-none"
                    />
                    <label className="flex items-center gap-2 text-xs text-ink/60 cursor-pointer w-fit">
                      <input type="checkbox" checked={it.is_optional} onChange={(e) => setItem(idx, "is_optional", e.target.checked)} disabled={saving} className="accent-gb-500" />
                      Opcional (se muestra aparte y no suma al total)
                    </label>
                    <div className="grid grid-cols-3 gap-3 items-end">
                      <label className="block">
                        <span className="block mb-1 text-[11px] text-ink/40">Cantidad</span>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          inputMode="decimal"
                          value={it.quantity}
                          onChange={(e) => setItem(idx, "quantity", e.target.value)}
                          disabled={saving}
                          className="w-full px-3 py-2 rounded-lg bg-charcoal-900/80 border border-ink/10 text-sm text-ink outline-none focus:border-gb-500/60"
                        />
                      </label>
                      <label className="block">
                        <span className="block mb-1 text-[11px] text-ink/40">Precio unitario</span>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          inputMode="decimal"
                          value={it.unit_price}
                          onChange={(e) => setItem(idx, "unit_price", e.target.value)}
                          disabled={saving}
                          className="w-full px-3 py-2 rounded-lg bg-charcoal-900/80 border border-ink/10 text-sm text-ink outline-none focus:border-gb-500/60"
                        />
                      </label>
                      <p className={`text-right text-sm font-semibold pb-2 ${it.is_optional ? "text-ink/45" : "text-ink"}`}>
                        {it.is_optional && "+ "}
                        {formatMoney(lineTotal(it), form.currency)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
              <Button type="button" variant="secondary" size="sm" className="mt-3" onClick={addItem} disabled={saving}>
                <Plus size={14} /> Agregar ítem
              </Button>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <Input label="Descuento (%)" type="number" min="0" max="100" step="any" inputMode="decimal" value={form.discount_percent} onChange={(e) => set("discount_percent", e.target.value)} disabled={saving} />
              <Select label="IVA" value={form.tax_percent} onChange={(e) => set("tax_percent", e.target.value)} disabled={saving}>
                <option value="0">Sin IVA</option>
                <option value="10.5">10,5%</option>
                <option value="21">21%</option>
              </Select>
            </div>

            <div className="rounded-xl bg-gb-500/10 border border-gb-500/20 p-4 text-sm space-y-1.5">
              <div className="flex justify-between text-ink/60">
                <span>Subtotal</span>
                <span>{formatMoney(totals.subtotal, form.currency)}</span>
              </div>
              {totals.discount > 0 && (
                <div className="flex justify-between text-ink/60">
                  <span>Descuento</span>
                  <span>- {formatMoney(totals.discount, form.currency)}</span>
                </div>
              )}
              {totals.tax > 0 && (
                <div className="flex justify-between text-ink/60">
                  <span>IVA</span>
                  <span>{formatMoney(totals.tax, form.currency)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-bold text-ink pt-1.5 border-t border-ink/10">
                <span>Total</span>
                <span>{formatMoney(totals.total, form.currency)}</span>
              </div>
              {totals.optional > 0 && (
                <div className="flex justify-between text-xs text-ink/50">
                  <span>Opcionales (no incluidos)</span>
                  <span>+ {formatMoney(totals.optional, form.currency)}</span>
                </div>
              )}
            </div>

            <div>
              <h4 className="text-sm font-semibold text-ink/60 mb-1 uppercase tracking-wider">Paquetes alternativos</h4>
              <p className="text-xs text-ink/45 mb-3">Opciones con precio cerrado (ej: base y base + módulos). Se muestran en el PDF como modelos de contratación.</p>
              <div className="space-y-3">
                {form.packages.map((p, idx) => (
                  <div key={idx} className="rounded-xl border border-ink/[0.08] bg-ink/[0.03] p-3 space-y-3">
                    <div className="flex gap-2">
                      <input value={p.name} onChange={(e) => setList("packages", idx, "name", e.target.value)} placeholder="Nombre (ej: Aplicación Web + PWA)" disabled={saving}
                        className="flex-1 min-w-0 px-3 py-2.5 rounded-lg bg-charcoal-900/80 border border-ink/10 text-sm text-ink placeholder-ink/40 outline-none focus:border-gb-500/60" />
                      <input type="number" min="0" step="any" inputMode="decimal" value={p.price} onChange={(e) => setList("packages", idx, "price", e.target.value)} placeholder="Precio" disabled={saving}
                        className="w-32 shrink-0 px-3 py-2.5 rounded-lg bg-charcoal-900/80 border border-ink/10 text-sm text-ink placeholder-ink/40 outline-none focus:border-gb-500/60" />
                      <button type="button" onClick={() => removeFrom("packages", idx)} disabled={saving} title="Quitar paquete"
                        className="shrink-0 px-2.5 rounded-lg text-ink/45 hover:text-red-300 hover:bg-red-500/10 disabled:opacity-30">
                        <Trash2 size={16} />
                      </button>
                    </div>
                    <textarea rows={2} value={p.description} onChange={(e) => setList("packages", idx, "description", e.target.value)} placeholder="Qué incluye" disabled={saving}
                      className="w-full px-3 py-2 rounded-lg bg-charcoal-900/80 border border-ink/10 text-xs text-ink placeholder-ink/40 outline-none focus:border-gb-500/60 resize-none" />
                  </div>
                ))}
              </div>
              <Button type="button" variant="secondary" size="sm" className="mt-3" onClick={() => addTo("packages", emptyPackage)} disabled={saving}>
                <Plus size={14} /> Agregar paquete
              </Button>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-ink/60 mb-1 uppercase tracking-wider">Pagos por hitos</h4>
              <p className="text-xs text-ink/45 mb-3">Los porcentajes deben sumar 100%. Con el presupuesto guardado, cada hito se puede cobrar y genera el ingreso en Finanzas.</p>

              {form.packages.some((p) => p.id) && (
                <Select label="Calcular los hitos sobre" value={form.selected_package_id} onChange={(e) => set("selected_package_id", e.target.value)} disabled={saving}>
                  <option value="">Total del presupuesto ({formatMoney(totals.total, form.currency)})</option>
                  {form.packages.filter((p) => p.id).map((p) => (
                    <option key={p.id} value={p.id}>{p.name} ({formatMoney(Number(p.price) || 0, form.currency)})</option>
                  ))}
                </Select>
              )}

              <div className="space-y-2 mt-3">
                {form.milestones.map((m, idx) => {
                  const paid = !!m.transaction_id
                  const amount = (paymentBase * (Number(m.percent) || 0)) / 100
                  return (
                    <div key={m.id || idx} className="rounded-xl border border-ink/[0.08] bg-ink/[0.03] p-3 space-y-2">
                      <div className="flex gap-2">
                        <input value={m.name} onChange={(e) => setList("milestones", idx, "name", e.target.value)} placeholder="Nombre del hito" disabled={saving || paid}
                          className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-charcoal-900/80 border border-ink/10 text-sm text-ink placeholder-ink/40 outline-none focus:border-gb-500/60 disabled:opacity-60" />
                        <div className="relative w-24 shrink-0">
                          <input type="number" min="0" max="100" step="any" inputMode="decimal" value={m.percent} onChange={(e) => setList("milestones", idx, "percent", e.target.value)} disabled={saving || paid}
                            className="w-full pl-3 pr-7 py-2 rounded-lg bg-charcoal-900/80 border border-ink/10 text-sm text-ink outline-none focus:border-gb-500/60 disabled:opacity-60" />
                          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-ink/40">%</span>
                        </div>
                        <button type="button" onClick={() => removeFrom("milestones", idx)} disabled={saving || paid} title={paid ? "Deshacé el cobro para quitarlo" : "Quitar hito"}
                          className="shrink-0 px-2.5 rounded-lg text-ink/45 hover:text-red-300 hover:bg-red-500/10 disabled:opacity-30 disabled:pointer-events-none">
                          <Trash2 size={16} />
                        </button>
                      </div>
                      <div className="flex flex-wrap items-center gap-3">
                        <label className="flex items-center gap-2 text-[11px] text-ink/40">
                          Fecha estimada
                          <input type="date" value={m.due_date} onChange={(e) => setList("milestones", idx, "due_date", e.target.value)} disabled={saving || paid}
                            className="px-2 py-1 rounded-lg bg-charcoal-900/80 border border-ink/10 text-xs text-ink outline-none focus:border-gb-500/60 disabled:opacity-60" />
                        </label>
                        <span className="ml-auto text-sm font-semibold text-ink">{formatMoney(amount, form.currency)}</span>
                        {!isNew && m.id && (paid ? (
                          <Button type="button" variant="secondary" size="sm" onClick={() => collect(m.id, true)} disabled={saving}>
                            <CheckCircle2 size={14} className="text-emerald-400" /> Cobrado {m.paid_at} <Undo2 size={13} />
                          </Button>
                        ) : (
                          <Button type="button" size="sm" onClick={() => collect(m.id)} disabled={saving}>
                            <CircleDollarSign size={14} /> Registrar cobro
                          </Button>
                        ))}
                      </div>
                    </div>
                  )
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2 mt-3">
                <Button type="button" variant="secondary" size="sm" onClick={() => addTo("milestones", emptyMilestone)} disabled={saving}>
                  <Plus size={14} /> Agregar hito
                </Button>
                {form.milestones.length === 0 && (
                  <Button type="button" variant="secondary" size="sm" disabled={saving}
                    onClick={() => setForm((f) => ({ ...f, milestones: PRESET_MILESTONES.map((m) => ({ ...emptyMilestone(), ...m })) }))}>
                    Usar esquema 30/40/30
                  </Button>
                )}
                {form.milestones.length > 0 && (
                  <span className={`text-xs ml-auto ${Math.abs(percentSum - 100) < 0.001 ? "text-emerald-400" : "text-amber-400"}`}>
                    Suma: {percentSum}%
                  </span>
                )}
              </div>
              {isNew && form.milestones.length > 0 && (
                <p className="text-xs text-ink/45 mt-2">Guardá el presupuesto para poder registrar los cobros.</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
              <Input label="Soporte incluido (meses)" type="number" min="0" max="120" step="1" inputMode="numeric" value={form.support_months} onChange={(e) => set("support_months", e.target.value)} placeholder="Ej: 3" disabled={saving} />
              <label className="flex items-center gap-2 text-sm text-ink/70 cursor-pointer pb-3">
                <input type="checkbox" checked={form.client_pays_hosting} onChange={(e) => set("client_pays_hosting", e.target.checked)} disabled={saving} className="accent-gb-500" />
                Hosting y dominio a cargo del cliente
              </label>
            </div>

            <Field label="Forma de pago">
              <textarea rows={2} className={textareaClass} value={form.payment_terms} onChange={(e) => set("payment_terms", e.target.value)} disabled={saving} />
            </Field>
            <Input label="Plazo de entrega" value={form.delivery_time} onChange={(e) => set("delivery_time", e.target.value)} placeholder="Ej: 30 días hábiles desde la seña" disabled={saving} />
            <Field label="Observaciones (visibles en el PDF)">
              <textarea rows={3} className={textareaClass} value={form.notes} onChange={(e) => set("notes", e.target.value)} placeholder="Qué incluye, qué no incluye, hosting, soporte..." disabled={saving} />
            </Field>
            <Field label="Notas internas (no van al PDF)">
              <textarea rows={2} className={textareaClass} value={form.internal_notes} onChange={(e) => set("internal_notes", e.target.value)} disabled={saving} />
            </Field>

            <div className="sticky bottom-0 -mx-6 -mb-6 px-6 py-4 bg-charcoal-850 border-t border-ink/[0.06] flex flex-wrap gap-2 justify-end">
              {!isNew && (
                <>
                  <Button type="button" variant="danger" size="sm" className="mr-auto" onClick={() => setConfirmDelete(true)} disabled={saving}>
                    <Trash2 size={14} /> <span className="hidden sm:inline">Eliminar</span>
                  </Button>
                  {form.status === "aprobado" && !form.project_id && (
                    <Button type="button" size="sm" onClick={createProject} disabled={saving || !form.title.trim()}>
                      <FolderPlus size={14} /> <span className="hidden sm:inline">Crear proyecto</span>
                    </Button>
                  )}
                  <Button type="button" variant="secondary" size="sm" onClick={duplicate} disabled={saving}>
                    <Copy size={14} /> <span className="hidden sm:inline">Duplicar</span>
                  </Button>
                  <Button type="button" variant="secondary" size="sm" onClick={downloadPdf} disabled={saving}>
                    <Download size={14} /> PDF
                  </Button>
                </>
              )}
              <Button type="button" variant="secondary" size="sm" onClick={onClose} disabled={saving}>
                Cerrar
              </Button>
              <Button type="button" size="sm" onClick={save} disabled={saving}>
                {saving ? <Spinner size={14} /> : isNew ? "Crear" : "Guardar"}
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmModal
        isOpen={confirmDelete}
        title="Eliminar presupuesto"
        message="¿Seguro que querés eliminar este presupuesto? Esta acción no se puede deshacer."
        confirmLabel="Eliminar"
        cancelLabel="Cancelar"
        variant="danger"
        onConfirm={remove}
        onCancel={() => setConfirmDelete(false)}
      />

      {toast && <Toast key={toast.key} type={toast.type} message={toast.message} duration={3500} />}
    </>
  )
}
