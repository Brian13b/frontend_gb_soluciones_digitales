import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react"

const ThemeContext = createContext(null)
const STORAGE_KEY = "gb_theme"
const META_COLORS = { dark: "#0d0f14", light: "#fafbfc" }

function readStored() {
  try {
    const v = localStorage.getItem(STORAGE_KEY)
    if (v === "light" || v === "dark") return v
  } catch { /* storage bloqueado */ }
  return window.matchMedia?.("(prefers-color-scheme: light)").matches ? "light" : "dark"
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", META_COLORS[theme])
}

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(readStored)

  useEffect(() => { applyTheme(theme) }, [theme])

  const setTheme = useCallback((next) => {
    const root = document.documentElement
    root.classList.add("theme-anim")
    setThemeState(next)
    try { localStorage.setItem(STORAGE_KEY, next) } catch { /* sin persistencia */ }
    window.setTimeout(() => root.classList.remove("theme-anim"), 260)
  }, [])

  const toggle = useCallback(() => setTheme(theme === "dark" ? "light" : "dark"), [theme, setTheme])
  const value = useMemo(() => ({ theme, setTheme, toggle }), [theme, setTheme, toggle])

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useTheme() {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error("useTheme debe usarse dentro de ThemeProvider")
  return ctx
}
