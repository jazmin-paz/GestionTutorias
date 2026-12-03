<script setup>
import { computed, onActivated, onMounted, onUnmounted, ref, watch } from 'vue'
import {
  cargarCursos,
  escucharCursos,
  guardarCursos,
} from '../lib/datosLocales'
import { listarAnios, listarMaterias } from '../lib/supabase'

const props = defineProps({
  sesion: { type: Object, default: null },
})

const usuarioId = computed(() => props.sesion?.user?.id || '')
const cursos = ref([])
const cursosBorrador = ref([])
const aniosCatalogo = ref([])
const materiasCatalogo = ref({})
const cursoId = ref(null)
const materiaSeleccionadaId = ref(null)
const editando = ref(false)
const error = ref('')
const cargando = ref(false)

const cursoActual = computed(() =>
  cursos.value.find((curso) => curso.id === cursoId.value),
)
const materiaActual = computed(
  () =>
    cursoActual.value?.materias.find(
      (materia) => materia.id === materiaSeleccionadaId.value,
    ) || null,
)

function etiquetaAnio(id) {
  return `${id}° año`
}

function copiarCursos(lista) {
  return lista.map((curso) => ({
    ...curso,
    materias: curso.materias.map((materia) => ({ ...materia })),
  }))
}

async function cargarDatos() {
  if (!usuarioId.value) return
  cargando.value = true
  try {
    const [guardados, anios] = await Promise.all([
      Promise.resolve(cargarCursos(usuarioId.value)),
      listarAnios(),
    ])
    const materiasPorAnio = await Promise.all(
      anios.map((anio) => listarMaterias(anio.id)),
    )
    aniosCatalogo.value = anios
    materiasCatalogo.value = Object.fromEntries(
      anios.map((anio, indice) => [anio.id, materiasPorAnio[indice]]),
    )
    cursos.value = guardados
      .map((curso) => {
        const anio = anios.find((item) => item.id === Number(curso.id))
        if (!anio) return null
        const disponibles = materiasPorAnio[anios.indexOf(anio)]
        const materiasElegidas = curso.materias
          .map((materia) =>
            disponibles.find(
              (disponible) =>
                disponible.id === materia.id || disponible.name === materia.nombre,
            ),
          )
          .filter(Boolean)
          .map((materia) => ({
            id: materia.id,
            nombre: materia.name,
            color: materia.color,
          }))
        return { id: anio.id, nombre: anio.name, materias: materiasElegidas }
      })
      .filter(Boolean)
    if (!cursos.value.some((curso) => curso.id === cursoId.value)) {
      cursoId.value = cursos.value[0]?.id ?? null
    }
    cursosBorrador.value = copiarCursos(cursos.value)
    editando.value = cursos.value.length === 0
    error.value = ''
  } catch (causa) {
    error.value = `No se pudieron cargar los datos escolares compartidos: ${causa instanceof Error ? causa.message : 'Error desconocido.'}`
  } finally {
    cargando.value = false
  }
}

watch(usuarioId, cargarDatos, { immediate: true })
let primeraActivacion = true
onActivated(() => {
  if (primeraActivacion) {
    primeraActivacion = false
    return
  }
  cargarDatos()
})

let dejarDeEscuchar
let ignorarCambioPropio = false
onMounted(() => {
  dejarDeEscuchar = escucharCursos(usuarioId.value, () => {
    if (!ignorarCambioPropio) cargarDatos()
  })
})
onUnmounted(() => dejarDeEscuchar?.())

function modificarCursos() {
  cursosBorrador.value = copiarCursos(cursos.value)
  editando.value = true
  error.value = ''
}

function cancelarCambios() {
  cursosBorrador.value = copiarCursos(cursos.value)
  editando.value = false
  error.value = ''
}

function alternarAnio(id, seleccionado) {
  if (seleccionado) {
    if (!cursosBorrador.value.some((curso) => curso.id === id)) {
      const anio = aniosCatalogo.value.find((item) => item.id === id)
      cursosBorrador.value.push({
        id,
        nombre: anio?.name || `${id}° año`,
        materias: [],
      })
    }
  } else {
    cursosBorrador.value = cursosBorrador.value.filter(
      (curso) => curso.id !== id,
    )
  }
  cursosBorrador.value.sort((a, b) => a.id - b.id)
}

function opcionesMateria(curso) {
  return materiasCatalogo.value[curso.id] || []
}

function alternarMateria(curso, materia, seleccionado) {
  if (seleccionado) {
    if (curso.materias.some((elegida) => elegida.id === materia.id)) return
    curso.materias.push({
      id: materia.id,
      nombre: materia.name,
      color: materia.color,
    })
  } else {
    curso.materias = curso.materias.filter(
      (elegida) => elegida.id !== materia.id,
    )
  }
}

function confirmarCursos() {
  if (cursosBorrador.value.length === 0) {
    error.value = 'Seleccioná al menos un año para continuar.'
    return
  }

  const quitados = cursos.value.filter(
    (curso) => !cursosBorrador.value.some((borrador) => borrador.id === curso.id),
  )
  if (quitados.length > 0) {
    const nombresQuitados = quitados.map((curso) => etiquetaAnio(curso.id)).join(', ')
    const confirmar = window.confirm(
      `¿Querés quitar ${nombresQuitados} de tus cursos? La configuración actual se actualizará, pero las tutorías históricas no se borrarán.`,
    )
    if (!confirmar) return
  }

  try {
    const nuevosCursos = copiarCursos(cursosBorrador.value)
    ignorarCambioPropio = true
    try {
      guardarCursos(usuarioId.value, nuevosCursos)
    } finally {
      ignorarCambioPropio = false
    }
    cursos.value = nuevosCursos
    cursoId.value = nuevosCursos.some((curso) => curso.id === cursoId.value)
      ? cursoId.value
      : nuevosCursos[0].id
    materiaSeleccionadaId.value = null
    editando.value = false
    error.value = ''
  } catch (causa) {
    error.value = `No se pudieron guardar los cursos: ${causa instanceof Error ? causa.message : 'Error desconocido.'}`
  }
}
</script>

<template>
  <section class="configuracion-cursos">
    <p v-if="error" class="error-cursos" role="alert">{{ error }}</p>
    <p v-if="cargando" class="estado-catalogo-docente" role="status">
      Cargando cursos y materias de la escuela…
    </p>

    <div v-if="editando" class="configuracion">
      <div class="titulo-configuracion">
        <div>
          <h2>Elegí tus cursos y materias</h2>
          <p>
            Seleccioná los años que acompañás y las materias que dictás. La
            lista la mantiene el equipo de gestión.
          </p>
        </div>
      </div>

      <fieldset class="selector-anios">
        <legend>Años</legend>
        <label v-for="id in 6" :key="id" class="opcion-anio">
          <input
            type="checkbox"
            :aria-label="etiquetaAnio(id)"
            :checked="cursosBorrador.some((curso) => curso.id === id)"
            @change="alternarAnio(id, $event.target.checked)"
          />
          <span>{{ etiquetaAnio(id) }}</span>
        </label>
      </fieldset>

      <section
        v-for="curso in cursosBorrador"
        :key="curso.id"
        class="materias-anio"
        :aria-labelledby="`titulo-materias-${curso.id}`"
      >
        <h3 :id="`titulo-materias-${curso.id}`">
          Materias de {{ etiquetaAnio(curso.id) }}
        </h3>
        <div class="opciones-materias">
          <label
            v-for="materia in opcionesMateria(curso)"
            :key="materia.id"
            class="opcion-materia"
          >
            <input
              type="checkbox"
              :aria-label="materia.name"
              :checked="curso.materias.some((elegida) => elegida.id === materia.id)"
              @change="
                alternarMateria(curso, materia, $event.target.checked)
              "
            />
            <span>{{ materia.name }}</span>
          </label>
        </div>
        <p v-if="opcionesMateria(curso).length === 0" class="sin-materias">
          Todavía no hay materias activas para este año. Pedile al equipo de gestión que las cargue.
        </p>
      </section>

      <div class="acciones-configuracion">
        <button class="guardar" @click="confirmarCursos">
          Confirmar cursos y materias
        </button>
        <button
          v-if="cursos.length > 0"
          class="cancelar"
          @click="cancelarCambios"
        >
          Cancelar cambios
        </button>
      </div>
    </div>

    <template v-else>
      <div class="encabezado-cursos">
        <div class="lista-cursos">
          <button
            v-for="curso in cursos"
            :key="curso.id"
            class="curso"
            :class="{ activo: cursoId === curso.id }"
            :aria-pressed="cursoId === curso.id"
            @click="
              cursoId = curso.id;
              materiaSeleccionadaId = null
            "
          >
            {{ etiquetaAnio(curso.id) }}
          </button>
        </div>
        <button class="modificar" @click="modificarCursos">
          Modificar cursos y materias
        </button>
      </div>

      <template v-if="cursoActual">
        <slot
          :curso="cursoActual"
          :materia="materiaActual"
          :user-id="usuarioId"
        />
        <div class="materias">
          <div class="encabezado-materias">
            <h2>Materias de {{ etiquetaAnio(cursoActual.id) }}</h2>
          </div>
          <div class="lista-materias">
            <button
              type="button"
              class="filtro-materia"
              :class="{ seleccionado: materiaSeleccionadaId === null }"
              :aria-pressed="materiaSeleccionadaId === null"
              @click="materiaSeleccionadaId = null"
            >
              Todas
            </button>
            <div
              v-for="materia in cursoActual.materias"
              :key="materia.id"
              class="materia"
              :class="{
                'materia-seleccionada': materiaSeleccionadaId === materia.id,
              }"
              :style="{ backgroundColor: materia.color }"
            >
              <button
                type="button"
                class="seleccionar-materia"
                :aria-pressed="materiaSeleccionadaId === materia.id"
                @click="materiaSeleccionadaId = materia.id"
              >
                {{ materia.nombre }}
              </button>
            </div>
            <p v-if="cursoActual.materias.length === 0" class="sin-materias">
              No seleccionaste materias para este año. Podés agregarlas en
              “Modificar cursos y materias”.
            </p>
          </div>
        </div>
      </template>
    </template>
  </section>
</template>

<style scoped>
.configuracion-cursos {
  width: 100%;
}

.configuracion,
.materias {
  padding: 22px;
  border: 1px solid #e3ebe5;
  border-radius: 20px;
  background: #fff;
  box-shadow: 0 10px 28px rgba(27, 62, 43, 0.045);
}

.titulo-configuracion h2,
.encabezado-materias h2 {
  margin: 0;
  color: #203d2f;
  font-size: 19px;
  font-weight: 750;
}

.titulo-configuracion p {
  margin: 8px 0 20px;
  color: #728078;
  font-size: 13px;
  line-height: 1.5;
}

.selector-anios {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin: 0 0 20px;
  padding: 0;
  border: 0;
}

.selector-anios legend {
  width: 100%;
  margin-bottom: 10px;
  color: #46564d;
  font-size: 14px;
  font-weight: 700;
}

.opcion-anio,
.opcion-materia {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 42px;
  padding: 9px 13px;
  border: 1px solid #dfe8e1;
  border-radius: 11px;
  color: #405248;
  font-size: 14px;
  cursor: pointer;
}

.opcion-anio:has(input:checked),
.opcion-materia:has(input:checked) {
  border-color: #34795a;
  background: #edf5ef;
  color: #285d40;
}

.materias-anio {
  margin: 18px 0;
  padding: 18px;
  border: 1px solid #e7eee9;
  border-radius: 15px;
  background: #fbfdfb;
}

.materias-anio h3 {
  margin: 0 0 14px;
  color: #294d38;
  font-size: 16px;
}

.opciones-materias,
.lista-cursos,
.encabezado-cursos,
.acciones-configuracion,
.lista-materias {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.acciones-configuracion {
  margin-top: 18px;
}

.guardar,
.cancelar,
.curso,
.modificar,
.filtro-materia {
  min-height: 40px;
  padding: 9px 15px;
  border: 1px solid #dfe8e1;
  border-radius: 11px;
  background: #fff;
  color: #4b5c52;
  font-size: 13px;
  font-weight: 650;
  cursor: pointer;
}

.guardar {
  border-color: #34795a;
  background: #34795a;
  color: #fff;
}

.cancelar {
  background: #f5f7f5;
}

.encabezado-cursos {
  justify-content: space-between;
  padding: 8px 0 16px;
  border-bottom: 1px solid #e8eee9;
}

.curso.activo {
  border-color: #34795a;
  background: #34795a;
  color: #fff;
}

.modificar:hover,
.cancelar:hover,
.curso:hover {
  border-color: #b9d7c3;
  background: #f2f8f3;
  color: #285d40;
}

.materias {
  margin-top: 20px;
}

.encabezado-materias {
  margin-bottom: 15px;
}

.materia {
  display: inline-flex;
  align-items: center;
  padding: 12px 14px;
  border: 1px solid rgba(35, 53, 45, 0.06);
  border-radius: 13px;
  color: #31453a;
  box-shadow: 0 5px 14px rgba(35, 53, 45, 0.045);
}

.seleccionar-materia {
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  font-size: 14px;
  font-weight: 650;
  cursor: pointer;
}

.materia-seleccionada {
  outline: 2px solid #34795a;
  outline-offset: 2px;
}

.filtro-materia.seleccionado {
  border-color: #34795a;
  background: #e8f2eb;
  color: #285d40;
}

.sin-materias {
  color: #89958e;
  font-size: 12px;
}

.error-cursos {
  margin: 12px 0;
  color: #99453e;
  font-size: 13px;
}

.estado-catalogo-docente {
  margin: 8px 0;
  color: #728078;
  font-size: 12px;
}

@media (max-width: 520px) {
  .configuracion,
  .materias {
    padding: 16px 13px;
  }

  .encabezado-cursos {
    align-items: flex-start;
  }
}
</style>
