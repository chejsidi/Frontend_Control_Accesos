<script setup>
import { ref, computed, onMounted } from 'vue'
import { apiFetch } from '@/api/client'
import AppModal from '@/components/AppModal.vue'

const TIPOS = ['empleado', 'visitante', 'contratista', 'admin']
const TIPO_BADGE = { empleado: 'badge-blue', visitante: 'badge-gray', contratista: 'badge-orange', admin: 'badge-purple' }

const usuarios = ref([])
const loading  = ref(false)
const error    = ref('')
const search   = ref('')
const showModal  = ref(false)
const saving     = ref(false)
const formError  = ref('')

const emptyForm = () => ({ id: null, dni: '', nombre: '', apellidos: '', email: '', telefono: '', tipo: 'empleado' })
const form = ref(emptyForm())
const isEdit = computed(() => !!form.value.id)

const filtered = computed(() => {
  const q = search.value.toLowerCase()
  return usuarios.value.filter((u) =>
    [u.dni, u.nombre, u.apellidos, u.email, u.tipo].some((f) => f?.toLowerCase().includes(q))
  )
})

async function load() {
  loading.value = true
  error.value = ''
  try {
    usuarios.value = await apiFetch('/api/usuarios/')
  } catch {
    error.value = 'Error al cargar los usuarios'
  } finally {
    loading.value = false
  }
}

function openCreate() {
  form.value = emptyForm()
  formError.value = ''
  showModal.value = true
}

function openEdit(u) {
  form.value = { ...u }
  formError.value = ''
  showModal.value = true
}

function closeModal() {
  showModal.value = false
}

async function save() {
  saving.value = true
  formError.value = ''
  try {
    if (isEdit.value) {
      await apiFetch(`/api/usuarios/${form.value.id}/`, {
        method: 'PUT',
        body: JSON.stringify(form.value),
      })
    } else {
      await apiFetch('/api/usuarios/', {
        method: 'POST',
        body: JSON.stringify(form.value),
      })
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
  if (!confirm('¿Eliminar este usuario?')) return
  try {
    await apiFetch(`/api/usuarios/${id}/`, { method: 'DELETE' })
    await load()
  } catch {
    alert('Error al eliminar el usuario')
  }
}

onMounted(load)
</script>

<template>
  <div>
    <div class="page-header">
      <div>
        <h1 class="page-title">Usuarios</h1>
        <p class="page-sub">Gestión de usuarios del sistema</p>
      </div>
      <button class="btn btn-primary" @click="openCreate">+ Nuevo usuario</button>
    </div>

    <div class="toolbar">
      <input v-model="search" class="search" type="text" placeholder="Buscar por nombre, DNI, email…" />
      <span class="count">{{ filtered.length }} resultados</span>
    </div>

    <div v-if="error" class="alert-error">{{ error }}</div>

    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>DNI</th>
            <th>Nombre</th>
            <th>Email</th>
            <th>Teléfono</th>
            <th>Tipo</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="loading"><td colspan="6" class="empty">Cargando…</td></tr>
          <tr v-else-if="!filtered.length"><td colspan="6" class="empty">Sin resultados</td></tr>
          <tr v-for="u in filtered" :key="u.id">
            <td class="mono">{{ u.dni }}</td>
            <td><strong>{{ u.apellidos }}, {{ u.nombre }}</strong></td>
            <td>{{ u.email }}</td>
            <td>{{ u.telefono || '–' }}</td>
            <td><span class="badge" :class="TIPO_BADGE[u.tipo]">{{ u.tipo }}</span></td>
            <td class="actions">
              <button class="btn btn-ghost" @click="openEdit(u)">Editar</button>
              <button class="btn btn-danger" @click="remove(u.id)">Eliminar</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Modal crear / editar -->
    <AppModal :open="showModal" :title="isEdit ? 'Editar usuario' : 'Nuevo usuario'" @close="closeModal">
      <form class="form-grid" @submit.prevent="save">
        <div class="field">
          <label>DNI</label>
          <input v-model="form.dni" type="text" placeholder="12345678A" required />
        </div>
        <div class="field">
          <label>Tipo</label>
          <select v-model="form.tipo">
            <option v-for="t in TIPOS" :key="t" :value="t">{{ t }}</option>
          </select>
        </div>
        <div class="field">
          <label>Nombre</label>
          <input v-model="form.nombre" type="text" required />
        </div>
        <div class="field">
          <label>Apellidos</label>
          <input v-model="form.apellidos" type="text" required />
        </div>
        <div class="field">
          <label>Email</label>
          <input v-model="form.email" type="email" required />
        </div>
        <div class="field">
          <label>Teléfono</label>
          <input v-model="form.telefono" type="text" placeholder="Opcional" />
        </div>
        <p v-if="formError" class="form-error full">{{ formError }}</p>
      </form>

      <template #footer>
        <button class="btn btn-ghost" @click="closeModal">Cancelar</button>
        <button class="btn btn-primary" :disabled="saving" @click="save">
          {{ saving ? 'Guardando…' : isEdit ? 'Guardar cambios' : 'Crear usuario' }}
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
