<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import BarraLateral from '../components/BarraLateral.vue'
import {
  cambiarEstadoCatalogo,
  eliminarElementoCatalogo,
  guardarEstudiante,
  guardarMateria,
  listarAnios,
  listarEstudiantes,
  listarMaterias,
} from '../lib/supabase'

const anios = ref([])
const anioId = ref('')
const seccion = ref('estudiantes')
const materias = ref([])
const estudiantes = ref([])
const busqueda = ref('')
const guardando = ref(false)
const cargando = ref(false)
const error = ref('')
const aviso = ref('')
const materiaEditada = ref('')
const estudianteEditado = ref('')
const materia = reactive({ name: '', color: '#b9d9c5' })
const estudiante = reactive({ full_name: '' })

const nombreAnio = computed(
  () => anios.value.find((anio) => String(anio.id) === String(anioId.value))?.name || '',
)
const registros = computed(() => {
  const lista = seccion.value === 'materias' ? materias.value : estudiantes.value
  const termino = busqueda.value.trim().toLocaleLowerCase()
  return lista.filter((registro) => {
    const nombre = seccion.value === 'materias' ? registro.name : registro.full_name
    return !termino || nombre.toLocaleLowerCase().includes(termino)
  })
})

async function cargarCatalogo() {
  cargando.value = true
  error.value = ''
  try {
    const [listaMaterias, listaEstudiantes] = await Promise.all([
      listarMaterias(anioId.value, true),
      listarEstudiantes(anioId.value, true),
    ])
    materias.value = listaMaterias
    estudiantes.value = listaEstudiantes
  } catch (causa) {
    error.value = `No se pudo cargar el catálogo escolar: ${mensajeError(causa)}`
  } finally {
    cargando.value = false
  }
}

onMounted(async () => {
  try {
    anios.value = await listarAnios()
    anioId.value = String(anios.value[0]?.id || '')
  } catch (causa) {
    error.value = `No se pudieron cargar los años escolares: ${mensajeError(causa)}`
  }
})

watch([anioId, seccion], () => {
  materiaEditada.value = ''
  estudianteEditado.value = ''
  busqueda.value = ''
  limpiarFormularios()
  if (anioId.value) cargarCatalogo()
})

function mensajeError(causa) {
  if (causa instanceof Error) return causa.message
  if (
    causa &&
    typeof causa === 'object' &&
    'message' in causa &&
    typeof causa.message === 'string'
  ) {
    return causa.message
  }
  return 'Error desconocido.'
}

function limpiarFormularios() {
  materia.name = ''
  materia.color = '#b9d9c5'
  estudiante.full_name = ''
}

function editarMateria(registro) {
  materiaEditada.value = registro.id
  materia.name = registro.name
  materia.color = registro.color
  error.value = ''
  aviso.value = ''
}

function editarEstudiante(registro) {
  estudianteEditado.value = registro.id
  estudiante.full_name = registro.full_name
  error.value = ''
  aviso.value = ''
}

async function guardarRegistro() {
  if (!anioId.value) {
    error.value = 'Seleccioná un año antes de cargar información.'
    return
  }

  const esMateria = seccion.value === 'materias'
  const id = esMateria ? materiaEditada.value : estudianteEditado.value
  const nombre = esMateria ? materia.name.trim() : estudiante.full_name.trim()
  if (!nombre) {
    error.value = 'Escribí un nombre para continuar.'
    return
  }
  if (id && !window.confirm(`¿Confirmás guardar los cambios de "${nombre}"?`)) return

  guardando.value = true
  error.value = ''
  aviso.value = ''
  try {
    if (esMateria) {
      await guardarMateria({
        ...(id ? { id } : {}),
        school_year_id: Number(anioId.value),
        name: nombre,
        color: materia.color,
      })
    } else {
      await guardarEstudiante({
        ...(id ? { id } : {}),
        school_year_id: Number(anioId.value),
        full_name: nombre,
      })
    }
    limpiarFormularios()
    materiaEditada.value = ''
    estudianteEditado.value = ''
    aviso.value = id ? 'Los cambios se guardaron.' : 'El registro se agregó al catálogo.'
    await cargarCatalogo()
  } catch (causa) {
    error.value = `No se pudo guardar el registro: ${mensajeError(causa)}`
  } finally {
    guardando.value = false
  }
}

async function alternarActivo(registro) {
  const nombre = seccion.value === 'materias' ? registro.name : registro.full_name
  const tipo = seccion.value === 'materias' ? 'materia' : 'estudiante'
  const accion = registro.is_active ? 'dar de baja' : 'volver a activar'
  if (!window.confirm(`¿Querés ${accion} a "${nombre}"? Las tutorías históricas se conservarán.`)) return

  error.value = ''
  aviso.value = ''
  try {
    await cambiarEstadoCatalogo(tipo, registro.id, !registro.is_active)
    aviso.value = registro.is_active ? 'El registro se dio de baja.' : 'El registro volvió a estar activo.'
    await cargarCatalogo()
  } catch (causa) {
    error.value = `No se pudo actualizar el registro: ${mensajeError(causa)}`
  }
}

async function eliminarRegistro(registro) {
  const nombre = seccion.value === 'materias' ? registro.name : registro.full_name
  const tipo = seccion.value === 'materias' ? 'materia' : 'estudiante'
  if (!window.confirm(`¿Eliminar definitivamente "${nombre}"? Si ya figura en tutorías, no se podrá borrar; en ese caso podés darlo de baja para conservar el historial.`)) return

  error.value = ''
  aviso.value = ''
  try {
    await eliminarElementoCatalogo(tipo, registro.id)
    aviso.value = 'El registro se eliminó. Las tutorías históricas se conservaron.'
    await cargarCatalogo()
  } catch (causa) {
    error.value =
      causa &&
      typeof causa === 'object' &&
      'code' in causa &&
      causa.code === '23503'
        ? 'No se puede eliminar porque figura en tutorías. Podés darlo de baja para que no aparezca entre las opciones docentes y conservar el historial.'
        : `No se pudo eliminar el registro: ${mensajeError(causa)}`
  }
}
</script>

<template>
  <BarraLateral rol="Equipo de gestión" />
  <main class="pagina-catalogo">
    <header class="encabezado-catalogo">
      <div>
        <p class="sobretitulo-catalogo">ORGANIZACIÓN ESCOLAR</p>
        <h1>Datos de la escuela</h1>
        <p>Administrá los cursos, materias y estudiantes que usarán los docentes.</p>
      </div>
      <a href="#panel">Volver al inicio</a>
    </header>

    <p class="nota-catalogo">
      Los cambios se comparten con las cuentas docentes. Los nombres de ejemplo son ficticios
      y podés agregar, editar o quitar los registros reales de tu escuela.
    </p>

    <section class="panel-catalogo">
      <div class="controles-catalogo">
        <label>
          Año
          <select v-model="anioId" aria-label="Seleccionar año">
            <option v-for="anio in anios" :key="anio.id" :value="String(anio.id)">
              {{ anio.name }}
            </option>
          </select>
        </label>
        <div class="pestanas-catalogo" role="tablist" aria-label="Tipo de dato">
          <button
            type="button"
            role="tab"
            :aria-selected="seccion === 'estudiantes'"
            :class="{ activa: seccion === 'estudiantes' }"
            @click="seccion = 'estudiantes'"
          >
            Estudiantes
          </button>
          <button
            type="button"
            role="tab"
            :aria-selected="seccion === 'materias'"
            :class="{ activa: seccion === 'materias' }"
            @click="seccion = 'materias'"
          >
            Materias
          </button>
        </div>
        <label class="busqueda-catalogo">
          Buscar
          <input
            v-model="busqueda"
            type="search"
            :placeholder="seccion === 'materias' ? 'Nombre de la materia' : 'Nombre del estudiante'"
          />
        </label>
      </div>

      <form class="formulario-catalogo" @submit.prevent="guardarRegistro">
        <template v-if="seccion === 'materias'">
          <label>
            {{ materiaEditada ? 'Editar materia' : 'Nueva materia' }}
            <input v-model="materia.name" maxlength="100" required placeholder="Nombre de la materia" />
          </label>
          <label class="color-materia">
            Color
            <input v-model="materia.color" type="color" aria-label="Color de la materia" />
          </label>
        </template>
        <label v-else>
          {{ estudianteEditado ? 'Editar estudiante' : 'Nuevo estudiante' }}
          <input
            v-model="estudiante.full_name"
            maxlength="120"
            required
            placeholder="Nombre y apellido"
          />
        </label>
        <div class="acciones-formulario-catalogo">
          <button type="submit" class="boton-guardar-catalogo" :disabled="guardando">
            {{ guardando ? 'Guardando…' : materiaEditada || estudianteEditado ? 'Guardar cambios' : 'Agregar' }}
          </button>
          <button
            v-if="materiaEditada || estudianteEditado"
            type="button"
            class="boton-secundario-catalogo"
            @click="materiaEditada = ''; estudianteEditado = ''; limpiarFormularios()"
          >
            Cancelar
          </button>
        </div>
      </form>

      <p v-if="error" class="mensaje-catalogo error-catalogo" role="alert">{{ error }}</p>
      <p v-else-if="aviso" class="mensaje-catalogo" role="status">{{ aviso }}</p>
      <p v-if="cargando" class="estado-catalogo">Cargando datos…</p>
      <p v-else-if="!registros.length" class="estado-catalogo">
        No hay {{ seccion === 'materias' ? 'materias' : 'estudiantes' }} para {{ nombreAnio }}.
        Podés agregar el primer registro con el formulario.
      </p>

      <div v-else class="tabla-catalogo">
        <article v-for="registro in registros" :key="registro.id" class="fila-catalogo">
          <div class="nombre-registro">
            <span
              v-if="seccion === 'materias'"
              class="muestra-color"
              :style="{ backgroundColor: registro.color }"
              aria-hidden="true"
            ></span>
            <strong>{{ seccion === 'materias' ? registro.name : registro.full_name }}</strong>
            <span v-if="!registro.is_active" class="estado-inactivo">Inactivo</span>
          </div>
          <div class="acciones-registro">
            <button type="button" @click="seccion === 'materias' ? editarMateria(registro) : editarEstudiante(registro)">
              Editar
            </button>
            <button type="button" @click="alternarActivo(registro)">
              {{ registro.is_active ? 'Dar de baja' : 'Reactivar' }}
            </button>
            <button type="button" class="eliminar-registro" @click="eliminarRegistro(registro)">
              Eliminar
            </button>
          </div>
        </article>
      </div>
      <p class="conteo-catalogo">{{ registros.length }} registros · {{ nombreAnio }}</p>
    </section>
  </main>
</template>

<style scoped>
.pagina-catalogo {
  width: min(100% - 120px, 1120px);
  min-height: calc(100vh - 72px);
  margin-left: 120px;
  padding: 38px 28px 54px;
}

.encabezado-catalogo,
.panel-catalogo {
  border: 1px solid #e3ebe5;
  border-radius: 22px;
  background: #fff;
  box-shadow: var(--sombra);
}

.encabezado-catalogo {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  padding: 30px 34px;
  background: linear-gradient(135deg, #fff, #eff7f0);
}

.encabezado-catalogo h1 {
  margin: 0;
  color: #203d2f;
  font-size: clamp(27px, 4vw, 38px);
  letter-spacing: -0.05em;
}

.encabezado-catalogo p:last-child {
  margin: 9px 0 0;
  color: #728078;
  font-size: 13px;
}

.sobretitulo-catalogo {
  margin: 0 0 8px;
  color: #56836a;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.15em;
}

.encabezado-catalogo a,
.boton-guardar-catalogo {
  padding: 11px 15px;
  border: 0;
  border-radius: 10px;
  background: #34795a;
  color: #fff;
  font: inherit;
  font-size: 12px;
  font-weight: 700;
  text-decoration: none;
  cursor: pointer;
}

.nota-catalogo {
  margin: 14px 0;
  padding: 13px 16px;
  border: 1px solid #e8d9ae;
  border-radius: 13px;
  background: #fffaf0;
  color: #75633a;
  font-size: 12px;
  line-height: 1.55;
}

.panel-catalogo {
  padding: 24px;
}

.controles-catalogo {
  display: grid;
  grid-template-columns: minmax(150px, 0.7fr) minmax(220px, 1fr) minmax(200px, 1fr);
  align-items: end;
  gap: 14px;
  margin-bottom: 20px;
}

.controles-catalogo label,
.formulario-catalogo label {
  display: grid;
  gap: 7px;
  color: #46564d;
  font-size: 12px;
  font-weight: 700;
}

.controles-catalogo select,
.controles-catalogo input,
.formulario-catalogo input:not([type='color']) {
  min-width: 0;
  min-height: 42px;
  padding: 9px 11px;
  border: 1px solid #dce6df;
  border-radius: 10px;
  background: #fbfdfb;
  color: #263b30;
  font: inherit;
}

.pestanas-catalogo {
  display: flex;
  gap: 5px;
  padding: 4px;
  border-radius: 11px;
  background: #f2f6f3;
}

.pestanas-catalogo button,
.acciones-registro button,
.boton-secundario-catalogo {
  min-height: 38px;
  padding: 8px 12px;
  border: 1px solid transparent;
  border-radius: 9px;
  background: transparent;
  color: #526259;
  font: inherit;
  font-size: 12px;
  font-weight: 650;
  cursor: pointer;
}

.pestanas-catalogo button {
  flex: 1;
}

.pestanas-catalogo button.activa {
  background: #fff;
  color: #285d40;
  box-shadow: 0 2px 6px rgba(27, 62, 43, 0.08);
}

.formulario-catalogo {
  display: flex;
  align-items: end;
  flex-wrap: wrap;
  gap: 12px;
  padding: 16px;
  border: 1px solid #e7eee9;
  border-radius: 14px;
  background: #fbfdfb;
}

.formulario-catalogo > label:first-child {
  flex: 1 1 260px;
}

.color-materia input {
  width: 52px;
  height: 42px;
  padding: 3px;
  border: 1px solid #dce6df;
  border-radius: 9px;
  background: white;
  cursor: pointer;
}

.acciones-formulario-catalogo,
.acciones-registro {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
}

.boton-guardar-catalogo:disabled {
  opacity: 0.6;
  cursor: wait;
}

.boton-secundario-catalogo {
  background: #eef3ef;
}

.mensaje-catalogo,
.estado-catalogo {
  margin: 15px 0;
  padding: 13px;
  border-radius: 11px;
  background: #eff7f0;
  color: #34704d;
  font-size: 13px;
}

.error-catalogo {
  background: #fff6f5;
  color: #9a403b;
}

.estado-catalogo {
  background: transparent;
  color: #728078;
  text-align: center;
}

.tabla-catalogo {
  display: grid;
  gap: 8px;
  margin-top: 16px;
}

.fila-catalogo {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 12px 14px;
  border: 1px solid #e7eee9;
  border-radius: 12px;
}

.nombre-registro {
  display: flex;
  align-items: center;
  gap: 10px;
  color: #263b30;
  font-size: 13px;
}

.muestra-color {
  width: 14px;
  height: 14px;
  border: 1px solid rgba(35, 53, 45, 0.12);
  border-radius: 50%;
}

.estado-inactivo {
  padding: 4px 7px;
  border-radius: 99px;
  background: #f5f2e9;
  color: #806b41;
  font-size: 10px;
}

.acciones-registro button {
  min-height: 32px;
  padding: 6px 9px;
  border-color: #e2eae4;
  background: #fff;
}

.acciones-registro button:hover {
  border-color: #b9d7c3;
  background: #f2f8f3;
}

.acciones-registro .eliminar-registro {
  color: #99453e;
}

.conteo-catalogo {
  margin: 14px 0 0;
  color: #728078;
  font-size: 11px;
  text-align: right;
}

@media (max-width: 800px) {
  .controles-catalogo {
    grid-template-columns: 1fr 1fr;
  }

  .busqueda-catalogo {
    grid-column: 1 / -1;
  }
}

@media (max-width: 700px) {
  .pagina-catalogo {
    width: calc(100% - 78px);
    margin-left: 78px;
    padding: 23px 12px 18px;
  }
}

@media (max-width: 520px) {
  .encabezado-catalogo,
  .fila-catalogo {
    align-items: flex-start;
    flex-direction: column;
  }

  .panel-catalogo {
    padding: 16px 12px;
  }

  .controles-catalogo {
    grid-template-columns: 1fr;
  }

  .busqueda-catalogo {
    grid-column: auto;
  }

  .acciones-registro {
    width: 100%;
  }
}
</style>
