import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

import AppLayout       from '@/components/AppLayout.vue'
import LoginView       from '@/views/LoginView.vue'
import DashboardView   from '@/views/DashboardView.vue'
import UsuariosView    from '@/views/UsuariosView.vue'
import ZonasView       from '@/views/ZonasView.vue'
import PermisosView    from '@/views/PermisosView.vue'
import RegistrosView   from '@/views/RegistrosView.vue'

const routes = [
  { path: '/login', name: 'Login', component: LoginView, meta: { public: true } },

  // Rutas protegidas bajo el layout con sidebar
  {
    path: '/',
    component: AppLayout,
    children: [
      { path: '',          name: 'Dashboard', component: DashboardView },
      { path: 'usuarios',  name: 'Usuarios',  component: UsuariosView  },
      { path: 'zonas',     name: 'Zonas',     component: ZonasView     },
      { path: 'permisos',  name: 'Permisos',  component: PermisosView  },
      { path: 'registros', name: 'Registros', component: RegistrosView },
    ],
  },

  { path: '/:pathMatch(.*)*', redirect: '/' },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

router.beforeEach((to) => {
  const auth = useAuthStore()
  if (!to.meta.public && !auth.isAuthenticated) return { name: 'Login' }
  if (to.name === 'Login' && auth.isAuthenticated) return { name: 'Dashboard' }
})

export default router
