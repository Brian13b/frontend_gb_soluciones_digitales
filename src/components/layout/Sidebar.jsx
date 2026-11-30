import { useState } from "react"
import { NavLink } from "react-router-dom"
import { motion, AnimatePresence } from "framer-motion"
import { LayoutDashboard, MessagesSquare, Users, FolderKanban, FileText, KanbanSquare, CalendarDays, Wallet, LogOut, ChevronLeft, ChevronRight, Sun, Moon } from "lucide-react"
import { useAuth } from "../../context/AuthContext"
import { useTheme } from "../../context/ThemeContext"
import PushToggle from "./PushToggle"

const NAV_ITEMS = [
  { label: "Inicio", path: "/", icon: LayoutDashboard },
  { label: "Tablero", path: "/tablero", icon: KanbanSquare },
  { label: "Calendario", path: "/calendario", icon: CalendarDays },
  { label: "Conversaciones", path: "/conversaciones", icon: MessagesSquare },
  { label: "Clientes", path: "/clientes", icon: Users },
  { label: "Proyectos", path: "/proyectos", icon: FolderKanban },
  { label: "Presupuestos", path: "/presupuestos", icon: FileText },
  { label: "Finanzas", path: "/finanzas", icon: Wallet },
]

const sidebarVariants = {
  hidden: { opacity: 0, x: -20 },
  visible: {
    opacity: 1,
    x: 0,
    transition: { staggerChildren: 0.04, delayChildren: 0.2 },
  },
}

const navItemVariants = {
  hidden: { opacity: 0, x: -10 },
  visible: { opacity: 1, x: 0 },
}

const COLLAPSED_KEY = "gb-sidebar-collapsed"

function readCollapsed() {
  try {
    return localStorage.getItem(COLLAPSED_KEY) === "1"
  } catch {
    return false
  }
}

export default function Sidebar({ mobile = false }) {
  const { logout } = useAuth()
  const { theme, toggle: toggleTheme } = useTheme()
  const isDark = theme === "dark"
  const ThemeIcon = isDark ? Sun : Moon
  const themeLabel = isDark ? "Cambiar a modo claro" : "Cambiar a modo oscuro"
  const [collapsedPref, setCollapsedPref] = useState(readCollapsed)
  // El drawer móvil siempre va expandido
  const isCollapsed = mobile ? false : collapsedPref

  const toggleCollapsed = () => {
    const next = !collapsedPref
    setCollapsedPref(next)
    try {
      localStorage.setItem(COLLAPSED_KEY, next ? "1" : "0")
    } catch {
      /* sin storage: solo vive en memoria */
    }
  }

  return (
    <motion.aside
      initial={false}
      animate={{ width: isCollapsed ? 80 : 256 }}
      className={`shrink-0 h-dvh sticky top-0 flex flex-col border-r border-ink/[0.08] bg-charcoal-900 relative z-20 ${
        mobile ? "pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)]" : ""
      }`}
    >
      {/* Botón para Colapsar/Expandir */}
      <button
        onClick={toggleCollapsed}
        className={`${mobile ? "hidden" : ""} absolute -right-3 top-8 bg-charcoal-800 border border-ink/[0.08] rounded-full p-1 text-ink/50 hover:text-ink transition-colors z-50 shadow-lg`}
      >
        {isCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
      </button>

      {/* Header con Logo */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 300, damping: 25 }}
        className={`px-6 pt-6 pb-6 border-b border-ink/[0.06] flex items-center ${isCollapsed ? "justify-center px-0" : ""}`}
      >
        <div className="flex items-center gap-3 group cursor-default">
          <div className="w-10 h-10 shrink-0 rounded-2xl bg-gradient-to-br from-gb-400 to-gb-600 flex items-center justify-center overflow-hidden">
            <img src="/logo-grande.jpeg" alt="GB" className="w-full h-full object-cover" />
          </div>
          <AnimatePresence>
            {!isCollapsed && (
              <motion.div
                initial={{ opacity: 0, width: 0 }}
                animate={{ opacity: 1, width: "auto" }}
                exit={{ opacity: 0, width: 0 }}
                className="overflow-hidden whitespace-nowrap"
              >
                <p className="text-sm font-bold text-ink leading-tight">GB Soluciones Digitales</p>
                <p className="text-[11px] text-ink/40 mt-0.5">Admin Panel</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>

      {/* Menu de Navegación */}
      <motion.nav
        variants={sidebarVariants}
        initial="hidden"
        animate="visible"
        className="flex-1 px-3 py-4 space-y-1 overflow-y-auto overflow-x-hidden scrollbar-none"
      >
        {NAV_ITEMS.map((item) => (
          <motion.div key={item.path} variants={navItemVariants}>
            <NavLink
              to={item.path}
              end={item.path === "/"}
              className={({ isActive }) =>
                `relative flex items-center ${
                  isCollapsed ? "justify-center px-0" : "gap-3 px-4"
                } py-2.5 rounded-xl text-sm font-medium transition-all duration-200 group overflow-hidden ${
                  isActive ? "text-ink" : "text-ink/50 hover:text-ink/80"
                }`
              }
              title={isCollapsed ? item.label : ""}
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <motion.div
                      layoutId="sidebar-active"
                      className="absolute inset-0 bg-gradient-to-r from-gb-500/20 to-gb-600/10 border border-gb-500/30 rounded-2xl"
                      transition={{ type: "spring", stiffness: 400, damping: 30 }}
                    />
                  )}
                  {!isActive && (
                    <div className="absolute inset-0 bg-ink/0 group-hover:bg-ink/[0.05] rounded-2xl transition-colors duration-300" />
                  )}
                  <motion.div
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.95 }}
                    className="relative z-10 shrink-0"
                  >
                    <item.icon
                      size={18}
                      className={`transition-colors duration-200 ${
                        isActive ? "text-gb-400" : "text-ink/50 group-hover:text-ink/80"
                      }`}
                    />
                  </motion.div>
                  
                  <AnimatePresence>
                    {!isCollapsed && (
                      <motion.span
                        initial={{ opacity: 0, width: 0 }}
                        animate={{ opacity: 1, width: "auto" }}
                        exit={{ opacity: 0, width: 0 }}
                        className="relative z-10 font-medium overflow-hidden whitespace-nowrap ml-3"
                      >
                        {item.label}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </>
              )}
            </NavLink>
          </motion.div>
        ))}
      </motion.nav>

      <div className="px-3 pb-1">
        <button
          type="button"
          onClick={toggleTheme}
          title={themeLabel}
          aria-label={themeLabel}
          className={`relative w-full flex items-center ${
            isCollapsed ? "justify-center px-0" : "gap-3 px-4"
          } py-2.5 rounded-xl text-sm font-medium transition-all duration-200 group overflow-hidden text-ink/50 hover:text-ink/80`}
        >
          <div className="absolute inset-0 bg-ink/0 group-hover:bg-ink/[0.05] rounded-2xl transition-colors duration-300" />
          <motion.div whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.95 }} className="relative z-10 shrink-0">
            <ThemeIcon size={18} className="text-ink/50 group-hover:text-ink/80 transition-colors duration-200" />
          </motion.div>
          {!isCollapsed && (
            <span className="relative z-10 font-medium overflow-hidden whitespace-nowrap ml-3">
              {isDark ? "Modo claro" : "Modo oscuro"}
            </span>
          )}
        </button>
      </div>
      <PushToggle collapsed={isCollapsed} />

      {/* Cerrar sesión */}
      <div className="px-3 pb-4 pt-3 border-t border-ink/[0.06]">
        <button
          type="button"
          onClick={logout}
          title="Cerrar sesión"
          className={`w-full flex items-center ${
            isCollapsed ? "justify-center" : "gap-3 px-4"
          } py-2.5 rounded-2xl text-sm font-medium text-ink/50 hover:text-red-400 hover:bg-red-500/10 transition-colors`}
        >
          <LogOut size={18} className="shrink-0" />
          {!isCollapsed && <span className="whitespace-nowrap">Cerrar sesión</span>}
        </button>
      </div>
    </motion.aside>
  )
}