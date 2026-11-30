import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Menu, X } from "lucide-react"
import Sidebar from "./Sidebar"
import ThemeToggle from "../ui/ThemeToggle"

export default function AppShell({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false)

  return (
    <div className="flex h-dvh overflow-hidden bg-charcoal-950">
      <div className="hidden md:block relative z-40">
        <Sidebar />
      </div>

      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 bg-black/50 z-40 md:hidden"
          />
        )}
      </AnimatePresence>

      <motion.div
        initial={{ x: "-100%" }}
        animate={{ x: sidebarOpen ? 0 : "-100%" }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
        className="fixed inset-y-0 left-0 z-50 md:hidden"
      >
        <Sidebar mobile />
      </motion.div>

      <main className="flex-1 flex flex-col min-w-0 min-h-0">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="md:hidden sticky top-0 z-30 flex items-center justify-between shrink-0 h-[calc(4rem+env(safe-area-inset-top))] pt-[env(safe-area-inset-top)] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] bg-charcoal-900/90 backdrop-blur-md border-b border-ink/[0.06]"
        >
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-2 hover:bg-ink/10 rounded-lg transition-colors"
            title="Toggle menu"
          >
            {sidebarOpen ? <X size={24} /> : <Menu size={24} />}
          </motion.button>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-gb-400 to-gb-600 shadow-glow flex items-center justify-center overflow-hidden">
              <img src="/logo-grande.jpeg" alt="GB" className="w-full h-full object-cover" />
            </div>
            <span className="text-sm font-semibold text-ink">GB Admin</span>
          </div>
          <ThemeToggle />
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ type: "spring", stiffness: 100, damping: 20 }}
          className="flex-1 min-h-0 min-w-0 overflow-auto pb-[env(safe-area-inset-bottom)]"
        >
          {children}
        </motion.div>
      </main>
    </div>
  )
}