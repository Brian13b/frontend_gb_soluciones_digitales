import { useState, useMemo } from "react"
import { Plus, Wallet, ChevronLeft, ChevronRight } from "lucide-react"
import AppShell from "../components/layout/AppShell"
import TransactionModal from "../components/finance/TransactionModal"
import Button from "../components/ui/Button"
import PageHeader from "../components/ui/PageHeader"
import Spinner from "../components/ui/Spinner"
import EmptyState from "../components/ui/EmptyState"
import { useTransactions } from "../hooks/useTransactions"
import { TX_TYPES } from "../utils/constants"
import { formatMoney, formatDay } from "../utils/formatters"

const FILTERS = [
  { value: "", label: "Todos" },
  { value: "ingreso", label: "Ingresos" },
  { value: "gasto", label: "Gastos" },
]

const monthKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`

function monthLabel(key) {
  const [y, m] = key.split("-").map(Number)
  const s = new Date(y, m - 1, 1).toLocaleDateString("es-AR", { month: "long", year: "numeric" })
  return s.charAt(0).toUpperCase() + s.slice(1)
}

function shiftMonth(key, delta) {
  const [y, m] = key.split("-").map(Number)
  return monthKey(new Date(y, m - 1 + delta, 1))
}

export default function FinancePage() {
  const { transactions, loading, error, refetch } = useTransactions()
  const [month, setMonth] = useState(() => monthKey(new Date()))
  const [type, setType] = useState("")
  const [selected, setSelected] = useState(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [defaultType, setDefaultType] = useState("ingreso")

  const inMonth = useMemo(() => transactions.filter((t) => t.date?.startsWith(month)), [transactions, month])

  // Totales por moneda: nunca se suman ARS y USD
  const totals = useMemo(() => {
    const acc = {}
    for (const t of inMonth) {
      const row = (acc[t.currency] ||= { ingreso: 0, gasto: 0 })
      row[t.type] += Number(t.amount)
    }
    return Object.entries(acc)
  }, [inMonth])

  const rows = useMemo(
    () => inMonth.filter((t) => !type || t.type === type).sort((a, b) => b.date.localeCompare(a.date)),
    [inMonth, type]
  )

  const openNew = (t) => {
    setSelected(null)
    setDefaultType(t)
    setModalOpen(true)
  }
  const openEdit = (t) => {
    setSelected(t)
    setModalOpen(true)
  }

  return (
    <AppShell>
      <div className="flex flex-col h-full min-h-0">
        <PageHeader
          title="Finanzas"
          subtitle="Ingresos y gastos de la empresa"
          actions={
            <>
              <Button variant="secondary" size="sm" onClick={() => openNew("gasto")}>
                <Plus size={16} />
                Gasto
              </Button>
              <Button size="sm" onClick={() => openNew("ingreso")}>
                <Plus size={16} />
                Ingreso
              </Button>
            </>
          }
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1">
              <button
                onClick={() => setMonth((m) => shiftMonth(m, -1))}
                aria-label="Mes anterior"
                className="p-2 rounded-lg text-ink/60 hover:text-ink hover:bg-ink/5"
              >
                <ChevronLeft size={18} />
              </button>
              <span className="min-w-36 text-center text-sm font-semibold text-ink">{monthLabel(month)}</span>
              <button
                onClick={() => setMonth((m) => shiftMonth(m, 1))}
                aria-label="Mes siguiente"
                className="p-2 rounded-lg text-ink/60 hover:text-ink hover:bg-ink/5"
              >
                <ChevronRight size={18} />
              </button>
            </div>
            <div className="flex gap-2">
              {FILTERS.map((f) => (
                <button
                  key={f.value}
                  onClick={() => setType(f.value)}
                  aria-pressed={type === f.value}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors border ${
                    type === f.value
                      ? "bg-gb-500/20 border-gb-500/40 text-ink"
                      : "bg-ink/[0.04] border-ink/[0.08] text-ink/60 hover:text-ink"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
        </PageHeader>

        <div className="flex-1 overflow-y-auto px-5 md:px-8 py-5 md:py-6">
          {loading ? (
            <div className="flex justify-center py-16">
              <Spinner size={24} />
            </div>
          ) : error ? (
            <EmptyState icon={Wallet} title="No se pudieron cargar los movimientos" description={error} />
          ) : (
            <div className="space-y-5">
              {totals.length > 0 && (
                <div className="grid grid-cols-1 gap-3">
                  {totals.map(([cur, v]) => {
                    const balance = v.ingreso - v.gasto
                    return (
                      <div key={cur} className="glass rounded-2xl p-5 grid grid-cols-3 gap-4">
                        <div>
                          <p className="text-xs text-ink/50 mb-1">Ingresos {cur}</p>
                          <p className="text-base sm:text-lg font-bold text-emerald-300 tnum">{formatMoney(v.ingreso, cur)}</p>
                        </div>
                        <div>
                          <p className="text-xs text-ink/50 mb-1">Gastos {cur}</p>
                          <p className="text-base sm:text-lg font-bold text-red-300 tnum">{formatMoney(v.gasto, cur)}</p>
                        </div>
                        <div>
                          <p className="text-xs text-ink/50 mb-1">Balance {cur}</p>
                          <p className={`text-base sm:text-lg font-bold tnum ${balance < 0 ? "text-red-300" : "text-ink"}`}>
                            {formatMoney(balance, cur)}
                          </p>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}

              {rows.length === 0 ? (
                <EmptyState
                  icon={Wallet}
                  title={inMonth.length === 0 ? "Sin movimientos este mes" : "Nada con ese filtro"}
                  description="Cargá tus ingresos y gastos para llevar la contabilidad al día."
                />
              ) : (
                <div className="grid grid-cols-1 gap-2">
                  {rows.map((t) => {
                    const tp = TX_TYPES[t.type]
                    const income = t.type === "ingreso"
                    return (
                      <button
                        key={t.id}
                        onClick={() => openEdit(t)}
                        className="glass text-left rounded-2xl px-4 py-3.5 hover:border-gb-500/30 transition-colors flex items-center gap-4"
                      >
                        <span className={`size-2 shrink-0 rounded-full ${income ? "bg-emerald-400" : "bg-red-400"}`} title={tp.label} />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-ink truncate">{t.description || t.category || tp.label}</p>
                          <p className="text-xs text-ink/50 truncate">
                            {t.category || tp.label} · {formatDay(t.date)}
                          </p>
                        </div>
                        <p className={`text-sm sm:text-base font-bold tnum whitespace-nowrap ${tp.color}`}>
                          {income ? "+" : "−"} {formatMoney(t.amount, t.currency)}
                        </p>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <TransactionModal
        open={modalOpen}
        transaction={selected}
        defaultType={defaultType}
        onClose={() => setModalOpen(false)}
        onSaved={refetch}
      />
    </AppShell>
  )
}
