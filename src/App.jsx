import { useEffect } from "react"
import { Routes, Route, useNavigate } from "react-router-dom"
import LoginPage from "./pages/LoginPage"
import DashboardPage from "./pages/DashboardPage"
import ConversationsPage from "./pages/ConversationsPage"
import ClientsPage from "./pages/ClientsPage"
import ProjectsPage from "./pages/ProjectsPage"
import QuotesPage from "./pages/QuotesPage"
import BoardPage from "./pages/BoardPage"
import FinancePage from "./pages/FinancePage"
import CalendarPage from "./pages/CalendarPage"
import NotFoundPage from "./pages/NotFoundPage"
import ProtectedRoute from "./components/ProtectedRoute"

const PROTECTED_ROUTES = [
  { path: "/", element: <DashboardPage /> },
  { path: "/conversaciones", element: <ConversationsPage /> },
  { path: "/clientes", element: <ClientsPage /> },
  { path: "/tablero", element: <BoardPage /> },
  { path: "/calendario", element: <CalendarPage /> },
  { path: "/proyectos", element: <ProjectsPage /> },
  { path: "/presupuestos", element: <QuotesPage /> },
  { path: "/finanzas", element: <FinancePage /> },
]

export default function App() {
  const navigate = useNavigate()

  // Al tocar una notificación push con la app abierta, el service worker pide navegar
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return
    const onMessage = (event) => {
      if (event.data?.type === "NAVIGATE" && typeof event.data.url === "string") {
        navigate(event.data.url)
      }
    }
    navigator.serviceWorker.addEventListener("message", onMessage)
    return () => navigator.serviceWorker.removeEventListener("message", onMessage)
  }, [navigate])

  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      {PROTECTED_ROUTES.map(({ path, element }) => (
        <Route key={path} path={path} element={<ProtectedRoute>{element}</ProtectedRoute>} />
      ))}

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
