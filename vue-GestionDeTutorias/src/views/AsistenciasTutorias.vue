<script setup>
import { computed, onActivated, ref, watch } from 'vue'
import BarraLateral from '../components/BarraLateral.vue'
import PieBiblioteca from '../components/PieBiblioteca.vue'
import {
  guardarTutoria,
  listarAnios,
  listarEstudiantes,
  listarTutorias,
} from '../lib/supabase'

const props = defineProps({
  sesion: { type: Object, default: null },
})

const usuarioId = computed(() => props.sesion?.user?.id || '')
const tutorias = ref([])
const anios = ref([])
const estudiantesPadron = ref([])
const error = ref('')
const cargando = ref(false)
const estudianteFiltro = ref('')
const cursoFiltro = ref('')
const estadoFiltro = ref('')
const docenteFiltro = ref('')
const editandoId = ref('')
const estadoEditado = ref('pendiente')
const motivoEditado = ref('')

async function cargarDatos() {
  if (!usuarioId.value) return
  cargando.value = true
  try {
    const [registros, listaAnios, estudiantes] = await Promise.all([
      listarTutorias(usuarioId.value, 'Equipo de gestión'),
      listarAnios(),
      listarEstudiantes(null, true),
    ])
    tutorias.value = registros
    anios.value = listaAnios
    estudiantesPadron.value = estudiantes
    error.value = ''
  } catch (causa) {
    error.value = `No se pudieron cargar las asistencias compartidas: ${causa instanceof Error ? causa.message : 'Error desconocido.'}`
  } finally {
    cargando.value = false
  }
}

watch(usuarioId, cargarDatos, { immediate: true })
onActivated(cargarDatos)

const cursos = computed(() =>
  anios.value.length
    ? anios.value.map((anio) => anio.name)
    : [...new Set(tutorias.value.map((tutoria) => tutoria.curso).filter(Boolean))].sort(),
)
const estudiantesVisibles = computed(() =>
  estudiantesPadron.value.filter((estudiante) => {
    if (!cursoFiltro.value) return true
    return anios.value.find((anio) => anio.name === cursoFiltro.value)?.id === estudiante.school_year_id
  }),
)
const sugerenciasEstudiante = computed(() =>
  estudiantesVisibles.value.map((estudiante) => estudiante.full_name),
)
const docentes = computed(() =>
  [...new Set(tutorias.value.map((tutoria) => tutoria.profesor).filter(Boolean))].sort(),
)
const asistencias = computed(() =>
  tutorias.value
    .filter((tutoria) =>
      (!estudianteFiltro.value ||
        tutoria.estudiante.toLocaleLowerCase().includes(estudianteFiltro.value.toLocaleLowerCase())) &&
      (!cursoFiltro.value || tutoria.curso === cursoFiltro.value) &&
      (!estadoFiltro.value || tutoria.asistencia_estado === estadoFiltro.value) &&
      (!docenteFiltro.value || tutoria.profesor === docenteFiltro.value),
    )
    .sort(
    (a, b) =>
      new Date(`${b.fecha_tutoria}T${b.hora_tutoria}`).getTime() -
      new Date(`${a.fecha_tutoria}T${a.hora_tutoria}`).getTime(),
    ),
)

const conteo = computed(() =>
  asistencias.value.reduce(
    (resumen, tutoria) => {
      const estado = tutoria.asistencia_estado || 'pendiente'
      resumen[estado] = (resumen[estado] || 0) + 1
      return resumen
    },
    { pendiente: 0, presente: 0, ausente: 0, justificada: 0 },
  ),
)

function fechaLegible(tutoria) {
  const fecha = new Date(`${tutoria.fecha_tutoria}T${tutoria.hora_tutoria}`)
  return `${fecha.toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' })} · ${tutoria.hora_tutoria.slice(0, 5)}`
}

function puedeRegistrarAsistencia(tutoria) {
  return new Date(`${tutoria.fecha_tutoria}T${tutoria.hora_tutoria}`).getTime() <= Date.now()
}

function nombreEstado(estado) {
  return {
    pendiente: 'Pendiente',
    presente: 'Presente',
    ausente: 'Ausente',
    justificada: 'Justificada',
  }[estado] || 'Pendiente'
}

function editarAsistencia(tutoria) {
  editandoId.value = tutoria.id
  estadoEditado.value = tutoria.asistencia_estado || 'pendiente'
  motivoEditado.value = tutoria.motivo_inasistencia || ''
  error.value = ''
}

async function guardarAsistencia(tutoria) {
  if (!puedeRegistrarAsistencia(tutoria)) {
    error.value = 'La asistencia se registra después de la fecha y hora de la tutoría.'
    return
  }
  if (['ausente', 'justificada'].includes(estadoEditado.value) && !motivoEditado.value.trim()) {
    error.value = 'Indicá el motivo de la inasistencia o su justificación.'
    return
  }
  try {
    const actualizada = await guardarTutoria({
      ...tutoria,
      asistencia_estado: estadoEditado.value,
      motivo_inasistencia: ['ausente', 'justificada'].includes(estadoEditado.value)
        ? motivoEditado.value.trim()
        : '',
    })
    tutorias.value = tutorias.value.map((item) =>
      item.id === actualizada.id ? actualizada : item,
    )
    editandoId.value = ''
    error.value = ''
  } catch (causa) {
    error.value = `No se pudo guardar la asistencia: ${causa instanceof Error ? causa.message : 'Error desconocido.'}`
  }
}
</script>

<template>
  <BarraLateral rol="Equipo de gestión" />
  <main class="pagina-asistencias">
    <header class="encabezado-asistencias">
      <div>
        <p class="sobretitulo">BIBLIOTECA · SEGUIMIENTO</p>
        <h1>Registro de asistencias</h1>
        <p>Consultá y registrá la asistencia de las tutorías convocadas por todos los docentes.</p>
      </div>
      <div class="acciones-encabezado">
        <button class="accion-asistencias boton-actualizar" type="button" @click="cargarDatos">
          Actualizar registros
        </button>
        <a class="accion-asistencias" href="#historial">Ver historial</a>
      </div>
    </header>

    <section class="resumen-asistencias" aria-label="Resumen de asistencias">
      <article><strong>{{ conteo.pendiente }}</strong><span>Pendientes</span></article>
      <article><strong>{{ conteo.presente }}</strong><span>Presentes</span></article>
      <article><strong>{{ conteo.ausente }}</strong><span>Ausentes</span></article>
      <article><strong>{{ conteo.justificada }}</strong><span>Justificadas</span></article>
    </section>

    <section class="panel-asistencias">
      <div class="filtros-asistencias">
        <label>Curso<select v-model="cursoFiltro"><option value="">Todos los cursos</option><option v-for="curso in cursos" :key="curso" :value="curso">{{ curso }}</option></select></label>
        <div class="busqueda-estudiante-asistencia">
          <label>
            Estudiante
            <input
              v-model="estudianteFiltro"
              type="search"
              aria-label="Buscar estudiante"
              placeholder="Escribí y seleccioná un estudiante"
              list="padron-estudiantes-asistencias"
            />
            <datalist id="padron-estudiantes-asistencias">
              <option
                v-for="(nombre, indice) in sugerenciasEstudiante"
                :key="`${nombre}-${indice}`"
                :value="nombre"
              />
            </datalist>
          </label>
          <details class="padron-estudiantes-asistencia">
            <summary>Ver padrón completo ({{ estudiantesVisibles.length }})</summary>
            <div class="lista-padron-asistencias">
              <button
                v-for="estudiante in estudiantesVisibles"
                :key="estudiante.id"
                type="button"
                @click="
                  cursoFiltro = anios.find((anio) => anio.id === estudiante.school_year_id)?.name || '';
                  estudianteFiltro = estudiante.full_name
                "
              >
                {{ estudiante.full_name }} ·
                {{ anios.find((anio) => anio.id === estudiante.school_year_id)?.name }}
              </button>
            </div>
          </details>
        </div>
        <label>Estado<select v-model="estadoFiltro"><option value="">Todos los estados</option><option value="pendiente">Pendiente</option><option value="presente">Presente</option><option value="ausente">Ausente</option><option value="justificada">Justificada</option></select></label>
        <label>Docente<select v-model="docenteFiltro"><option value="">Todos los docentes</option><option v-for="docente in docentes" :key="docente" :value="docente">{{ docente }}</option></select></label>
      </div>
      <p v-if="error" class="mensaje-asistencias error-asistencias" role="alert">
        {{ error }}
      </p>
      <p v-else-if="cargando" class="vacio-asistencias">Cargando registros…</p>
      <p v-else-if="asistencias.length === 0" class="vacio-asistencias">
        No hay convocatorias que coincidan con los filtros seleccionados.
      </p>
      <div v-else class="lista-asistencias">
        <article
          v-for="tutoria in asistencias"
          :key="tutoria.id"
          class="tarjeta-asistencia"
        >
          <div class="detalle-asistencia">
            <h2>{{ tutoria.estudiante }}</h2>
            <p>{{ tutoria.curso }} · {{ tutoria.asignatura }}</p>
            <p>Convocó: {{ tutoria.profesor }}</p>
            <p class="fecha-asistencia">{{ fechaLegible(tutoria) }}</p>
          </div>
          <div class="resultado-asistencia">
            <span
              class="chip-asistencia"
              :class="`estado-${tutoria.asistencia_estado || 'pendiente'}`"
            >
              {{ nombreEstado(tutoria.asistencia_estado) }}
            </span>
            <small v-if="tutoria.motivo_inasistencia">
              {{ tutoria.asistencia_estado === 'justificada' ? 'Justificación' : 'Motivo' }}:
              {{ tutoria.motivo_inasistencia }}
            </small>
            <button
              type="button"
              class="boton-editar-asistencia"
              :disabled="!puedeRegistrarAsistencia(tutoria)"
              @click="editarAsistencia(tutoria)"
            >
              {{
                !puedeRegistrarAsistencia(tutoria)
                  ? 'Disponible tras la tutoría'
                  : tutoria.asistencia_estado === 'pendiente'
                    ? 'Registrar asistencia'
                    : 'Editar registro'
              }}
            </button>
          </div>
          <form v-if="editandoId === tutoria.id" class="formulario-editar-asistencia" @submit.prevent="guardarAsistencia(tutoria)">
            <label :for="`estado-asistencia-${tutoria.id}`">Resultado</label>
            <select :id="`estado-asistencia-${tutoria.id}`" v-model="estadoEditado">
              <option value="presente">Presente</option>
              <option value="ausente">Ausente</option>
              <option value="justificada">Justificada</option>
              <option value="pendiente">Pendiente</option>
            </select>
            <label :for="`motivo-asistencia-${tutoria.id}`">Motivo / justificación</label>
            <textarea :id="`motivo-asistencia-${tutoria.id}`" v-model="motivoEditado" rows="2" :required="['ausente', 'justificada'].includes(estadoEditado)"></textarea>
            <button type="submit" class="boton-editar-asistencia">Guardar</button>
            <button type="button" class="boton-cancelar-asistencia" @click="editandoId = ''">Cancelar</button>
          </form>
        </article>
      </div>
    </section>
  </main>
  <PieBiblioteca />
</template>

<style scoped>
.pagina-asistencias {
  width: min(100% - 120px, 1120px);
  min-height: calc(100vh - 72px);
  margin-left: 120px;
  padding: 38px 28px 24px;
}

.encabezado-asistencias,
.panel-asistencias,
.resumen-asistencias article {
  border: 1px solid #e3ebe5;
  border-radius: 22px;
  background: #fff;
  box-shadow: var(--sombra);
}

.encabezado-asistencias {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  margin-bottom: 18px;
  padding: 30px 34px;
  background: linear-gradient(135deg, #fff, #eff7f0);
}

.sobretitulo {
  margin: 0 0 8px;
  color: #56836a;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.15em;
}

h1 {
  margin: 0;
  color: #203d2f;
  font-size: clamp(26px, 4vw, 36px);
  letter-spacing: -0.05em;
}

.encabezado-asistencias p:not(.sobretitulo) {
  margin: 9px 0 0;
  color: #728078;
  font-size: 13px;
}

.accion-asistencias {
  flex: 0 0 auto;
  padding: 11px 15px;
  border-radius: 11px;
  background: #34795a;
  color: #fff;
  font-size: 12px;
  font-weight: 700;
  text-decoration: none;
}

.acciones-encabezado {
  display: flex;
  flex-wrap: wrap;
  gap: 9px;
}

.boton-actualizar {
  border: 0;
  cursor: pointer;
  font: inherit;
}

.resumen-asistencias {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 18px;
}

.resumen-asistencias article {
  display: grid;
  gap: 5px;
  padding: 17px;
}

.resumen-asistencias strong {
  color: #34795a;
  font-size: 25px;
  letter-spacing: -0.04em;
}

.resumen-asistencias span,
.resultado-asistencia small {
  color: #728078;
  font-size: 11px;
}

.panel-asistencias {
  padding: 24px;
}

.filtros-asistencias {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 18px;
}

.filtros-asistencias label,
.formulario-editar-asistencia {
  display: grid;
  gap: 7px;
  color: #46564d;
  font-size: 12px;
  font-weight: 700;
}

.busqueda-estudiante-asistencia {
  display: grid;
  align-content: start;
  gap: 7px;
}

.padron-estudiantes-asistencia {
  color: #56836a;
  font-size: 11px;
}

.padron-estudiantes-asistencia summary {
  cursor: pointer;
}

.lista-padron-asistencias {
  display: grid;
  max-height: 190px;
  overflow: auto;
  margin-top: 7px;
  padding: 5px;
  border: 1px solid #e3ebe5;
  border-radius: 9px;
  background: #fff;
}

.lista-padron-asistencias button {
  padding: 7px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: #405248;
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.lista-padron-asistencias button:hover {
  background: #eff7f0;
}

.filtros-asistencias select,
.filtros-asistencias input,
.formulario-editar-asistencia select,
.formulario-editar-asistencia textarea {
  min-width: 0;
  min-height: 40px;
  padding: 9px 10px;
  border: 1px solid #dce6df;
  border-radius: 9px;
  background: #fbfdfb;
  color: #263b30;
  font: inherit;
}

.lista-asistencias {
  display: grid;
  gap: 11px;
}

.tarjeta-asistencia {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  padding: 17px;
  border: 1px solid #e5ece6;
  border-radius: 15px;
  background: #fcfdfc;
}

.detalle-asistencia h2 {
  margin: 0 0 4px;
  color: #263b30;
  font-size: 14px;
}

.detalle-asistencia p {
  margin: 0;
  color: #728078;
  font-size: 11px;
  line-height: 1.6;
}

.fecha-asistencia {
  margin-top: 5px !important;
  color: #34795a !important;
  font-weight: 700;
}

.resultado-asistencia {
  display: grid;
  justify-items: end;
  gap: 7px;
}

.formulario-editar-asistencia {
  grid-column: 1 / -1;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  padding: 15px;
  border: 1px solid #e5ece6;
  border-radius: 12px;
}

.formulario-editar-asistencia textarea,
.formulario-editar-asistencia label:nth-of-type(2) {
  grid-column: 1 / -1;
}

.boton-editar-asistencia,
.boton-cancelar-asistencia {
  min-height: 36px;
  padding: 8px 11px;
  border: 0;
  border-radius: 9px;
  background: #34795a;
  color: #fff;
  font: inherit;
  font-size: 11px;
  cursor: pointer;
}

.boton-editar-asistencia:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.boton-cancelar-asistencia {
  background: #eef3ef;
  color: #42584a;
}

.chip-asistencia {
  padding: 6px 10px;
  border-radius: 999px;
  background: #f5f2e9;
  color: #806b41;
  font-size: 10px;
  font-weight: 700;
}

.estado-presente {
  background: #e8f2eb;
  color: #34704d;
}

.estado-ausente {
  background: #f9e9e7;
  color: #99453e;
}

.estado-justificada {
  background: #eceaf5;
  color: #5b557e;
}

.vacio-asistencias,
.mensaje-asistencias {
  padding: 22px;
  border: 1px dashed #dce6df;
  border-radius: 14px;
  color: #728078;
  font-size: 13px;
  text-align: center;
}

.error-asistencias {
  border-color: #f0d7d4;
  background: #fff6f5;
  color: #9a403b;
}

@media (max-width: 700px) {
  .pagina-asistencias {
    width: calc(100% - 78px);
    margin-left: 78px;
    padding: 23px 12px 18px;
  }

  .encabezado-asistencias {
    align-items: flex-start;
    flex-direction: column;
    padding: 24px 20px;
  }

  .resumen-asistencias {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .filtros-asistencias {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 520px) {
  .panel-asistencias {
    padding: 16px 12px;
  }

  .tarjeta-asistencia {
    align-items: flex-start;
    flex-direction: column;
    gap: 10px;
  }

  .resultado-asistencia {
    justify-items: start;
  }
}
</style>
