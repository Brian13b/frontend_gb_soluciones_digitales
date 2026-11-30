const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8001"

class ApiError extends Error {
  constructor(message, status, headers = {}) {
    super(message)
    this.status = status
    this.headers = headers
  }
}

function buildUrl(path, params) {
  let url = `${API_URL}${path}`
  if (params) {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== "")
    ).toString()
    if (qs) url += `?${qs}`
  }
  return url
}

function handleSessionExpired() {
  localStorage.removeItem("gb_token")
  localStorage.removeItem("gb_user")
  sessionStorage.setItem("gb_session_expired", "true")
  window.location.href = "/login"
}

async function errorFrom(res) {
  let detail = "Error en la solicitud"
  try {
    const data = await res.json()
    if (typeof data.detail === "string") detail = data.detail
    else if (Array.isArray(data.detail)) detail = data.detail.map((d) => d.msg).join(". ")
  } catch {
    // la respuesta no era JSON; se deja el mensaje genérico
  }

  const headers = {}
  const clientId = res.headers.get("X-Client-ID")
  if (clientId) headers["X-Client-ID"] = clientId

  return new ApiError(detail, res.status, headers)
}

async function request(path, { method = "GET", body, params, auth = true, blob = false } = {}) {
  const token = localStorage.getItem("gb_token")

  const headers = {}
  if (body !== undefined) headers["Content-Type"] = "application/json"
  if (auth && token) headers["Authorization"] = `Bearer ${token}`

  let res
  try {
    res = await fetch(buildUrl(path, params), {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError("Sin conexión con el servidor. Revisá tu internet.", 0)
  }

  // Solo una sesión autenticada que expira redirige; un login fallido muestra su error.
  if (res.status === 401 && auth) {
    handleSessionExpired()
    throw new ApiError("No autorizado", 401)
  }

  if (!res.ok) throw await errorFrom(res)

  if (res.status === 204) return null
  return blob ? res.blob() : res.json()
}

export const api = {
  get: (path, params) => request(path, { method: "GET", params }),
  getBlob: (path, params) => request(path, { method: "GET", params, blob: true }),
  post: (path, body, opts = {}) => request(path, { method: "POST", body, ...opts }),
  patch: (path, body, opts = {}) => request(path, { method: "PATCH", body, ...opts }),
  delete: (path) => request(path, { method: "DELETE" }),
}

export { ApiError }
