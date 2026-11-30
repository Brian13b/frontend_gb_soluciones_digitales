import { useState } from "react"
import Modal from "../ui/Modal"
import Input from "../ui/Input"
import Select from "../ui/Select"
import Button from "../ui/Button"
import { TASK_COLUMNS, TASK_PRIORITIES } from "../../utils/constants"
import { hm, DURATIONS, DEFAULT_DURATION } from "../../utils/calendar"

const EMPTY = { title: "", description: "", status: "todo", priority: "media", due_date: "", start_time: "", duration_minutes: DEFAULT_DURATION, project_id: "" }

/** Se monta con `key` distinto por tarea, así el formulario siempre arranca con sus datos. */
export default function TaskModal({ open, onClose, task, defaults, projects, onSave, onDelete }) {
  const [form, setForm] = useState(() => ({
    ...EMPTY,
    ...defaults,
    ...(task && {
      ...task,
      due_date: task.due_date || "",
      start_time: hm(task.start_time),
      duration_minutes: task.duration_minutes || DEFAULT_DURATION,
      project_id: task.project_id ?? "",
    }),
  }))
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const hasDate = !!form.due_date

  const submit = (e) => {
    e.preventDefault()
    if (!form.title.trim()) return
    const timed = hasDate && !!form.start_time
    onSave({
      ...form,
      title: form.title.trim(),
      due_date: form.due_date || null,
      start_time: timed ? form.start_time : null,
      duration_minutes: timed ? Number(form.duration_minutes) || DEFAULT_DURATION : null,
      project_id: form.project_id === "" ? null : form.project_id,
    })
  }

  return (
    <Modal open={open} onClose={onClose} title={task ? "Editar tarea" : "Nueva tarea"}>
      <form onSubmit={submit} className="space-y-4">
        <Input label="Tarea" autoFocus required value={form.title} onChange={set("title")} placeholder="¿Qué hay que hacer?" />
        <label className="block">
          <span className="block mb-2 text-sm font-medium text-ink/70">Detalle</span>
          <textarea
            rows={3}
            value={form.description || ""}
            onChange={set("description")}
            className="w-full px-4 py-3 rounded-xl bg-charcoal-900/80 border border-ink/10 text-ink placeholder-ink/40 outline-none focus:border-gb-500/60 focus:ring-2 focus:ring-gb-500/20 transition-all resize-none"
          />
        </label>
        <Select label="Proyecto" value={form.project_id} onChange={set("project_id")}>
          <option value="">Sin proyecto</option>
          {projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
        </Select>
        <div className="grid grid-cols-2 gap-3">
          <Select label="Estado" value={form.status} onChange={set("status")}>
            {TASK_COLUMNS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
          </Select>
          <Select label="Prioridad" value={form.priority} onChange={set("priority")}>
            {Object.entries(TASK_PRIORITIES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </Select>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <div className="col-span-2 sm:col-span-1 min-w-0">
            <Input label="Fecha" type="date" value={form.due_date} onChange={set("due_date")} />
          </div>
          <Input label="Hora" type="time" step="900" value={form.start_time} onChange={set("start_time")} disabled={!hasDate} />
          <Select label="Duración" value={form.duration_minutes} onChange={set("duration_minutes")} disabled={!hasDate || !form.start_time}>
            {DURATIONS.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
          </Select>
        </div>
        {!hasDate && <p className="text-xs text-ink/45 -mt-2">Elegí una fecha para poder asignar una hora.</p>}
        <div className="flex items-center justify-between pt-2">
          {task ? (
            <Button type="button" variant="danger" size="sm" onClick={() => onDelete(task.id)}>Eliminar</Button>
          ) : <span />}
          <div className="flex gap-2">
            <Button type="button" variant="ghost" onClick={onClose}>Cancelar</Button>
            <Button type="submit">{task ? "Guardar" : "Crear tarea"}</Button>
          </div>
        </div>
      </form>
    </Modal>
  )
}
