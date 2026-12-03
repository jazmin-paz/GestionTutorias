<script setup>
import { computed, onActivated, ref, watch } from 'vue'
import BarraLateral from '../components/BarraLateral.vue'
import { listarTutorias } from '../lib/supabase'

const props = defineProps({
  sesion: { type: Object, default: null },
  demo: { type: Boolean, default: false },
})
const tutorias = ref([])
const error = ref('')
const anioFiltro = ref('')
const usuarioId = computed(() => props.sesion?.user?.id || '')
const nombresAnios = [
  'Primer año',
  'Segundo año',
  'Tercer año',
  'Cuarto año',
  'Quinto año',
  'Sexto año',
]
const tutoriasDemo = [
  {
    id: 'demo-1',
    estudiante: 'Mateo González',
    curso: 'Primer año',
    asignatura: 'Matemática',
    fecha_tutoria: '2026-11-28',
    hora_tutoria: '09:00:00',
    profesor: 'Prof. Laura Gómez',
    asistencia_estado: 'presente',
  },
  {
    id: 'demo-2',
    estudiante: 'Camila Martínez',
    curso: 'Segundo año',
    asignatura: 'Lengua y Literatura',
    fecha_tutoria: '2026-11-27',
    hora_tutoria: '10:30:00',
    profesor: 'Prof. Martín López',
    asistencia_estado: 'ausente',
  },
  {
    id: 'demo-3',
    estudiante: 'Mateo González',
    curso: 'Primer año',
    asignatura: 'Pensamiento computacional',
    fecha_tutoria: '2026-11-26',
    hora_tutoria: '11:00:00',
    profesor: 'Prof. Laura Gómez',
    asistencia_estado: 'presente',
  },
  {
    id: 'demo-4',
    estudiante: 'Valentina Rodríguez',
    curso: 'Primer año',
    asignatura: 'Inglés',
    fecha_tutoria: '2026-11-25',
    hora_tutoria: '12:00:00',
    profesor: 'Prof. Ana Ruiz',
    asistencia_estado: 'pendiente',
  },
]

async function cargarDatos() {
  if (props.demo) {
    tutorias.value = tutoriasDemo
    error.value = ''
    return
  }
  if (!usuarioId.value) return
  try {
    tutorias.value = await listarTutorias(usuarioId.value, 'Equipo de gestión')
    error.value = ''
  } catch (causa) {
    error.value = `No se pudieron cargar las estadísticas: ${causa instanceof Error ? causa.message : 'Error desconocido.'}`
  }
}

watch(usuarioId, cargarDatos, { immediate: true })
onActivated(cargarDatos)

const tutoriasFiltradas = computed(() => {
  if (!anioFiltro.value) return tutorias.value
  const cursoPorId = nombresAnios[Number(anioFiltro.value) - 1]
  return tutorias.value.filter((tutoria) =>
    tutoria.school_year_id
      ? String(tutoria.school_year_id) === anioFiltro.value
      : tutoria.curso === cursoPorId,
  )
})

const resumen = computed(() => ({
  tutorias: tutoriasFiltradas.value.length,
  estudiantes: new Set(tutoriasFiltradas.value.map((tutoria) => tutoria.estudiante)).size,
  pendientes: tutoriasFiltradas.value.filter((tutoria) => tutoria.asistencia_estado === 'pendiente').length,
  ausentes: tutoriasFiltradas.value.filter((tutoria) => tutoria.asistencia_estado === 'ausente').length,
  presentes: tutoriasFiltradas.value.filter((tutoria) => tutoria.asistencia_estado === 'presente').length,
  tasaAsistencia: (() => {
    const finalizadas = tutoriasFiltradas.value.filter((tutoria) =>
      ['presente', 'ausente', 'justificada'].includes(tutoria.asistencia_estado),
    )
    if (finalizadas.length === 0) return 0
    const presentes = finalizadas.filter(
      (tutoria) => tutoria.asistencia_estado === 'presente',
    ).length
    return Math.round((presentes / finalizadas.length) * 100)
  })(),
}))

const recientes = computed(() => tutoriasFiltradas.value.slice(0, 6))

function fechaLegible(tutoria) {
  return new Date(`${tutoria.fecha_tutoria}T${tutoria.hora_tutoria}`).toLocaleDateString(
    'es-AR',
    { day: 'numeric', month: 'short', year: 'numeric' },
  )
}
</script>

<template>
  <BarraLateral v-if="!demo" rol="Equipo de gestión" />
  <main class="panel-gestion" :class="{ 'panel-gestion-demo': demo }">
    <div v-if="demo" class="aviso-demo" role="status">
      <strong>Vista de demostración</strong>
      <span>Todos los nombres y registros que aparecen acá son ficticios.</span>
    </div>
    <header class="encabezado-gestion">
      <div>
        <p class="sobretitulo-gestion">SEGUIMIENTO INSTITUCIONAL</p>
        <h1>Equipo de gestión</h1>
        <p>Trayectoria de estudiantes, convocatorias docentes y resultados de asistencia.</p>
      </div>
      <a v-if="!demo" class="enlace-catalogo" href="#catalogo">Administrar datos escolares</a>
      <a v-if="demo" class="volver-demo" href="#inicio">
        Volver al inicio de sesión
      </a>
    </header>

    <p v-if="error" class="error-gestion" role="alert">{{ error }}</p>

    <nav class="filtro-anios-gestion" aria-label="Filtrar panel por año">
      <button
        type="button"
        :aria-pressed="anioFiltro === ''"
        :class="{ activo: anioFiltro === '' }"
        @click="anioFiltro = ''"
      >
        General
      </button>
      <button
        v-for="(anio, indice) in nombresAnios"
        :key="anio"
        type="button"
        :aria-pressed="anioFiltro === String(indice + 1)"
        :class="{ activo: anioFiltro === String(indice + 1) }"
        @click="anioFiltro = String(indice + 1)"
      >
        {{ indice + 1 }}° año
      </button>
    </nav>

    <section class="indicadores-gestion" aria-label="Estadísticas de tutorías">
      <article><strong>{{ resumen.estudiantes }}</strong><span>Estudiantes citados</span></article>
      <article><strong>{{ resumen.tutorias }}</strong><span>Tutorías registradas</span></article>
      <article><strong>{{ resumen.pendientes }}</strong><span>Asistencias pendientes</span></article>
      <article><strong>{{ resumen.ausentes }}</strong><span>Inasistencias</span></article>
      <article><strong>{{ resumen.presentes }}</strong><span>Asistencias confirmadas</span></article>
      <article><strong>{{ resumen.tasaAsistencia }}%</strong><span>Asistencia sobre tutorías finalizadas</span></article>
    </section>

    <section class="panel-ultimas">
      <div class="encabezado-ultimas">
        <div>
          <p class="sobretitulo-gestion">ACTIVIDAD RECIENTE</p>
          <h2>Últimas convocatorias</h2>
        </div>
        <a v-if="!demo" href="#historial">Ver historial completo</a>
      </div>
      <p v-if="!recientes.length" class="vacio-gestion">
        Las tutorías de los docentes aparecerán acá cuando se registren.
      </p>
      <div v-else class="lista-ultimas">
        <article v-for="tutoria in recientes" :key="tutoria.id">
          <div>
            <strong>{{ tutoria.estudiante }}</strong>
            <span>{{ tutoria.curso }} · {{ tutoria.asignatura }} · {{ fechaLegible(tutoria) }}</span>
          </div>
          <div class="detalle-ultima">
            <span>Convocó {{ tutoria.profesor }}</span>
            <span class="estado-ultima">{{ tutoria.asistencia_estado }}</span>
          </div>
        </article>
      </div>
      <a v-if="!demo" class="enlace-asistencias" href="#asistencias">
        Abrir registro de asistencias
      </a>
      <p v-else class="nota-demo">
        En la aplicación completa, Gestión también cuenta con historial y
        registro de asistencias.
      </p>
    </section>
  </main>
</template>

<style scoped>
.panel-gestion {
  width: min(100% - 120px, 1180px);
  min-height: 100vh;
  margin-left: 120px;
  padding: 38px 28px 54px;
}

.panel-gestion-demo {
  margin-right: auto;
  margin-left: auto;
}

.aviso-demo {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
  padding: 13px 17px;
  border: 1px solid #e8d9ae;
  border-radius: 13px;
  background: #fffaf0;
  color: #75633a;
  font-size: 12px;
}

.aviso-demo strong {
  font-size: 13px;
}

.encabezado-gestion,
.panel-ultimas,
.indicadores-gestion article {
  border: 1px solid #e3ebe5;
  border-radius: 22px;
  background: #fff;
  box-shadow: var(--sombra);
}

.encabezado-gestion {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  padding: 32px;
  background: linear-gradient(135deg, #fff, #eff7f0);
}

.enlace-catalogo {
  flex: 0 0 auto;
  padding: 10px 13px;
  border: 1px solid #dfe8e1;
  border-radius: 10px;
  background: #fff;
  color: #34795a;
  font-size: 12px;
  font-weight: 700;
  text-decoration: none;
}

.filtro-anios-gestion {
  display: flex;
  gap: 7px;
  overflow-x: auto;
  margin: 16px 0;
  padding: 4px 1px 8px;
}

.filtro-anios-gestion button {
  flex: 0 0 auto;
  min-height: 38px;
  padding: 8px 13px;
  border: 1px solid #dfe8e1;
  border-radius: 10px;
  background: #fff;
  color: #4b5c52;
  font: inherit;
  font-size: 12px;
  font-weight: 650;
  cursor: pointer;
}

.filtro-anios-gestion button.activo {
  border-color: #34795a;
  background: #34795a;
  color: #fff;
}

.sobretitulo-gestion {
  margin: 0 0 8px;
  color: #56836a;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.15em;
}

h1,
h2 {
  margin: 0;
  color: #203d2f;
  letter-spacing: -0.045em;
}

h1 {
  font-size: clamp(28px, 4vw, 40px);
}

.encabezado-gestion > p:last-child {
  margin: 10px 0 0;
  color: #728078;
  font-size: 13px;
}

.indicadores-gestion {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 12px;
  margin: 18px 0;
}

.indicadores-gestion article {
  display: grid;
  gap: 8px;
  padding: 19px;
}

.indicadores-gestion strong {
  color: #34795a;
  font-size: 28px;
}

.indicadores-gestion span,
.lista-ultimas article span,
.detalle-ultima {
  color: #728078;
  font-size: 12px;
}

.panel-ultimas {
  padding: 24px;
}

.encabezado-ultimas {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 15px;
  margin-bottom: 18px;
}

.encabezado-ultimas h2 {
  font-size: 21px;
}

.encabezado-ultimas > a,
.enlace-asistencias {
  color: #34795a;
  font-size: 12px;
  font-weight: 700;
}

.volver-demo {
  flex: 0 0 auto;
  padding: 10px 13px;
  border: 1px solid #dfe8e1;
  border-radius: 10px;
  background: #fff;
  color: #34795a;
  font-size: 12px;
  font-weight: 700;
  text-decoration: none;
}

.volver-demo:hover {
  border-color: #b9d7c3;
  background: #f2f8f3;
}

.lista-ultimas {
  display: grid;
  gap: 10px;
}

.lista-ultimas article {
  display: flex;
  justify-content: space-between;
  gap: 18px;
  padding: 15px;
  border: 1px solid #e5ece6;
  border-radius: 13px;
}

.lista-ultimas article > div:first-child,
.detalle-ultima {
  display: grid;
  gap: 6px;
}

.lista-ultimas strong {
  color: #263b30;
  font-size: 13px;
}

.estado-ultima {
  text-transform: capitalize;
}

.enlace-asistencias {
  display: inline-flex;
  margin-top: 20px;
  text-decoration: none;
}

.vacio-gestion,
.error-gestion {
  padding: 18px;
  border-radius: 12px;
  background: #f7faf7;
  color: #728078;
  font-size: 13px;
}

.error-gestion {
  background: #fff6f5;
  color: #963f38;
}

.nota-demo {
  margin: 20px 0 0;
  color: #728078;
  font-size: 12px;
  line-height: 1.5;
}

@media (max-width: 700px) {
  .panel-gestion {
    width: calc(100% - 78px);
    margin-left: 78px;
    padding: 22px 12px;
  }

  .encabezado-gestion,
  .panel-ultimas {
    padding: 22px 17px;
  }

  .encabezado-gestion,
  .aviso-demo {
    align-items: flex-start;
    flex-direction: column;
  }

  .encabezado-ultimas,
  .lista-ultimas article {
    align-items: flex-start;
    flex-direction: column;
  }

  .enlace-catalogo {
    align-self: flex-start;
  }
}
</style>
