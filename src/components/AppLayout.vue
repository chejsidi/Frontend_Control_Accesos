<script setup>
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const router = useRouter()
const route  = useRoute()
const auth   = useAuthStore()

const nav = [
  { label: 'Panel',     path: '/',          icon: '◼' },
  { label: 'Usuarios',  path: '/usuarios',  icon: '👤' },
  { label: 'Zonas',     path: '/zonas',     icon: '🏢' },
  { label: 'Permisos',  path: '/permisos',  icon: '🔑' },
  { label: 'Registros', path: '/registros', icon: '📋' },
]

function isActive(path) {
  return path === '/' ? route.path === '/' : route.path.startsWith(path)
}

function logout() {
  auth.logout()
  router.push('/login')
}
</script>

<template>
  <div class="shell">
    <!-- ── Sidebar ── -->
    <aside class="sidebar">
      <div class="brand">
        <span class="brand-icon">🔐</span>
        <span class="brand-name">ControlAccess</span>
      </div>

      <nav class="nav">
        <RouterLink
          v-for="item in nav"
          :key="item.path"
          :to="item.path"
          class="nav-link"
          :class="{ active: isActive(item.path) }"
        >
          <span class="nav-icon">{{ item.icon }}</span>
          {{ item.label }}
        </RouterLink>
      </nav>

      <div class="sidebar-footer">
        <div class="user-info">
          <div class="avatar">{{ auth.username?.[0]?.toUpperCase() }}</div>
          <span class="user-name">{{ auth.username }}</span>
        </div>
        <button class="logout-btn" @click="logout" title="Cerrar sesión">⏏</button>
      </div>
    </aside>

    <!-- ── Contenido principal ── -->
    <main class="main">
      <RouterView />
    </main>
  </div>
</template>

<style scoped>
.shell {
  display: flex;
  min-height: 100vh;
}

/* ── Sidebar ── */
.sidebar {
  width: var(--sidebar-width);
  background: var(--sidebar-bg);
  display: flex;
  flex-direction: column;
  position: fixed;
  top: 0;
  left: 0;
  height: 100vh;
  z-index: 10;
}

.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 20px 16px 16px;
  border-bottom: 1px solid rgba(255,255,255,.08);
}
.brand-icon { font-size: 1.3rem; }
.brand-name { color: #f8fafc; font-weight: 700; font-size: 15px; }

.nav {
  flex: 1;
  padding: 12px 8px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.nav-link {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 10px;
  border-radius: var(--radius);
  color: #94a3b8;
  text-decoration: none;
  font-size: 13.5px;
  font-weight: 500;
  transition: background .15s, color .15s;
}
.nav-link:hover { background: rgba(255,255,255,.07); color: #f1f5f9; }
.nav-link.active { background: var(--primary); color: #fff; }
.nav-icon { font-size: 1rem; width: 20px; text-align: center; }

.sidebar-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 12px;
  border-top: 1px solid rgba(255,255,255,.08);
}

.user-info { display: flex; align-items: center; gap: 8px; overflow: hidden; }
.avatar {
  width: 28px;
  height: 28px;
  background: var(--primary);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 12px;
  font-weight: 700;
  flex-shrink: 0;
}
.user-name { color: #94a3b8; font-size: 12.5px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.logout-btn {
  background: none;
  border: none;
  color: #64748b;
  font-size: 1.1rem;
  cursor: pointer;
  padding: 4px;
  border-radius: 4px;
  flex-shrink: 0;
  transition: color .15s;
}
.logout-btn:hover { color: #f87171; }

/* ── Contenido ── */
.main {
  margin-left: var(--sidebar-width);
  flex: 1;
  padding: 28px;
  min-height: 100vh;
}
</style>
