import { api } from "./api"

export const pushService = {
  getPublicKey: () => api.get("/api/push/public-key"),
  subscribe: (subscription) => api.post("/api/push/subscribe", subscription),
  unsubscribe: (endpoint) => api.post("/api/push/unsubscribe", { endpoint }),
  test: () => api.post("/api/push/test"),
}
