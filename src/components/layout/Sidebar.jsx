import { useState } from "react"
import { NavLink } from "react-router-dom"
import { motion, AnimatePresence } from "framer-motion"
import { LayoutDashboard, MessagesSquare, Users, FolderKanban, FileText, KanbanSquare, CalendarDays, LogOut, ChevronLeft, ChevronRight } from "lucide-react"
import { useAuth } from "../../context/AuthContext"
import PushToggle from "./PushToggle"
import ThemeToggle from "../ui/ThemeToggle"

const NAV_ITEMS = [
  { label: "Inicio", path: "/", icon: LayoutDashboard },
  { label: "Tablero", path: "/tablero", icon: KanbanSquare },
  { label: "Calendario", path: "/calendario", icon: CalendarDays },
  { label: "Conversaciones", path: "/conversaciones", icon: MessagesSquare },
  { label: "Clientes", path: "/clientes", icon: Users },
  { label: "Proyectos", path: "/proyectos", icon: FolderKanban },
  { label: "Presupuestos", path: "/presupuestos", icon: FileText },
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

export default function Sidebar() {
  const { user, logout } = useAuth()
  const [isCollapsed, setIsCollapsed] = useState(false)

  return (
    <motion.aside
      initial={false}
      animate={{ width: isCollapsed ? 80 : 256 }}
      className="shrink-0 h-screen sticky top-0 flex flex-col border-r border-ink/[0.08] bg-charcoal-900 relative z-20"
    >
      {/* Botón para Colapsar/Expandir */}
      <button
        onClick={() => setIsCollapsed(!isCollapsed)}
        className="absolute -right-3 top-8 bg-charcoal-800 border border-ink/[0.08] rounded-full p-1 text-ink/50 hover:text-ink transition-colors z-50 shadow-lg"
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

      <div className={`px-3 pb-1 ${isCollapsed ? "flex justify-center" : ""}`}>
        <ThemeToggle showLabel={!isCollapsed} className={isCollapsed ? "" : "w-full justify-start px-4 py-2.5"} />
      </div>
      <PushToggle collapsed={isCollapsed} />

      {/* Perfil de Usuario */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 300, damping: 25, delay: 0.3 }}
        className="p-4 border-t border-ink/[0.06] bg-charcoal-900/20"
      >
        <motion.div
          whileHover={{ backgroundColor: "rgba(255, 255, 255, 0.08)" }}
          className={`flex items-center ${isCollapsed ? "justify-center px-0 flex-col gap-4" : "gap-3 px-3"} py-3 rounded-xl transition-colors duration-200 group`}
        >
          <motion.div
            whileHover={{ scale: 1.1 }}
            className="w-9 h-9 shrink-0 rounded-full bg-gradient-to-br from-gb-400 to-gb-600 flex items-center justify-center text-xs font-bold text-white shadow-glow"
          >
            {user?.email?.[0]?.toUpperCase() || "U"}
          </motion.div>
          
          <AnimatePresence>
            {!isCollapsed && (
              <motion.div
                initial={{ opacity: 0, width: 0 }}
                animate={{ opacity: 1, width: "auto" }}
                exit={{ opacity: 0, width: 0 }}
                className="flex-1 min-w-0 overflow-hidden whitespace-nowrap"
              >
                <p className="text-xs font-medium text-ink/80 truncate">{user?.email}</p>
                <p className="text-[10px] text-ink/45 truncate">En línea</p>
              </motion.div>
            )}
          </AnimatePresence>

          <motion.button
            whileHover={{ scale: 1.15, color: "#ff6b6b" }}
            whileTap={{ scale: 0.9 }}
            onClick={logout}
            title="Cerrar sesión"
            className={`text-ink/45 hover:text-red-400 transition-all ${
              isCollapsed ? "opacity-100" : "opacity-0 group-hover:opacity-100"
            }`}
          >
            <LogOut size={16} />
          </motion.button>
        </motion.div>
      </motion.div>
    </motion.aside>
  )
}