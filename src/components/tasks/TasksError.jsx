export default function TasksError({ message, onRetry, onDismiss }) {
  if (!message) return null
  return (
    <div role="alert" className="mx-5 md:mx-8 mt-4 flex items-center gap-3 rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-300">
      <span className="flex-1">{message}</span>
      {onRetry && <button type="button" onClick={onRetry} className="font-semibold underline underline-offset-2">Reintentar</button>}
      <button type="button" onClick={onDismiss} className="text-ink/60 hover:text-ink" aria-label="Cerrar aviso">✕</button>
    </div>
  )
}
