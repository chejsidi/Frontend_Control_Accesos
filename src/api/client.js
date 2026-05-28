/**
 * Cliente HTTP con fetch nativo.
 *
 * Hace dos cosas automáticamente:
 *   1. Adjunta el JWT (Bearer token) en cada petición.
 *   2. Si el servidor devuelve 401, intenta renovar el token y reintenta una vez.
 *      Si el refresh también falla, limpia la sesión.
 */

const BASE_URL = import.meta.env.VITE_API_BASE_URL

// ── Renovación de token ───────────────────────────────────────────────────────
async function refreshAccessToken() {
  const refresh = localStorage.getItem('refresh_token')
  if (!refresh) return null

  const res = await fetch(`${BASE_URL}/api/token/refresh/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh }),
  })

  if (!res.ok) {
    localStorage.removeItem('access_token')
    localStorage.removeItem('refresh_token')
    return null
  }

  const data = await res.json()
  localStorage.setItem('access_token', data.access)
  return data.access
}

// ── Función principal ─────────────────────────────────────────────────────────
export async function apiFetch(endpoint, options = {}) {
  const token = localStorage.getItem('access_token')

  const headers = {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
    ...options.headers,
  }

  let response = await fetch(`${BASE_URL}${endpoint}`, { ...options, headers })

  // Token expirado: intentar renovar y repetir la petición
  if (response.status === 401) {
    const newToken = await refreshAccessToken()
    if (newToken) {
      headers.Authorization = `Bearer ${newToken}`
      response = await fetch(`${BASE_URL}${endpoint}`, { ...options, headers })
    }
  }

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}))
    throw { status: response.status, data: errorData }
  }

  if (response.status === 204) return null
  return response.json()
}
