<script setup>
import { ref, computed, onMounted } from 'vue'
import { apiFetch } from '@/api/client'
import AppModal from '@/components/AppModal.vue'

const ESTADOS = ['activo', 'caducado', 'revocado']
const ESTADO_BADGE = { activo: 'badge-green', caducado: 'badge-gray', revocado: 'badge-red' }

const permisos  = ref([])
const usuarios  = ref([])
const zonas     = ref([])
const loading   = ref(false)
const error     = ref('')
const search    = ref('')
const showModal = ref(false)
const saving    = ref(false)
const formError = ref('')

const emptyForm = () => ({ id: null, codigo: '', usuario: '', zona: '', fecha_inicio: '', fecha_fin: '', estado: 'activo' })
const form   = ref(emptyForm())
const isEdit = computed(() => !!form.value.id)

// Mapas id→nombre para mostrar en la tabla sin navegar al objeto anidado
const usuarioMap = computed(() => Object.fromEntries(usuarios.value.map((u) => [u.id, `${u.apellidos}, ${u.nombre}`])))
const zonaMap    = computed(() => Object.fromEntries(zonas.value.map((z) => [z.id, z.nombre])))

const filtered = computed(() => {
  const q = search.value.toLowerCase()
  return permisos.value.filter((p) =>
    [p.codigo, usuarioMap.value[p.usuario], zonaMap.value[p.zona], p.estado].some((f) => f?.toLowerCase().includes(q))
  )
})

async function load() {
  loading.value = true
  error.value   = ''
  try {
    // Carga permisos, usuarios y zonas en paralelo (usuarios y zonas alimentan los selects del formulario)
    const [p, u, z] = await Promise.all([
      apiFetch('/api/permisos/'),
      apiFetch('/api/usuarios/'),
      apiFetch('/api/zonas/'),
    ])
    permisos.value = p
    usuarios.value = u
    zonas.value    = z
  } catch {
    error.value = 'Error al cargar los permisos'
  } finally {
    loading.value = false
  }
}

function openCreate() { form.value = emptyForm(); formError.value = ''; showModal.value = true }
function openEdit(p)  { form.value = { ...p };   formError.value = ''; showModal.value = true }
function closeModal() { showModal.value = false }

async function save() {
  saving.value = true
  formError.value = ''
  try {
    const body = { ...form.value, fecha_fin: form.value.fecha_fin || null }
    if (isEdit.value) {
      await apiFetch(`/api/permisos/${form.value.id}/`, { method: 'PUT', body: JSON.stringify(body) })
    } else {
      await apiFetch('/api/permisos/', { method: 'POST', body: JSON.stringify(body) })
    }
    closeModal()
    await load()
  } catch (e) {
    formError.value = JSON.stringify(e.data ?? 'Error al guardar')
  } finally {
    saving.value = false
  }
}

async function remove(id) {
  if (!confirm('¿Eliminar este permiso?')) return
  try {
    await apiFetch(`/api/permisos/${id}/`, { method: 'DELETE' })
    await load()
  } catch {
    alert('Error al eliminar el permiso')
  }
}

onMounted(load)
</script>

<template>
  <div>
    <div class="page-header">
      <div>
        <h1 class="page-title">Permisos</h1>
        <p class="page-sub">Gestión de permisos de acceso por usuario y zona</p>
      </div>
      <button class="btn btn-primary" @click="openCreate">+ Nuevo permiso</button>
    </div>

    <div class="toolbar">
      <input v-model="search" class="search" type="text" placeholder="Buscar por código, usuario, zona…" />
      <span class="count">{{ filtered.length }} resultados</span>
    </div>

    <div v-if="error" class="alert-error">{{ error }}</div>

    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Código</th>
            <th>Usuario</th>
            <th>Zona</th>
            <th>Inicio</th>
            <th>Fin</th>
            <th>Estado</th>
            <th>Vigente</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="loading"><td colspan="8" class="empty">Cargando…</td></tr>
          <tr v-else-if="!filtered.length"><td colspan="8" class="empty">Sin resultados</td></tr>
          <tr v-for="p in filtered" :key="p.id">
            <td class="mono">{{ p.codigo }}</td>
            <td>{{ usuarioMap[p.usuario] ?? p.usuario }}</td>
            <td>{{ zonaMap[p.zona] ?? p.zona }}</td>
            <td>{{ p.fecha_inicio }}</td>
            <td>{{ p.fecha_fin ?? '–' }}</td>
            <td><span class="badge" :class="ESTADO_BADGE[p.estado]">{{ p.estado }}</span></td>
            <td>
              <span class="badge" :class="p.esta_vigente ? 'badge-green' : 'badge-red'">
                {{ p.esta_vigente ? 'Sí' : 'No' }}
              </span>
            </td>
            <td class="actions">
              <button class="btn btn-ghost" @click="openEdit(p)">Editar</button>
              <button class="btn btn-danger" @click="remove(p.id)">Eliminar</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <AppModal :open="showModal" :title="isEdit ? 'Editar permiso' : 'Nuevo permiso'" @close="closeModal">
      <form class="form-grid" @submit.prevent="save">
        <div class="field full">
          <label>Código</label>
          <input v-model="form.codigo" type="text" placeholder="PERM-001" required />
        </div>
        <div class="field">
          <label>Usuario</label>
          <select v-model="form.usuario" required>
            <option value="" disabled>Selecciona…</option>
            <option v-for="u in usuarios" :key="u.id" :value="u.id">{{ u.apellidos }}, {{ u.nombre }}</option>
          </select>
        </div>
        <div class="field">
          <label>Zona</label>
          <select v-model="form.zona" required>
            <option value="" disabled>Selecciona…</option>
            <option v-for="z in zonas" :key="z.id" :value="z.id">{{ z.nombre }}</option>
          </select>
        </div>
        <div class="field">
          <label>Fecha inicio</label>
          <input v-model="form.fecha_inicio" type="date" required />
        </div>
        <div class="field">
          <label>Fecha fin</label>
          <input v-model="form.fecha_fin" type="date" />
        </div>
        <div class="field">
          <label>Estado</label>
          <select v-model="form.estado">
            <option v-for="e in ESTADOS" :key="e" :value="e">{{ e }}</option>
          </select>
        </div>
        <p v-if="formError" class="form-error full">{{ formError }}</p>
      </form>

      <template #footer>
        <button class="btn btn-ghost" @click="closeModal">Cancelar</button>
        <button class="btn btn-primary" :disabled="saving" @click="save">
          {{ saving ? 'Guardando…' : isEdit ? 'Guardar cambios' : 'Crear permiso' }}
        </button>
      </template>
    </AppModal>
  </div>
</template>

<style scoped>
.page-header { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 24px; }
.page-title  { font-size: 22px; font-weight: 700; margin-bottom: 2px; }
.page-sub    { color: var(--muted); font-size: 13px; }
.toolbar { display: flex; align-items: center; gap: 12px; margin-bottom: 16px; }
.search  { flex: 1; max-width: 340px; padding: 8px 12px; border: 1.5px solid var(--border); border-radius: var(--radius); font-size: 13px; }
.search:focus { outline: none; border-color: var(--primary); }
.count   { font-size: 12px; color: var(--muted); margin-left: auto; }
.alert-error { background: #fef2f2; border: 1px solid #fecaca; color: #b91c1c; padding: 10px 14px; border-radius: var(--radius); margin-bottom: 16px; font-size: 13px; }
.table-wrap { background: var(--surface); border-radius: 12px; box-shadow: var(--shadow); overflow: hidden; }
table { width: 100%; border-collapse: collapse; }
thead { background: #f8fafc; }
th { padding: 10px 14px; text-align: left; font-size: 11px; font-weight: 600; color: var(--muted); text-transform: uppercase; letter-spacing: .05em; border-bottom: 1px solid var(--border); }
td { padding: 12px 14px; font-size: 13px; border-bottom: 1px solid var(--border); vertical-align: middle; }
tr:last-child td { border-bottom: none; }
tr:hover td { background: #fafafa; }
.mono    { font-family: monospace; font-size: 13px; }
.empty   { text-align: center; color: var(--muted); padding: 40px !important; }
.actions { display: flex; gap: 6px; justify-content: flex-end; }
.form-error { color: #b91c1c; font-size: 12px; background: #fef2f2; padding: 8px 10px; border-radius: var(--radius); }
</style>
