import { Sun, Moon } from "lucide-react"
import { useTheme } from "../../context/ThemeContext"

export default function ThemeToggle({ className = "", showLabel = false }) {
  const { theme, toggle } = useTheme()
  const isDark = theme === "dark"
  const label = isDark ? "Cambiar a modo claro" : "Cambiar a modo oscuro"

  return (
    <button
      type="button"
      onClick={toggle}
      title={label}
      aria-label={label}
      className={`inline-flex items-center justify-center gap-2 rounded-xl p-2 text-ink/60 hover:text-ink hover:bg-ink/5 transition-colors ${className}`}
    >
      {isDark ? <Sun size={18} /> : <Moon size={18} />}
      {showLabel && <span className="text-sm font-medium">{isDark ? "Modo claro" : "Modo oscuro"}</span>}
    </button>
  )
}
