<script setup>
import { computed, onActivated, ref, watch } from 'vue'
import BarraLateral from '../components/BarraLateral.vue'
import PieBiblioteca from '../components/PieBiblioteca.vue'
import { listarAnios, listarEstudiantes, listarTutorias } from '../lib/supabase'

const props = defineProps({
  sesion: { type: Object, default: null },
})

const usuarioId = computed(() => props.sesion?.user?.id || '')
const rol = computed(() => props.sesion?.user?.user_metadata?.rol || 'Docente')
const esGestion = computed(() => rol.value === 'Equipo de gestión')
const tutorias = ref([])
const anios = ref([])
const estudiantesPadron = ref([])
const error = ref('')
const cargando = ref(false)
const cursoFiltro = ref('')
const materiaFiltro = ref('')
const estudianteFiltro = ref('')
const estadoFiltro = ref('')
const docenteFiltro = ref('')
const orden = ref('recientes')

async function cargarDatos() {
  if (!usuarioId.value) return
  cargando.value = true
  try {
    const [registros, listaAnios, estudiantes] = await Promise.all([
      listarTutorias(usuarioId.value, rol.value),
      listarAnios(),
      esGestion.value ? listarEstudiantes(null, true) : Promise.resolve([]),
    ])
    tutorias.value = registros
    anios.value = listaAnios
    estudiantesPadron.value = estudiantes
    error.value = ''
  } catch (causa) {
    error.value = `No se pudo cargar el historial compartido: ${causa instanceof Error ? causa.message : 'Error desconocido.'}`
  } finally {
    cargando.value = false
  }
}

watch(usuarioId, cargarDatos, { immediate: true })
onActivated(cargarDatos)

const cursos = computed(() =>
  esGestion.value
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
const materias = computed(() =>
  [
    ...new Set(
      tutorias.value
        .filter((tutoria) => !cursoFiltro.value || tutoria.curso === cursoFiltro.value)
        .map((tutoria) => tutoria.asignatura)
        .filter(Boolean),
    ),
  ].sort(),
)
const historial = computed(() => {
  const coincidencias = tutorias.value.filter(
    (tutoria) =>
      (!cursoFiltro.value || tutoria.curso === cursoFiltro.value) &&
      (!materiaFiltro.value || tutoria.asignatura === materiaFiltro.value) &&
      (!estudianteFiltro.value ||
        tutoria.estudiante.toLocaleLowerCase().includes(estudianteFiltro.value.toLocaleLowerCase())) &&
      (!estadoFiltro.value || tutoria.asistencia_estado === estadoFiltro.value) &&
      (!docenteFiltro.value || tutoria.profesor === docenteFiltro.value),
  )

  if (orden.value === 'sin_orden') return coincidencias
  const direccion = orden.value === 'antiguas' ? 1 : -1
  return [...coincidencias].sort(
    (a, b) => direccion * (fechaHora(a).getTime() - fechaHora(b).getTime()),
  )
})

const resumenHistorial = computed(() => {
  const resumen = {
    total: historial.value.length,
    presentes: 0,
    ausentes: 0,
    justificadas: 0,
    pendientes: 0,
  }

  historial.value.forEach((tutoria) => {
    const estado = tutoria.asistencia_estado || 'pendiente'
    if (estado === 'presente') resumen.presentes += 1
    else if (estado === 'ausente') resumen.ausentes += 1
    else if (estado === 'justificada') resumen.justificadas += 1
    else resumen.pendientes += 1
  })

  return resumen
})
const hayFiltrosActivos = computed(
  () =>
    cursoFiltro.value ||
    materiaFiltro.value ||
    estudianteFiltro.value ||
    estadoFiltro.value ||
    docenteFiltro.value,
)

watch(cursoFiltro, () => {
  materiaFiltro.value = ''
})

function limpiarFiltros() {
  cursoFiltro.value = ''
  materiaFiltro.value = ''
  estudianteFiltro.value = ''
  estadoFiltro.value = ''
  docenteFiltro.value = ''
}

function fechaHora(tutoria) {
  return new Date(`${tutoria.fecha_tutoria}T${tutoria.hora_tutoria}`)
}

function fechaLegible(tutoria) {
  const fecha = fechaHora(tutoria)
  return `${fecha.toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' })} · ${tutoria.hora_tutoria.slice(0, 5)}`
}

function nombreEstado(estado) {
  return {
    pendiente: 'Pendiente',
    presente: 'Presente',
    ausente: 'Ausente',
    justificada: 'Justificada',
  }[estado] || 'Pendiente'
}
</script>

<template>
  <BarraLateral :rol="rol" />
  <main class="pagina-registros">
    <header class="encabezado-registros">
      <div>
        <p class="sobretitulo">BIBLIOTECA · REGISTROS</p>
        <h1>Historial de tutorías</h1>
        <p>
          {{ esGestion
            ? 'Trayectoria institucional: tutorías convocadas por todos los docentes y su asistencia.'
            : 'Consultá tus tutorías y filtrá por estudiante, curso, materia y asistencia.' }}
        </p>
      </div>
      <a v-if="!esGestion" class="accion-registros" href="#CrearTutoria">Crear tutoría</a>
      <button v-else class="accion-registros" type="button" @click="cargarDatos">
        Actualizar historial
      </button>
    </header>

    <section class="panel-registros">
      <div class="controles-registros">
        <label>
          Curso
          <select v-model="cursoFiltro" aria-label="Filtrar por curso">
            <option value="">Todos los cursos</option>
            <option v-for="curso in cursos" :key="curso" :value="curso">
              {{ curso }}
            </option>
          </select>
        </label>
        <div class="busqueda-estudiante">
          <label>
            Estudiante
            <input
              v-model="estudianteFiltro"
              type="search"
              aria-label="Buscar estudiante"
              placeholder="Escribí y seleccioná un estudiante"
              :list="esGestion ? 'padron-estudiantes-historial' : undefined"
            />
            <datalist v-if="esGestion" id="padron-estudiantes-historial">
              <option
                v-for="(nombre, indice) in sugerenciasEstudiante"
                :key="`${nombre}-${indice}`"
                :value="nombre"
              />
            </datalist>
          </label>
          <details v-if="esGestion" class="padron-estudiantes">
            <summary>Ver padrón completo ({{ estudiantesVisibles.length }})</summary>
            <div class="lista-padron">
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
        <label>
          Asistencia
          <select v-model="estadoFiltro" aria-label="Filtrar por asistencia">
            <option value="">Todos los estados</option>
            <option value="pendiente">Pendiente</option>
            <option value="presente">Presente</option>
            <option value="ausente">Ausente</option>
            <option value="justificada">Justificada</option>
          </select>
        </label>
        <label v-if="esGestion">
          Docente que convocó
          <select v-model="docenteFiltro" aria-label="Filtrar por docente">
            <option value="">Todos los docentes</option>
            <option v-for="docente in docentes" :key="docente" :value="docente">
              {{ docente }}
            </option>
          </select>
        </label>
        <label>
          Materia
          <select
            v-model="materiaFiltro"
            aria-label="Filtrar por materia"
            :disabled="materias.length === 0"
          >
            <option value="">Todas las materias</option>
            <option v-for="materia in materias" :key="materia" :value="materia">
              {{ materia }}
            </option>
          </select>
        </label>
        <label>
          Orden
          <select v-model="orden" aria-label="Ordenar historial">
            <option value="recientes">Más recientes primero</option>
            <option value="antiguas">Más antiguas primero</option>
            <option value="sin_orden">Sin orden específico</option>
          </select>
        </label>
      </div>

      <section class="resumen-historial" aria-label="Resumen de tutorías filtradas">
        <article class="dato-resumen dato-total">
          <span>Tutorías</span>
          <strong>{{ resumenHistorial.total }}</strong>
        </article>
        <article class="dato-resumen dato-presente">
          <span>Presentes</span>
          <strong>{{ resumenHistorial.presentes }}</strong>
        </article>
        <article class="dato-resumen dato-ausente">
          <span>Ausentes</span>
          <strong>{{ resumenHistorial.ausentes }}</strong>
        </article>
        <article class="dato-resumen dato-justificada">
          <span>Justificadas</span>
          <strong>{{ resumenHistorial.justificadas }}</strong>
        </article>
        <article class="dato-resumen dato-pendiente">
          <span>Pendientes</span>
          <strong>{{ resumenHistorial.pendientes }}</strong>
        </article>
      </section>

      <div class="barra-resultados">
        <p>
          Mostrando {{ historial.length }}
          {{ historial.length === 1 ? 'resultado' : 'resultados' }}
          <span v-if="tutorias.length">de {{ tutorias.length }} tutorías</span>
        </p>
        <button
          type="button"
          class="limpiar-filtros"
          :disabled="!hayFiltrosActivos"
          @click="limpiarFiltros"
        >
          Limpiar filtros
        </button>
      </div>

      <p v-if="error" class="mensaje-registros error-registros" role="alert">
        {{ error }}
      </p>
      <p v-else-if="cargando" class="vacio-registros">Cargando historial…</p>
      <p v-else-if="historial.length === 0" class="vacio-registros">
        No hay tutorías que coincidan con esos filtros.
      </p>
      <div v-else class="lista-registros">
        <article
          v-for="tutoria in historial"
          :key="tutoria.id"
          class="tarjeta-registro"
        >
          <div class="fecha-registro">
            <span class="marca-calendario" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="21" height="21" fill="none">
                <rect x="3.5" y="5" width="17" height="16" rx="3" stroke="currentColor" stroke-width="1.8" />
                <path d="M7.5 3v4M16.5 3v4M3.5 9.5h17" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
              </svg>
            </span>
            <span>{{ fechaLegible(tutoria) }}</span>
          </div>
          <div class="contenido-registro">
            <h2>{{ tutoria.estudiante }}</h2>
            <p>{{ tutoria.curso }} · {{ tutoria.asignatura }}</p>
            <p v-if="esGestion">Convocó: {{ tutoria.profesor }}</p>
            <p v-if="tutoria.contenidos">{{ tutoria.contenidos }}</p>
            <p v-if="tutoria.observacion_docente">
              Observación docente: {{ tutoria.observacion_docente }}
            </p>
          </div>
          <div class="estado-registro">
            <span class="chip-estado" :class="`estado-${tutoria.asistencia_estado || 'pendiente'}`">
              {{ nombreEstado(tutoria.asistencia_estado) }}
            </span>
            <small v-if="tutoria.motivo_inasistencia">
              Motivo: {{ tutoria.motivo_inasistencia }}
            </small>
          </div>
        </article>
      </div>
      <p class="conteo-registros">
        {{ historial.length }} {{ historial.length === 1 ? 'tutoría' : 'tutorías' }}
      </p>
    </section>
  </main>
  <PieBiblioteca />
</template>

<style scoped>
.pagina-registros {
  width: min(100% - 120px, 1120px);
  min-height: calc(100vh - 72px);
  margin-left: 120px;
  padding: 38px 28px 24px;
}

.encabezado-registros,
.panel-registros {
  border: 1px solid #e3ebe5;
  border-radius: 24px;
  background: #fff;
  box-shadow: var(--sombra);
}

.encabezado-registros {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  margin-bottom: 20px;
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

.encabezado-registros p:not(.sobretitulo) {
  margin: 9px 0 0;
  color: #728078;
  font-size: 13px;
}

.accion-registros {
  flex: 0 0 auto;
  padding: 11px 15px;
  border-radius: 11px;
  background: #34795a;
  color: #fff;
  font-size: 12px;
  font-weight: 700;
  text-decoration: none;
  border: 0;
  cursor: pointer;
}

.panel-registros {
  padding: 25px;
}

.controles-registros {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
  margin-bottom: 20px;
}

.controles-registros label {
  display: grid;
  gap: 7px;
  color: #46564d;
  font-size: 12px;
  font-weight: 700;
}

.busqueda-estudiante {
  display: grid;
  align-content: start;
  gap: 7px;
}

.padron-estudiantes {
  color: #56836a;
  font-size: 11px;
}

.padron-estudiantes summary {
  cursor: pointer;
}

.lista-padron {
  display: grid;
  max-height: 190px;
  overflow: auto;
  margin-top: 7px;
  padding: 5px;
  border: 1px solid #e3ebe5;
  border-radius: 9px;
  background: #fff;
}

.lista-padron button {
  padding: 7px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: #405248;
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.lista-padron button:hover {
  background: #eff7f0;
}

.controles-registros select {
  min-width: 0;
  min-height: 41px;
  padding: 9px 11px;
  border: 1px solid #dce6df;
  border-radius: 10px;
  background: #fbfdfb;
  color: #263b30;
  font: inherit;
  font-size: 12px;
}

.controles-registros input {
  min-width: 0;
  min-height: 41px;
  padding: 9px 11px;
  border: 1px solid #dce6df;
  border-radius: 10px;
  background: #fbfdfb;
  color: #263b30;
  font: inherit;
  font-size: 12px;
}

.resumen-historial {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 10px;
  margin: 0 0 18px;
}

.dato-resumen {
  display: flex;
  min-height: 76px;
  flex-direction: column;
  justify-content: space-between;
  padding: 12px 14px;
  border: 1px solid #e5ece6;
  border-radius: 13px;
  background: #fbfdfb;
}

.dato-resumen span {
  color: #728078;
  font-size: 11px;
  font-weight: 650;
}

.dato-resumen strong {
  color: #263b30;
  font-size: 22px;
  line-height: 1;
}

.dato-presente strong {
  color: #34704d;
}

.dato-ausente strong {
  color: #99453e;
}

.dato-justificada strong {
  color: #5b557e;
}

.dato-pendiente strong {
  color: #806b41;
}

.barra-resultados {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin: 0 0 13px;
}

.barra-resultados p {
  margin: 0;
  color: #728078;
  font-size: 12px;
}

.limpiar-filtros {
  min-height: 35px;
  padding: 7px 11px;
  border: 1px solid #dfe8e1;
  border-radius: 9px;
  background: #fff;
  color: #34795a;
  font: inherit;
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
}

.limpiar-filtros:hover:not(:disabled) {
  border-color: #b9d7c3;
  background: #f2f8f3;
}

.limpiar-filtros:disabled {
  color: #a0aaa3;
  cursor: default;
}

.lista-registros {
  display: grid;
  gap: 12px;
}

.tarjeta-registro {
  display: grid;
  grid-template-columns: minmax(180px, 0.8fr) minmax(180px, 1fr) auto;
  align-items: center;
  gap: 20px;
  padding: 19px;
  border: 1px solid #e5ece6;
  border-radius: 17px;
  background: linear-gradient(110deg, #fff, #fbfdfb);
  transition: border-color 0.2s ease, box-shadow 0.2s ease, transform 0.2s ease;
}

.tarjeta-registro:hover {
  transform: translateY(-1px);
  border-color: #cbded0;
  box-shadow: 0 8px 20px rgba(27, 62, 43, 0.06);
}

.fecha-registro {
  display: flex;
  align-items: center;
  gap: 9px;
  color: #34795a;
  font-size: 12px;
  font-weight: 700;
}

.marca-calendario {
  display: grid;
  flex: 0 0 36px;
  width: 36px;
  height: 36px;
  place-items: center;
  border-radius: 11px;
  background: #e8f2eb;
}

.contenido-registro h2 {
  margin: 0 0 4px;
  color: #263b30;
  font-size: 14px;
}

.contenido-registro p,
.estado-registro small {
  margin: 0;
  color: #728078;
  font-size: 11px;
  line-height: 1.5;
}

.estado-registro {
  display: grid;
  justify-items: start;
  gap: 6px;
}

.chip-estado {
  padding: 6px 9px;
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

.vacio-registros,
.mensaje-registros {
  padding: 22px;
  border: 1px dashed #dce6df;
  border-radius: 14px;
  color: #728078;
  font-size: 13px;
  text-align: center;
}

.error-registros {
  border-color: #f0d7d4;
  background: #fff6f5;
  color: #9a403b;
}

.conteo-registros {
  margin: 15px 0 0;
  color: #728078;
  font-size: 11px;
}

@media (max-width: 850px) {
  .resumen-historial {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .tarjeta-registro {
    grid-template-columns: 1fr 1fr;
  }

  .estado-registro {
    grid-column: 2;
  }
}

@media (max-width: 700px) {
  .pagina-registros {
    width: calc(100% - 78px);
    margin-left: 78px;
    padding: 23px 12px 18px;
  }

  .encabezado-registros {
    align-items: flex-start;
    flex-direction: column;
    padding: 24px 20px;
  }

  .panel-registros {
    padding: 18px 14px;
  }

  .controles-registros {
    grid-template-columns: 1fr;
  }

  .resumen-historial {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 520px) {
  .tarjeta-registro {
    grid-template-columns: 1fr;
    gap: 10px;
  }

  .estado-registro {
    grid-column: auto;
  }

  .barra-resultados {
    align-items: flex-start;
  }
}
</style>
