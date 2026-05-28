<script setup>
import { ref, computed, onMounted } from 'vue'
import { apiFetch } from '@/api/client'
import AppModal from '@/components/AppModal.vue'

const RESULTADO_BADGE = { permitido: 'badge-green', denegado: 'badge-red' }

const registros = ref([])
const usuarios  = ref([])
const zonas     = ref([])
const loading   = ref(false)
const error     = ref('')
const search    = ref('')
const showModal = ref(false)
const saving    = ref(false)
const formError = ref('')

// Solo se crean registros (fecha/hora/resultado los genera el backend automáticamente)
const emptyForm = () => ({ id: null, codigo: '', usuario: '', zona: '', observaciones: '' })
const form   = ref(emptyForm())
const isEdit = computed(() => !!form.value.id)

const usuarioMap = computed(() => Object.fromEntries(usuarios.value.map((u) => [u.id, `${u.apellidos}, ${u.nombre}`])))
const zonaMap    = computed(() => Object.fromEntries(zonas.value.map((z) => [z.id, z.nombre])))

const filtered = computed(() => {
  const q = search.value.toLowerCase()
  return registros.value.filter((r) =>
    [r.codigo, usuarioMap.value[r.usuario], zonaMap.value[r.zona], r.resultado].some((f) => f?.toLowerCase().includes(q))
  )
})

async function load() {
  loading.value = true
  error.value   = ''
  try {
    const [r, u, z] = await Promise.all([
      apiFetch('/api/registros/'),
      apiFetch('/api/usuarios/'),
      apiFetch('/api/zonas/'),
    ])
    registros.value = r
    usuarios.value  = u
    zonas.value     = z
  } catch {
    error.value = 'Error al cargar los registros'
  } finally {
    loading.value = false
  }
}

function openCreate() { form.value = emptyForm(); formError.value = ''; showModal.value = true }

function openEdit(r) {
  // En edición solo permite cambiar observaciones
  form.value = { id: r.id, codigo: r.codigo, usuario: r.usuario, zona: r.zona, observaciones: r.observaciones }
  formError.value = ''
  showModal.value = true
}

function closeModal() { showModal.value = false }

async function save() {
  saving.value = true
  formError.value = ''
  try {
    if (isEdit.value) {
      await apiFetch(`/api/registros/${form.value.id}/`, { method: 'PATCH', body: JSON.stringify({ observaciones: form.value.observaciones }) })
    } else {
      await apiFetch('/api/registros/', { method: 'POST', body: JSON.stringify(form.value) })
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
  if (!confirm('¿Eliminar este registro?')) return
  try {
    await apiFetch(`/api/registros/${id}/`, { method: 'DELETE' })
    await load()
  } catch {
    alert('Error al eliminar el registro')
  }
}

onMounted(load)
</script>

<template>
  <div>
    <div class="page-header">
      <div>
        <h1 class="page-title">Registros de acceso</h1>
        <p class="page-sub">Historial de entradas y denegaciones</p>
      </div>
      <button class="btn btn-primary" @click="openCreate">+ Nuevo registro</button>
    </div>

    <div class="toolbar">
      <input v-model="search" class="search" type="text" placeholder="Buscar por código, usuario, resultado…" />
      <span class="count">{{ filtered.length }} resultados</span>
    </div>

    <div v-if="error" class="alert-error">{{ error }}</div>

    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Código</th>
            <th>Fecha</th>
            <th>Hora</th>
            <th>Usuario</th>
            <th>Zona</th>
            <th>Resultado</th>
            <th>Observaciones</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="loading"><td colspan="8" class="empty">Cargando…</td></tr>
          <tr v-else-if="!filtered.length"><td colspan="8" class="empty">Sin resultados</td></tr>
          <tr v-for="r in filtered" :key="r.id">
            <td class="mono">{{ r.codigo }}</td>
            <td>{{ r.fecha }}</td>
            <td>{{ r.hora }}</td>
            <td>{{ usuarioMap[r.usuario] ?? r.usuario }}</td>
            <td>{{ zonaMap[r.zona] ?? r.zona }}</td>
            <td>
              <span class="badge" :class="RESULTADO_BADGE[r.resultado]">{{ r.resultado }}</span>
            </td>
            <td class="obs">{{ r.observaciones || '–' }}</td>
            <td class="actions">
              <button class="btn btn-ghost" @click="openEdit(r)">Editar</button>
              <button class="btn btn-danger" @click="remove(r.id)">Eliminar</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <AppModal :open="showModal" :title="isEdit ? 'Editar observaciones' : 'Nuevo registro'" @close="closeModal">
      <form class="form-grid" @submit.prevent="save">
        <template v-if="!isEdit">
          <div class="field full">
            <label>Código</label>
            <input v-model="form.codigo" type="text" placeholder="REG-001" required />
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
        </template>

        <div class="field full">
          <label>Observaciones</label>
          <textarea v-model="form.observaciones" placeholder="Opcional" />
        </div>

        <p v-if="!isEdit" class="hint full">
          El resultado (permitido/denegado) lo calcula el servidor según los permisos activos del usuario.
        </p>
        <p v-if="formError" class="form-error full">{{ formError }}</p>
      </form>

      <template #footer>
        <button class="btn btn-ghost" @click="closeModal">Cancelar</button>
        <button class="btn btn-primary" :disabled="saving" @click="save">
          {{ saving ? 'Guardando…' : isEdit ? 'Guardar' : 'Crear registro' }}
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
.obs     { max-width: 180px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--muted); }
.empty   { text-align: center; color: var(--muted); padding: 40px !important; }
.actions { display: flex; gap: 6px; justify-content: flex-end; }
.hint       { font-size: 12px; color: var(--muted); background: #f8fafc; padding: 8px 10px; border-radius: var(--radius); }
.form-error { color: #b91c1c; font-size: 12px; background: #fef2f2; padding: 8px 10px; border-radius: var(--radius); }
</style>
