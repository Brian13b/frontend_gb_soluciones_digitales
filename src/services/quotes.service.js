import { api } from "./api"

export const quotesService = {
  list(filters = {}) {
    return api.get("/api/quotes", { limit: 500, ...filters })
  },

  getById(id) {
    return api.get(`/api/quotes/${id}`)
  },

  create(payload) {
    return api.post("/api/quotes", payload)
  },

  update(id, payload) {
    return api.patch(`/api/quotes/${id}`, payload)
  },

  duplicate(id) {
    return api.post(`/api/quotes/${id}/duplicate`)
  },

  delete(id) {
    return api.delete(`/api/quotes/${id}`)
  },

  /** Descarga el PDF del presupuesto (funciona también en la PWA del celular). */
  async downloadPdf(id, number) {
    const blob = await api.getBlob(`/api/quotes/${id}/pdf`)
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `${number}.pdf`
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 10000)
  },
}
