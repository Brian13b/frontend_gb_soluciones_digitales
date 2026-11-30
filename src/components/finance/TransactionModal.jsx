import { useState, useEffect } from "react"
import Modal from "../ui/Modal"
import Input from "../ui/Input"
import Select from "../ui/Select"
import Button from "../ui/Button"
import ConfirmModal from "../ui/ConfirmModal"
import Toast from "../ui/Toast"
import { transactionsService } from "../../services/transactions.service"
import { TX_TYPES, TX_CATEGORIES, CURRENCIES } from "../../utils/constants"
import { todayISO } from "../../utils/formatters"

const blank = (type = "ingreso") => ({
  type,
  amount: "",
  currency: "ARS",
  date: todayISO(),
  category: TX_CATEGORIES[type][0],
  description: "",
})

export default function TransactionModal({ open, transaction, defaultType, onClose, onSaved }) {
  const isNew = !transaction
  const [form, setForm] = useState(blank)
  const [saving, setSaving] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [toast, setToast] = useState(null)

  const showToast = (type, message) => setToast({ type, message, key: Date.now() })

  useEffect(() => {
    if (!open) return
    setForm(
      transaction
        ? {
            type: transaction.type,
            amount: String(transaction.amount),
            currency: transaction.currency,
            date: transaction.date,
            category: transaction.category || "",
            description: transaction.description || "",
          }
        : blank(defaultType || "ingreso")
    )
  }, [open, transaction, defaultType])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const changeType = (type) => setForm((f) => ({ ...f, type, category: TX_CATEGORIES[type][0] }))

  const save = async () => {
    const amount = Number(form.amount)
    if (!(amount > 0)) return showToast("error", "Ingresá un monto mayor a cero")
    if (!form.date) return showToast("error", "Elegí una fecha")
    setSaving(true)
    try {
      const payload = { ...form, amount, description: form.description.trim() || null }
      if (isNew) await transactionsService.create(payload)
      else await transactionsService.update(transaction.id, payload)
      onSaved?.()
      onClose()
    } catch (err) {
      showToast("error", err.message || "No se pudo guardar")
    } finally {
      setSaving(false)
    }
  }

  const remove = async () => {
    setConfirmDelete(false)
    setSaving(true)
    try {
      await transactionsService.delete(transaction.id)
      onSaved?.()
      onClose()
    } catch (err) {
      showToast("error", err.message || "No se pudo eliminar")
    } finally {
      setSaving(false)
    }
  }

  const categories = TX_CATEGORIES[form.type]
  const categoryList = form.category && !categories.includes(form.category) ? [form.category, ...categories] : categories

  return (
    <>
      <Modal open={open} onClose={onClose} title={isNew ? "Nuevo movimiento" : "Editar movimiento"}>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2" role="group" aria-label="Tipo de movimiento">
            {Object.entries(TX_TYPES).map(([value, t]) => (
              <button
                key={value}
                type="button"
                onClick={() => changeType(value)}
                aria-pressed={form.type === value}
                disabled={saving}
                className={`py-2.5 rounded-xl text-sm font-medium border transition-colors ${
                  form.type === value
                    ? `${t.bg} ${t.color} border-current/30`
                    : "bg-ink/[0.04] border-ink/[0.08] text-ink/60 hover:text-ink"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-[1fr_6rem] gap-3">
            <Input
              label="Monto"
              type="number"
              inputMode="decimal"
              min="0"
              step="0.01"
              value={form.amount}
              onChange={(e) => set("amount", e.target.value)}
              placeholder="0,00"
              disabled={saving}
            />
            <Select label="Moneda" value={form.currency} onChange={(e) => set("currency", e.target.value)} disabled={saving}>
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input label="Fecha" type="date" value={form.date} onChange={(e) => set("date", e.target.value)} disabled={saving} />
            <Select label="Categoría" value={form.category} onChange={(e) => set("category", e.target.value)} disabled={saving}>
              {categoryList.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </div>

          <Input
            label="Descripción (opcional)"
            value={form.description}
            onChange={(e) => set("description", e.target.value)}
            placeholder="Ej: Adelanto web Pinturas Sur"
            disabled={saving}
          />

          <div className="flex items-center justify-between gap-3 pt-2">
            {!isNew ? (
              <Button variant="danger" onClick={() => setConfirmDelete(true)} disabled={saving}>
                Eliminar
              </Button>
            ) : (
              <span />
            )}
            <div className="flex gap-2">
              <Button variant="secondary" onClick={onClose} disabled={saving}>
                Cancelar
              </Button>
              <Button onClick={save} loading={saving}>
                Guardar
              </Button>
            </div>
          </div>
        </div>
      </Modal>

      <ConfirmModal
        isOpen={confirmDelete}
        title="Eliminar movimiento"
        message="Se borra de la contabilidad y no se puede deshacer."
        confirmLabel="Eliminar"
        cancelLabel="Cancelar"
        variant="danger"
        onConfirm={remove}
        onCancel={() => setConfirmDelete(false)}
      />
      {toast && <Toast key={toast.key} type={toast.type} message={toast.message} />}
    </>
  )
}
