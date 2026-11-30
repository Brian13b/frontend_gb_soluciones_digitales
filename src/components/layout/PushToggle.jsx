import { Bell, BellOff, BellRing } from "lucide-react"
import { usePush } from "../../hooks/usePush"

export default function PushToggle({ collapsed = false }) {
  const { supported, needsInstall, permission, subscribed, busy, error, enable, disable, sendTest } = usePush()

  let label = "Activar notificaciones"
  let hint = null
  let Icon = BellOff
  let onClick = enable
  let disabled = busy

  if (!supported) {
    label = "Notificaciones no disponibles"
    hint = "Este navegador no las soporta"
    disabled = true
  } else if (needsInstall) {
    label = "Instalá la app para recibir avisos"
    hint = "En iPhone: Compartir → Agregar a inicio"
    disabled = true
  } else if (permission === "denied") {
    label = "Notificaciones bloqueadas"
    hint = "Habilitalas en los ajustes del navegador"
    disabled = true
  } else if (subscribed) {
    label = "Notificaciones activadas"
    hint = "Tocá para desactivar"
    Icon = BellRing
    onClick = disable
  } else {
    Icon = Bell
  }

  return (
    <div className="px-3 pb-3">
      <button
        onClick={onClick}
        disabled={disabled}
        title={collapsed ? label : undefined}
        className={`w-full flex items-center ${collapsed ? "justify-center" : "gap-3 px-3"} py-2.5 rounded-xl text-xs transition-colors
          ${subscribed ? "text-gb-300 bg-gb-500/10" : "text-ink/50 hover:text-ink/80 hover:bg-ink/5"}
          disabled:opacity-50 disabled:pointer-events-none`}
      >
        <Icon size={16} className="shrink-0" />
        {!collapsed && (
          <span className="text-left leading-tight">
            <span className="block font-medium">{busy ? "Procesando..." : label}</span>
            {(error || hint) && (
              <span className={`block text-[10px] ${error ? "text-red-300" : "text-ink/45"}`}>{error || hint}</span>
            )}
          </span>
        )}
      </button>
      {subscribed && !collapsed && (
        <button
          onClick={() => sendTest().catch(() => {})}
          className="mt-1 ml-3 text-[10px] text-ink/45 hover:text-ink/60 underline"
        >
          Enviar notificación de prueba
        </button>
      )}
    </div>
  )
}
