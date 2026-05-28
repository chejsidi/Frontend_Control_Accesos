/**
 * Store de autenticación (Pinia).
 * Gestiona los tokens JWT y el nombre de usuario en localStorage.
 */
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

const BASE_URL = import.meta.env.VITE_API_BASE_URL

export const useAuthStore = defineStore('auth', () => {
  // Estado inicial leído desde localStorage para persistir la sesión al recargar
  const accessToken = ref(localStorage.getItem('access_token') ?? null)
  const username = ref(localStorage.getItem('username') ?? null)

  const isAuthenticated = computed(() => !!accessToken.value)

  // ── Login: obtiene los tokens JWT del backend ─────────────────────────────
  async function login(user, password) {
    const res = await fetch(`${BASE_URL}/api/token/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: user, password }),
    })

    if (!res.ok) {
      const error = await res.json().catch(() => ({}))
      throw error // LoginView lo captura y muestra el mensaje
    }

    const data = await res.json()

    accessToken.value = data.access
    username.value = user

    localStorage.setItem('access_token', data.access)
    localStorage.setItem('refresh_token', data.refresh)
    localStorage.setItem('username', user)
  }

  // ── Logout: limpia todo ───────────────────────────────────────────────────
  function logout() {
    accessToken.value = null
    username.value = null
    localStorage.removeItem('access_token')
    localStorage.removeItem('refresh_token')
    localStorage.removeItem('username')
  }

  return { username, isAuthenticated, login, logout }
})
