import { useState, useMemo } from "react"
import { Plus, FileText } from "lucide-react"
import AppShell from "../components/layout/AppShell"
import QuoteModal from "../components/quotes/QuoteModal"
import Button from "../components/ui/Button"
import PageHeader from "../components/ui/PageHeader"
import Badge from "../components/ui/Badge"
import Spinner from "../components/ui/Spinner"
import EmptyState from "../components/ui/EmptyState"
import { useQuotes } from "../hooks/useQuotes"
import { QUOTE_STATUSES } from "../utils/constants"
import { formatMoney, formatDay } from "../utils/formatters"

const FILTERS = [{ value: "", label: "Todos" }, ...Object.entries(QUOTE_STATUSES).map(([value, s]) => ({ value, label: s.label }))]

export default function QuotesPage() {
  const [status, setStatus] = useState("")
  const [selectedId, setSelectedId] = useState(null)
  const [modalOpen, setModalOpen] = useState(false)
  const { quotes, loading, error, refetch } = useQuotes(status)

  // Resumen por moneda: aprobado vs pendiente de respuesta
  const summary = useMemo(() => {
    const acc = {}
    for (const q of quotes) {
      const bucket = (acc[q.currency] ||= { aprobado: 0, enviado: 0 })
      if (q.status === "aprobado") bucket.aprobado += Number(q.total)
      if (q.status === "enviado") bucket.enviado += Number(q.total)
    }
    return acc
  }, [quotes])

  const openNew = () => {
    setSelectedId(null)
    setModalOpen(true)
  }
  const openEdit = (id) => {
    setSelectedId(id)
    setModalOpen(true)
  }

  return (
    <AppShell>
      <div className="flex flex-col h-full min-h-0">
        <PageHeader
          title="Presupuestos"
          subtitle={`${quotes.length} ${quotes.length === 1 ? "presupuesto" : "presupuestos"}`}
          actions={
            <Button size="sm" onClick={openNew}>
              <Plus size={16} />
              <span className="hidden sm:inline">Nuevo presupuesto</span>
              <span className="sm:hidden">Nuevo</span>
            </Button>
          }
        >
          <div className="flex gap-2 overflow-x-auto scrollbar-none -mx-1 px-1">
            {FILTERS.map((f) => (
              <button
                key={f.value}
                onClick={() => setStatus(f.value)}
                aria-pressed={status === f.value}
                className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors border ${
                  status === f.value
                    ? "bg-gb-500/20 border-gb-500/40 text-ink"
                    : "bg-ink/[0.04] border-ink/[0.08] text-ink/60 hover:text-ink"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {Object.keys(summary).length > 0 && (
            <div className="flex flex-wrap gap-x-6 gap-y-1 mt-4 text-sm text-ink/55">
              {Object.entries(summary).map(([cur, s]) => (
                <span key={cur} className="tnum">
                  <span className="text-emerald-300 font-semibold">{formatMoney(s.aprobado, cur)}</span> aprobado ·{" "}
                  <span className="text-sky-300 font-semibold">{formatMoney(s.enviado, cur)}</span> esperando respuesta
                </span>
              ))}
            </div>
          )}
        </PageHeader>

        <div className="flex-1 overflow-y-auto px-5 md:px-8 py-5 md:py-6">
          {loading ? (
            <div className="flex justify-center py-16">
              <Spinner size={24} />
            </div>
          ) : error ? (
            <EmptyState icon={FileText} title="No se pudieron cargar los presupuestos" description={error} />
          ) : quotes.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="Todavía no hay presupuestos"
              description="Creá el primero y descargalo en PDF para enviarlo al cliente."
            />
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {quotes.map((q) => {
                const st = QUOTE_STATUSES[q.status] || QUOTE_STATUSES.borrador
                return (
                  <button
                    key={q.id}
                    onClick={() => openEdit(q.id)}
                    className="glass text-left rounded-2xl p-4 md:p-5 hover:border-gb-500/30 transition-colors flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-6"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs text-ink/50 tnum">{q.number}</span>
                        <Badge color={st.color} bg={st.bg} ring={st.ring}>
                          {st.label}
                        </Badge>
                      </div>
                      <p className="text-sm font-semibold text-ink truncate">{q.title}</p>
                      <p className="text-xs text-ink/40 truncate">
                        {q.client_name || "Sin cliente"} · Válido hasta {formatDay(q.valid_until)}
                      </p>
                    </div>
                    <p className="text-lg font-bold tracking-tight text-ink tnum sm:text-right whitespace-nowrap">
                      {formatMoney(q.total, q.currency)}
                    </p>
                  </button>
                )
              })}
            </div>
          )}
        </div>
      </div>

      <QuoteModal
        open={modalOpen}
        quoteId={selectedId}
        onClose={() => setModalOpen(false)}
        onSaved={refetch}
      />
    </AppShell>
  )
}
