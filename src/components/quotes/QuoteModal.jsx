import { useState, useEffect, useMemo } from "react"
import { Plus, Trash2, Download, Copy, FolderPlus } from "lucide-react"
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

const emptyItem = () => ({ description: "", detail: "", quantity: "1", unit_price: "" })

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
  items: [emptyItem()],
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
            items: q.items.length
              ? q.items.map((i) => ({
                  description: i.description,
                  detail: i.detail || "",
                  quantity: String(i.quantity),
                  unit_price: String(i.unit_price),
                }))
              : [emptyItem()],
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

  const totals = useMemo(() => {
    const subtotal = form.items.reduce((s, it) => s + (Number(it.quantity) || 0) * (Number(it.unit_price) || 0), 0)
    const discount = (subtotal * (Number(form.discount_percent) || 0)) / 100
    const tax = ((subtotal - discount) * (Number(form.tax_percent) || 0)) / 100
    return { subtotal, discount, tax, total: subtotal - discount + tax }
  }, [form.items, form.discount_percent, form.tax_percent])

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
    items: form.items
      .filter((it) => it.description.trim())
      .map((it) => ({
        description: it.description.trim(),
        detail: it.detail.trim() || null,
        quantity: Number(it.quantity) || 1,
        unit_price: Number(it.unit_price) || 0,
      })),
  })

  const save = async () => {
    if (!form.title.trim()) return showToast("error", "Ponele un título al presupuesto")
    const payload = buildPayload()
    if (payload.items.length === 0) return showToast("error", "Agregá al menos un ítem con descripción")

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
              <Input label="Válido hasta" type="date" value={form.valid_until} onChange={(e) => set("valid_until", e.target.value)} disabled={saving} />
            </div>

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
                      <p className="text-right text-sm font-semibold text-ink pb-2">
                        {formatMoney((Number(it.quantity) || 0) * (Number(it.unit_price) || 0), form.currency)}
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
