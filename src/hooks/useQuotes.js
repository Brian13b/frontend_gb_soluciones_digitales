import { useState, useEffect, useCallback } from "react"
import { quotesService } from "../services/quotes.service"

export function useQuotes(status) {
  const [quotes, setQuotes] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const refetch = useCallback(async () => {
    try {
      setLoading(true)
      setQuotes(await quotesService.list({ status: status || undefined }))
      setError(null)
    } catch (err) {
      setError(err.message)
      setQuotes([])
    } finally {
      setLoading(false)
    }
  }, [status])

  useEffect(() => {
    refetch()
  }, [refetch])

  return { quotes, loading, error, refetch }
}
