import { useState, useEffect } from "react"
import { X, ImageOff } from "lucide-react"
import Modal from "../ui/Modal"
import Input from "../ui/Input"
import Select from "../ui/Select"
import Button from "../ui/Button"
import ConfirmModal from "../ui/ConfirmModal"
import Toast from "../ui/Toast"
import Spinner from "../ui/Spinner"
import { projectsService } from "../../services/projects.service"
import { clientsService } from "../../services/clients.service"
import { PROJECT_STATUSES } from "../../utils/constants"
import { slugify, todayISO } from "../../utils/formatters"

const EMPTY_FORM = {
  title: "",
  slug: "",
  description: "",
  short_description: "",
  technologies: "",
  category: "fullstack",
  status: "idea",
  client_id: "",
  thumbnail_url: "",
  demo_url: "",
  repo_url: "",
  is_published: false,
  is_own_project: false,
  is_featured: false,
  display_order: 0,
  started_at: "",
  finished_at: "",
  deployment_backend: "",
  deployment_frontend: "",
  deployment_database: "",
  deployment_services: "",
}

const TABS = [
  { id: "basic", label: "Esencial" },
  { id: "portfolio", label: "Portfolio" },
  { id: "tech", label: "Info técnica" },
]

const splitTags = (value) =>
  String(value || "")
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean)

function TagsInput({ label, value, onChange, placeholder, disabled }) {
  const [draft, setDraft] = useState("")
  const tags = splitTags(value)

  const commit = (raw = draft) => {
    const incoming = splitTags(raw).filter((t) => !tags.some((x) => x.toLowerCase() === t.toLowerCase()))
    if (incoming.length) onChange([...tags, ...incoming].join(", "))
    setDraft("")
  }
  const remove = (tag) => onChange(tags.filter((t) => t !== tag).join(", "))

  return (
    <div>
      <span className="block mb-2 text-sm font-medium text-ink/70">{label}</span>
      <div className="flex flex-wrap items-center gap-1.5 px-3 py-2.5 rounded-xl bg-charcoal-900/80 border border-ink/10 focus-within:border-gb-500/60 focus-within:ring-2 focus-within:ring-gb-500/20 transition-all">
        {tags.map((tag) => (
          <span key={tag} className="inline-flex items-center gap-1 pl-2.5 pr-1 py-1 rounded-lg bg-gb-500/15 text-xs font-medium text-ink">
            {tag}
            <button
              type="button"
              onClick={() => remove(tag)}
              disabled={disabled}
              aria-label={`Quitar ${tag}`}
              className="p-0.5 rounded text-ink/50 hover:text-ink hover:bg-ink/10"
            >
              <X size={12} />
            </button>
          </span>
        ))}
        <input
          value={draft}
          disabled={disabled}
          onChange={(e) => (e.target.value.includes(",") ? commit(e.target.value) : setDraft(e.target.value))}
          onKeyDown={(e) => {
            if (e.key === "Enter" && draft.trim()) {
              e.preventDefault() // agrega la tecnología sin guardar el formulario
              commit()
            } else if (e.key === "Backspace" && !draft && tags.length) {
              remove(tags[tags.length - 1])
            }
          }}
          onBlur={() => draft.trim() && commit()}
          placeholder={tags.length ? "" : placeholder}
          className="flex-1 min-w-[8rem] bg-transparent outline-none text-sm text-ink placeholder-ink/40"
        />
      </div>
      <p className="mt-1.5 text-xs text-ink/45">Enter o coma para agregar</p>
    </div>
  )
}

function Check({ label, hint, checked, onChange, disabled }) {
  return (
    <label className="flex items-start gap-3 cursor-pointer">
      <input
        type="checkbox"
        checked={checked}
        onChange={onChange}
        disabled={disabled}
        className="mt-0.5 w-4 h-4 rounded cursor-pointer accent-gb-500 disabled:opacity-50"
      />
      <span>
        <span className="block text-sm font-medium text-ink">{label}</span>
        {hint && <span className="block text-xs text-ink/50">{hint}</span>}
      </span>
    </label>
  )
}

export default function ProjectModal({ isOpen, onClose, projectId = null, onSuccess }) {
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false)
  const [toast, setToast] = useState(null)
  const [tab, setTab] = useState("basic")
  const [slugTouched, setSlugTouched] = useState(false)
  const [thumbFailed, setThumbFailed] = useState(false)
  const [formData, setFormData] = useState(EMPTY_FORM)
  const [clients, setClients] = useState([])

  const isCreateMode = !projectId

  useEffect(() => {
    if (!isOpen) return
    setTab("basic")
    setThumbFailed(false)
    clientsService.list().then(setClients).catch(() => setClients([]))

    if (isCreateMode) {
      setFormData(EMPTY_FORM)
      setSlugTouched(false)
      return
    }

    let cancelled = false
    const loadProject = async () => {
      setLoading(true)
      try {
        const data = await projectsService.getById(projectId)
        if (cancelled) return
        const deploymentInfo = data.deployment_info || {}
        setSlugTouched(true) // al editar, el slug existente no se pisa
        setFormData({
          title: data.title || "",
          slug: data.slug || "",
          description: data.description || "",
          short_description: data.short_description || "",
          technologies: Array.isArray(data.technologies) ? data.technologies.join(", ") : data.technologies || "",
          category: data.category || "fullstack",
          status: data.status || "idea",
          client_id: data.client_id || "",
          thumbnail_url: data.thumbnail_url || "",
          demo_url: data.demo_url || "",
          repo_url: data.repo_url || "",
          is_published: data.is_published || false,
          is_own_project: data.is_own_project || false,
          is_featured: data.is_featured || false,
          display_order: data.display_order || 0,
          started_at: (data.started_at || "").slice(0, 10),
          finished_at: (data.finished_at || "").slice(0, 10),
          deployment_backend: deploymentInfo.backend || "",
          deployment_frontend: deploymentInfo.frontend || "",
          deployment_database: deploymentInfo.database || "",
          deployment_services: deploymentInfo.services || "",
        })
      } catch (error) {
        if (!cancelled) setToast({ type: "error", message: error.detail || "Error al cargar el proyecto" })
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    loadProject()
    return () => { cancelled = true }
  }, [isOpen, projectId, isCreateMode])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 3500)
    return () => clearTimeout(timer)
  }, [toast])

  const handleFieldChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    if (field === "thumbnail_url") setThumbFailed(false)
  }

  const handleTitleChange = (value) => {
    setFormData((prev) => ({ ...prev, title: value, ...(slugTouched ? {} : { slug: slugify(value) }) }))
  }

  // Al cambiar de estado se completan solas las fechas que corresponden
  const handleStatusChange = (value) => {
    setFormData((prev) => ({
      ...prev,
      status: value,
      started_at: value === "en_desarrollo" && !prev.started_at ? todayISO() : prev.started_at,
      finished_at: value === "finalizado" && !prev.finished_at ? todayISO() : prev.finished_at,
    }))
  }

  const toggle = (field) => setFormData((prev) => ({ ...prev, [field]: !prev[field] }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (saving) return

    if (!formData.title.trim() || !formData.slug.trim()) {
      setTab("basic")
      setToast({ type: "error", message: "El título y la URL (slug) son obligatorios" })
      return
    }

    setSaving(true)
    try {
      const payload = {
        title: formData.title,
        slug: formData.slug,
        description: formData.description,
        short_description: formData.short_description,
        technologies: formData.technologies, // el backend espera un string separado por comas
        category: formData.category,
        status: formData.status,
        client_id: formData.client_id || null,
        thumbnail_url: formData.thumbnail_url,
        demo_url: formData.demo_url,
        repo_url: formData.repo_url,
        is_published: formData.is_published,
        is_own_project: formData.is_own_project,
        is_featured: formData.is_featured,
        display_order: parseInt(formData.display_order, 10) || 0,
        started_at: formData.started_at || null,
        finished_at: formData.finished_at || null,
        deployment_info: {
          backend: formData.deployment_backend || null,
          frontend: formData.deployment_frontend || null,
          database: formData.deployment_database || null,
          services: formData.deployment_services || null,
        },
      }

      if (isCreateMode) await projectsService.create(payload)
      else await projectsService.update(projectId, payload)

      setToast({ type: "success", message: isCreateMode ? "Proyecto creado" : "Proyecto guardado" })
      onClose()
      onSuccess?.()
    } catch (error) {
      if (error.status === 409) {
        setTab("basic")
        setToast({ type: "error", message: "Ya existe un proyecto con esa URL. Elegí una diferente." })
      } else {
        setToast({ type: "error", message: error.detail || "Error al guardar el proyecto" })
      }
    } finally {
      setSaving(false)
    }
  }

  const handleConfirmDelete = async () => {
    setConfirmDeleteOpen(false)
    setSaving(true)
    try {
      await projectsService.delete(projectId)
      setToast({ type: "success", message: "Proyecto eliminado" })
      onClose()
      onSuccess?.()
    } catch (error) {
      setToast({ type: "error", message: error.detail || "Error al eliminar el proyecto" })
    } finally {
      setSaving(false)
    }
  }

  const field = (name) => ({
    value: formData[name],
    onChange: (e) => handleFieldChange(name, e.target.value),
    disabled: saving,
  })

  return (
    <>
      <Modal
        open={isOpen}
        onClose={onClose}
        title={isCreateMode ? "Nuevo proyecto" : "Editar proyecto"}
        maxWidth="max-w-2xl"
      >
        {loading ? (
          <div className="flex justify-center py-12">
            <Spinner size={24} />
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate>
            <div role="tablist" className="flex gap-1 mb-5 p-1 rounded-xl bg-ink/[0.05]">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === t.id}
                  onClick={() => setTab(t.id)}
                  className={`flex-1 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    tab === t.id ? "bg-charcoal-850 text-ink shadow-soft" : "text-ink/55 hover:text-ink"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="space-y-4">
              {tab === "basic" && (
                <>
                  <Input
                    label="Título"
                    autoFocus
                    value={formData.title}
                    onChange={(e) => handleTitleChange(e.target.value)}
                    placeholder="Ej: Web de Pinturas Sur"
                    disabled={saving}
                  />
                  <div>
                    <Input
                      label="URL (slug)"
                      value={formData.slug}
                      onChange={(e) => {
                        setSlugTouched(true)
                        handleFieldChange("slug", slugify(e.target.value))
                      }}
                      placeholder="web-de-pinturas-sur"
                      disabled={saving}
                    />
                    <p className="mt-1.5 text-xs text-ink/45">Se completa sola desde el título. Podés editarla.</p>
                  </div>
                  <Input label="Descripción corta" {...field("short_description")} placeholder="Una línea que se ve en la tarjeta" />
                  <label className="block">
                    <span className="block mb-2 text-sm font-medium text-ink/70">Descripción (opcional)</span>
                    <textarea
                      {...field("description")}
                      rows={4}
                      placeholder="Contá de qué trata, qué problema resuelve…"
                      className="w-full px-4 py-3 rounded-xl bg-charcoal-900/80 border border-ink/10 text-ink placeholder-ink/40 outline-none focus:border-gb-500/60 focus:ring-2 focus:ring-gb-500/20 transition-all resize-none disabled:opacity-50"
                    />
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Select label="Estado" value={formData.status} onChange={(e) => handleStatusChange(e.target.value)} disabled={saving}>
                      {Object.entries(PROJECT_STATUSES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                    </Select>
                    <Select label="Categoría" {...field("category")}>
                      <option value="frontend">Frontend</option>
                      <option value="backend">Backend</option>
                      <option value="fullstack">Fullstack</option>
                      <option value="mobile">Mobile</option>
                      <option value="devops">DevOps</option>
                      <option value="otro">Otro</option>
                    </Select>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                    <Select label="Cliente" {...field("client_id")}>
                      <option value="">Sin cliente</option>
                      {clients.map((c) => <option key={c.id} value={c.id}>{c.name}{c.company_name ? ` · ${c.company_name}` : ""}</option>)}
                    </Select>
                    <div className="sm:pt-8">
                      <Check
                        label="Proyecto propio"
                        hint="Desmarcalo si es un trabajo para un cliente"
                        checked={formData.is_own_project}
                        onChange={() => toggle("is_own_project")}
                        disabled={saving}
                      />
                    </div>
                  </div>
                  <TagsInput
                    label="Tecnologías"
                    value={formData.technologies}
                    onChange={(v) => handleFieldChange("technologies", v)}
                    placeholder="React, FastAPI, PostgreSQL…"
                    disabled={saving}
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Input label="Fecha de inicio" type="date" {...field("started_at")} />
                    <Input label="Fecha de finalización" type="date" {...field("finished_at")} />
                  </div>
                </>
              )}

              {tab === "portfolio" && (
                <>
                  <div className="flex gap-4 items-start">
                    <div className="w-32 h-24 shrink-0 rounded-xl overflow-hidden border border-ink/10 bg-ink/[0.04] flex items-center justify-center">
                      {formData.thumbnail_url && !thumbFailed ? (
                        <img
                          src={formData.thumbnail_url}
                          alt="Vista previa"
                          onError={() => setThumbFailed(true)}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <ImageOff size={20} className="text-ink/30" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <Input label="Imagen de portada (URL)" {...field("thumbnail_url")} placeholder="https://ejemplo.com/imagen.jpg" />
                      {thumbFailed && <p className="mt-1.5 text-xs text-red-300">No se pudo cargar la imagen. Revisá el enlace.</p>}
                    </div>
                  </div>
                  <Input label="URL de la demo" {...field("demo_url")} placeholder="https://demo.ejemplo.com" />
                  <Input label="URL del repositorio" {...field("repo_url")} placeholder="https://github.com/usuario/proyecto" />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                    <Input label="Orden en el portfolio" type="number" {...field("display_order")} placeholder="0" />
                  </div>
                  <div className="space-y-3 pt-1">
                    <Check label="Publicado" hint="Visible en el sitio público" checked={formData.is_published} onChange={() => toggle("is_published")} disabled={saving} />
                    <Check label="Destacado" hint="Aparece primero en el portfolio" checked={formData.is_featured} onChange={() => toggle("is_featured")} disabled={saving} />
                  </div>
                </>
              )}

              {tab === "tech" && (
                <>
                  <p className="text-sm text-ink/55">Datos internos de despliegue. No se muestran en el sitio público.</p>
                  <Input label="Backend" {...field("deployment_backend")} placeholder="Railway, Heroku, AWS…" />
                  <Input label="Frontend" {...field("deployment_frontend")} placeholder="Vercel, Netlify, GitHub Pages…" />
                  <Input label="Base de datos" {...field("deployment_database")} placeholder="PostgreSQL (Railway), MongoDB Atlas…" />
                  <Input label="Servicios externos" {...field("deployment_services")} placeholder="OpenAI, Cloudinary, Stripe…" />
                </>
              )}
            </div>

            <div className="sticky -bottom-6 -mx-6 -mb-6 mt-6 px-6 py-4 flex gap-3 justify-end border-t border-ink/[0.08] bg-charcoal-850">
              {!isCreateMode && (
                <Button type="button" variant="danger" className="mr-auto" onClick={() => setConfirmDeleteOpen(true)} disabled={saving}>
                  Eliminar
                </Button>
              )}
              <Button type="button" variant="secondary" onClick={onClose} disabled={saving}>
                Cancelar
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? (
                  <span className="flex items-center gap-2">
                    <Spinner size={16} />
                    {isCreateMode ? "Creando…" : "Guardando…"}
                  </span>
                ) : isCreateMode ? (
                  "Crear proyecto"
                ) : (
                  "Guardar cambios"
                )}
              </Button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmModal
        isOpen={confirmDeleteOpen}
        title="Eliminar proyecto"
        message="¿Seguro que querés eliminar este proyecto? Esta acción no se puede deshacer."
        confirmLabel="Eliminar"
        cancelLabel="Cancelar"
        variant="danger"
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmDeleteOpen(false)}
      />

      {toast && <Toast type={toast.type} message={toast.message} duration={3500} />}
    </>
  )
}
