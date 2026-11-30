import { api } from "./api"

export const transactionsService = {
  list(filters = {}) {
    return api.get("/api/transactions", { limit: 1000, ...filters })
  },

  create(payload) {
    return api.post("/api/transactions", payload)
  },

  update(id, payload) {
    return api.patch(`/api/transactions/${id}`, payload)
  },

  delete(id) {
    return api.delete(`/api/transactions/${id}`)
  },
}
