import { useState, useEffect, useMemo } from "react"
import AppShell from "../components/layout/AppShell"
import ProjectGrid from "../components/projects/ProjectGrid"
import ProjectModal from "../components/projects/ProjectModal"
import { useProjects } from "../hooks/useProjects"
import { clientsService } from "../services/clients.service"
import Button from "../components/ui/Button"
import PageHeader from "../components/ui/PageHeader"
import Select from "../components/ui/Select"
import { Plus } from "lucide-react"

export default function ProjectsPage() {
  const [statusFilter, setStatusFilter] = useState("")
  const [isOwnProjectFilter, setIsOwnProjectFilter] = useState(null)
  const [selectedProject, setSelectedProject] = useState(null)
  const [projectModalOpen, setProjectModalOpen] = useState(false)

  const { projects, loading, refetch } = useProjects({
    status: statusFilter || undefined,
    is_own_project: isOwnProjectFilter,
  })

  const [clients, setClients] = useState([])
  useEffect(() => {
    clientsService.list().then(setClients).catch(() => setClients([]))
  }, [])
  const clientById = useMemo(() => new Map(clients.map((c) => [c.id, c])), [clients])

  const handleOpenCreateModal = () => {
    setSelectedProject(null)
    setProjectModalOpen(true)
  }

  const handleOpenEditModal = (project) => {
    setSelectedProject(project)
    setProjectModalOpen(true)
  }

  const handleModalClose = () => {
    setProjectModalOpen(false)
    setSelectedProject(null)
  }

  const handleModalSuccess = () => {
    refetch()
  }

  const toggleOwnProjectFilter = () => {
    setIsOwnProjectFilter((prev) => {
      if (prev === null) return true
      if (prev === true) return false
      return null
    })
  }

  const getOwnProjectButtonLabel = () => {
    if (isOwnProjectFilter === true) return "Propios"
    if (isOwnProjectFilter === false) return "De Clientes"
    return "Todos"
  }

  const getOwnProjectButtonColor = () => {
    if (isOwnProjectFilter === true) return "bg-gb-500/20"
    if (isOwnProjectFilter === false) return "bg-blue-500/20"
    return "bg-ink/[0.05]"
  }

  return (
    <AppShell>
      <div className="flex flex-col h-full min-h-0">
        <PageHeader
          title="Proyectos"
          subtitle={`${projects.length} ${projects.length === 1 ? "proyecto" : "proyectos"}`}
          actions={
            <Button size="sm" onClick={handleOpenCreateModal}>
              <Plus size={16} />
              <span className="hidden sm:inline">Nuevo proyecto</span>
              <span className="sm:hidden">Nuevo</span>
            </Button>
          }
        >
          <div className="flex flex-col sm:flex-row gap-3">
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filtrar por estado"
              className="flex-1 sm:flex-initial sm:min-w-[200px]"
            >
              <option value="">Todos los estados</option>
              <option value="idea">Idea</option>
              <option value="en_desarrollo">En desarrollo</option>
              <option value="finalizado">Finalizado</option>
              <option value="pausado">Pausado</option>
            </Select>

            <button
              onClick={toggleOwnProjectFilter}
              className={`px-4 py-3 rounded-xl text-sm font-medium transition-colors border border-ink/10 text-ink hover:border-ink/25 ${getOwnProjectButtonColor()}`}
            >
              {getOwnProjectButtonLabel()}
            </button>
          </div>
        </PageHeader>

        <div className="flex-1 overflow-y-auto px-5 md:px-8 py-5 md:py-6">
          <ProjectGrid
            projects={projects}
            loading={loading}
            onCardClick={handleOpenEditModal}
            clientById={clientById}
          />
        </div>
      </div>

      <ProjectModal
        isOpen={projectModalOpen}
        onClose={handleModalClose}
        projectId={selectedProject?.id || null}
        onSuccess={handleModalSuccess}
      />
    </AppShell>
  )
}
