import { useState, useEffect, useCallback } from "react"
import { transactionsService } from "../services/transactions.service"

export function useTransactions() {
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const refetch = useCallback(async () => {
    try {
      setLoading(true)
      setTransactions(await transactionsService.list())
      setError(null)
    } catch (err) {
      setError(err.message)
      setTransactions([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refetch()
  }, [refetch])

  return { transactions, loading, error, refetch }
}
