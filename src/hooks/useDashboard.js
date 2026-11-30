import { useState, useEffect, useCallback } from "react"
import { conversationsService } from "../services/conversations.service"
import { projectsService } from "../services/projects.service"
import { quotesService } from "../services/quotes.service"
import { clientsService } from "../services/clients.service"

const EMPTY = { conversations: [], projects: [], quotes: [], clients: [] }

/**
 * Carga las fuentes del resumen en paralelo. Si una falla, el resto se muestra igual
 * y `failed` dice cuáles no llegaron.
 */
export function useDashboard() {
  const [data, setData] = useState(EMPTY)
  const [failed, setFailed] = useState([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    const sources = {
      conversations: conversationsService.list({ limit: 100 }),
      projects: projectsService.list(),
      quotes: quotesService.list(),
      clients: clientsService.list(),
    }
    const keys = Object.keys(sources)
    const results = await Promise.allSettled(Object.values(sources))

    const next = { ...EMPTY }
    const errors = []
    results.forEach((r, i) => {
      if (r.status === "fulfilled") next[keys[i]] = r.value
      else errors.push(keys[i])
    })
    setData(next)
    setFailed(errors)
    setLoading(false)
  }, [])

  useEffect(() => {
    load()
    // Al volver a la app (típico en el celular) se refresca; no hay polling en segundo plano
    const onVisible = () => {
      if (!document.hidden) load()
    }
    document.addEventListener("visibilitychange", onVisible)
    return () => document.removeEventListener("visibilitychange", onVisible)
  }, [load])

  return { ...data, failed, loading, reload: load }
}
