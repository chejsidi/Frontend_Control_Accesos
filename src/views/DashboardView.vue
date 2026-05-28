<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { apiFetch } from '@/api/client'

const router = useRouter()
const auth   = useAuthStore()

// Saludo según la hora del día
const hour = new Date().getHours()
const greeting = hour < 12 ? 'Buenos días' : hour < 20 ? 'Buenas tardes' : 'Buenas noches'

const resources = [
  { key: 'usuarios',  label: 'Usuarios',  icon: '👤', path: '/api/usuarios/',  to: '/usuarios',  color: '#6366f1' },
  { key: 'zonas',     label: 'Zonas',     icon: '🏢', path: '/api/zonas/',     to: '/zonas',     color: '#0891b2' },
  { key: 'permisos',  label: 'Permisos',  icon: '🔑', path: '/api/permisos/',  to: '/permisos',  color: '#059669' },
  { key: 'registros', label: 'Registros', icon: '📋', path: '/api/registros/', to: '/registros', color: '#d97706' },
]

// Contadores animados (cada recurso tiene su propio ref para el count-up)
const counts   = ref(Object.fromEntries(resources.map((r) => [r.key, 0])))
const loaded   = ref(false)
const hasError = ref(false)

const recentRegistros = ref([])
const usuarioMap      = ref({})
const zonaMap         = ref({})

// Anima un número de 0 al valor objetivo con easing cúbico
function animateCount(key, target) {
  const duration = 900
  const start    = performance.now()

  function step(now) {
    const progress = Math.min((now - start) / duration, 1)
    const eased    = 1 - Math.pow(1 - progress, 3) // ease-out cubic
    counts.value[key] = Math.round(eased * target)
    if (progress < 1) requestAnimationFrame(step)
  }
  requestAnimationFrame(step)
}

onMounted(async () => {
  try {
    const [u, z, p, r] = await Promise.all([
      apiFetch('/api/usuarios/'),
      apiFetch('/api/zonas/'),
      apiFetch('/api/permisos/'),
      apiFetch('/api/registros/'),
    ])

    // Mapas para resolver FK en la tabla de actividad reciente
    usuarioMap.value = Object.fromEntries(u.map((x) => [x.id, `${x.nombre} ${x.apellidos}`]))
    zonaMap.value    = Object.fromEntries(z.map((x) => [x.id, x.nombre]))
    recentRegistros.value = r.slice(0, 6)

    loaded.value = true

    // Lanza las animaciones con un pequeño retardo escalonado por tarjeta
    const totals = { usuarios: u.length, zonas: z.length, permisos: p.length, registros: r.length }
    resources.forEach((res, i) => {
      setTimeout(() => animateCount(res.key, totals[res.key]), i * 120)
    })
  } catch {
    hasError.value = true
    loaded.value   = true
  }
})
</script>

<template>
  <div>
    <!-- ── Bienvenida ── -->
    <div class="welcome">
      <div class="welcome-text">
        <p class="greeting">{{ greeting }}, <strong>{{ auth.username }}</strong> 👋</p>
        <p class="sub">Aquí tienes un resumen del sistema de control de accesos.</p>
      </div>
    </div>

    <div v-if="hasError" class="alert-error">
      ⚠ No se pudieron cargar los datos. Comprueba que el servidor está activo.
    </div>

    <!-- ── Tarjetas de métricas ── -->
    <div class="cards">
      <RouterLink
        v-for="(r, i) in resources"
        :key="r.key"
        :to="r.to"
        class="card"
        :class="{ 'card--visible': loaded }"
        :style="{ '--card-color': r.color, '--delay': `${i * 80}ms` }"
      >
        <div class="card-icon" :style="{ background: r.color + '18' }">{{ r.icon }}</div>
        <div class="card-info">
          <span class="card-count" :style="{ color: r.color }">{{ counts[r.key] }}</span>
          <span class="card-label">{{ r.label }}</span>
        </div>
        <span class="card-arrow" :style="{ color: r.color }">→</span>
      </RouterLink>
    </div>

    <!-- ── Actividad reciente ── -->
    <div class="section">
      <div class="section-header">
        <h2 class="section-title">Actividad reciente</h2>
        <RouterLink to="/registros" class="section-link">Ver todos →</RouterLink>
      </div>

      <div class="activity-wrap">
        <div v-if="!loaded" class="empty-state">
          <div class="skeleton" v-for="n in 4" :key="n" />
        </div>
        <div v-else-if="!recentRegistros.length" class="empty-state">
          <span class="empty-icon">📭</span>
          <p>No hay registros de acceso todavía</p>
        </div>
        <div v-else class="activity-list">
          <div
            v-for="(r, i) in recentRegistros"
            :key="r.id"
            class="activity-item"
            :class="{ 'activity-item--visible': loaded }"
            :style="{ '--delay': `${300 + i * 60}ms` }"
          >
            <div class="activity-dot" :class="r.resultado === 'permitido' ? 'dot-green' : 'dot-red'" />
            <div class="activity-body">
              <span class="activity-user">{{ usuarioMap[r.usuario] ?? `Usuario ${r.usuario}` }}</span>
              <span class="activity-zona">{{ zonaMap[r.zona] ?? `Zona ${r.zona}` }}</span>
            </div>
            <div class="activity-right">
              <span class="badge" :class="r.resultado === 'permitido' ? 'badge-green' : 'badge-red'">
                {{ r.resultado }}
              </span>
              <span class="activity-time">{{ r.fecha }} · {{ r.hora?.slice(0, 5) }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* ── Bienvenida ── */
.welcome {
  background: linear-gradient(135deg, #1e1b4b 0%, #312e81 100%);
  border-radius: 14px;
  padding: 24px 28px;
  margin-bottom: 24px;
  color: #fff;
}
.greeting { font-size: 20px; font-weight: 600; margin-bottom: 4px; }
.greeting strong { color: #a5b4fc; }
.sub { font-size: 13px; color: #c7d2fe; margin: 0; }

/* ── Tarjetas ── */
.cards {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 14px;
  margin-bottom: 28px;
}

.card {
  background: var(--surface);
  border-radius: 12px;
  padding: 18px 20px;
  display: flex;
  align-items: center;
  gap: 14px;
  box-shadow: var(--shadow);
  border-left: 4px solid var(--card-color);
  text-decoration: none;
  color: var(--text);
  /* Estado inicial: invisible y desplazado hacia abajo */
  opacity: 0;
  transform: translateY(16px);
  transition: opacity .4s ease var(--delay), transform .4s ease var(--delay),
              box-shadow .15s, translate .15s;
}
.card--visible { opacity: 1; transform: translateY(0); }
.card:hover { box-shadow: var(--shadow-md); translate: 0 -2px; }

.card-icon {
  width: 44px;
  height: 44px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.4rem;
  flex-shrink: 0;
}
.card-info  { flex: 1; display: flex; flex-direction: column; }
.card-count { font-size: 30px; font-weight: 700; line-height: 1; }
.card-label { font-size: 11px; color: var(--muted); margin-top: 3px; text-transform: uppercase; letter-spacing: .06em; }
.card-arrow { font-size: 1rem; transition: transform .15s; }
.card:hover .card-arrow { transform: translateX(3px); }

/* ── Sección actividad ── */
.section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}
.section-title { font-size: 16px; font-weight: 600; }
.section-link  { font-size: 12px; color: var(--primary); text-decoration: none; }
.section-link:hover { text-decoration: underline; }

.activity-wrap {
  background: var(--surface);
  border-radius: 12px;
  box-shadow: var(--shadow);
  overflow: hidden;
}

/* Skeletons de carga */
.skeleton {
  height: 56px;
  background: linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 50%, #f1f5f9 75%);
  background-size: 200% 100%;
  animation: shimmer 1.2s infinite;
  border-bottom: 1px solid var(--border);
}
@keyframes shimmer { from { background-position: 200% 0; } to { background-position: -200% 0; } }

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 48px;
  color: var(--muted);
  font-size: 13px;
  gap: 8px;
}
.empty-icon { font-size: 2rem; }

/* Lista de actividad */
.activity-list { display: flex; flex-direction: column; }

.activity-item {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 18px;
  border-bottom: 1px solid var(--border);
  /* Animación de entrada escalonada */
  opacity: 0;
  transform: translateX(-10px);
  transition: opacity .35s ease var(--delay), transform .35s ease var(--delay), background .1s;
}
.activity-item:last-child { border-bottom: none; }
.activity-item--visible   { opacity: 1; transform: translateX(0); }
.activity-item:hover      { background: #fafafa; }

.activity-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}
.dot-green { background: #22c55e; box-shadow: 0 0 0 3px #dcfce7; }
.dot-red   { background: #ef4444; box-shadow: 0 0 0 3px #fee2e2; }

.activity-body {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.activity-user { font-size: 13px; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.activity-zona { font-size: 11px; color: var(--muted); }

.activity-right {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 3px;
}
.activity-time { font-size: 11px; color: var(--muted); white-space: nowrap; }

.alert-error { background: #fef2f2; border: 1px solid #fecaca; color: #b91c1c; padding: 10px 14px; border-radius: var(--radius); margin-bottom: 20px; font-size: 13px; }
</style>
