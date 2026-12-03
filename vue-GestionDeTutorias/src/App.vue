<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import FormularioRegistro from './components/formularioRegistro.vue'
import InicioSesion from './views/InicioSesion.vue'
import RecuperarClave from './views/RecuperarClave.vue'
import PanelPrincipal from './views/PanelPrincipal.vue'
import PanelGestion from './views/PanelGestion.vue'
import Biblioteca from './views/Biblioteca.vue'
import HistorialTutorias from './views/HistorialTutorias.vue'
import Observaciones from './views/Observaciones.vue'
import AsistenciasTutorias from './views/AsistenciasTutorias.vue'
import CrearTutoria from './views/CrearTutoria.vue'
import CatalogoEscolar from './views/CatalogoEscolar.vue'
import PerfilUsuario from './views/PerfilUsuario.vue'
import { clienteSupabase, obtenerPerfil, supabase, supabaseConfigurado } from './lib/supabase'

const pantallas = {
  inicio: InicioSesion,
  registro: FormularioRegistro,
  recuperar: RecuperarClave,
  panel: PanelPrincipal,
  'demo-gestion': PanelGestion,
  biblioteca: Biblioteca,
  historial: HistorialTutorias,
  observaciones: Observaciones,
  asistencias: AsistenciasTutorias,
  catalogo: CatalogoEscolar,
  CrearTutoria,
  perfil: PerfilUsuario,
}
const pagina = ref('inicio')
const sesion = ref(null)
const cargandoSesion = ref(true)
const mensaje = ref('')
const mensajeRegistro = ref('')
const avisoInicio = ref('')
const errorSesion = ref('')
const actual = computed(() =>
  pagina.value === 'panel' && sesion.value?.user?.user_metadata?.rol === 'Equipo de gestión'
    ? PanelGestion
    : pantallas[pagina.value],
)
const paginasPrivadas = [
  'panel',
  'biblioteca',
  'historial',
  'observaciones',
  'asistencias',
  'CrearTutoria',
  'catalogo',
  'perfil',
]
const eventos = computed(
  () =>
    ({
      inicio: { ingresar },
      registro: { 'registrar-cuenta': registrar },
      recuperar: { 'restablecer-clave': restablecerClave },
      perfil: { 'perfil-actualizado': actualizarPerfil },
    })[pagina.value] || {},
)

function actualizarPagina() {
  const destino = window.location.hash.slice(1)
  pagina.value = Object.hasOwn(pantallas, destino) ? destino : 'inicio'
  if (cargandoSesion.value) return

  if (paginasPrivadas.includes(pagina.value) && !sesion.value) {
    window.location.hash = 'inicio'
    avisoInicio.value = 'Iniciá sesión para continuar.'
    return
  }
  if (
    sesion.value?.user?.user_metadata?.rol === 'Equipo de gestión' &&
    ['CrearTutoria', 'observaciones'].includes(pagina.value)
  ) {
    window.location.hash = pagina.value === 'observaciones' ? 'historial' : 'asistencias'
    return
  }
  if (
    sesion.value?.user?.user_metadata?.rol !== 'Equipo de gestión' &&
    ['asistencias', 'catalogo'].includes(pagina.value)
  ) {
    window.location.hash = 'panel'
    return
  }

  mensaje.value = pagina.value === 'inicio' ? avisoInicio.value : ''
  if (pagina.value === 'inicio') avisoInicio.value = ''
  mensajeRegistro.value = ''
}

async function aplicarSesion(nuevaSesion) {
  if (!nuevaSesion) {
    sesion.value = null
    cargandoSesion.value = false
    actualizarPagina()
    return
  }

  try {
    const perfil = await obtenerPerfil(nuevaSesion.user.id)
    sesion.value = {
      ...nuevaSesion,
      profile: perfil,
      user: {
        ...nuevaSesion.user,
        user_metadata: {
          ...nuevaSesion.user.user_metadata,
          nombre: perfil.full_name,
          rol: perfil.role,
        },
      },
    }
    errorSesion.value = ''
  } catch (causa) {
    sesion.value = null
    errorSesion.value = `No se pudo cargar el perfil de la cuenta: ${causa instanceof Error ? causa.message : 'Error desconocido.'}`
    await supabase?.auth.signOut()
  } finally {
    cargandoSesion.value = false
    actualizarPagina()
  }
}

async function registrar(nuevo, completar) {
  try {
    const { data, error } = await clienteSupabase().auth.signUp({
      email: nuevo.email.trim().toLowerCase(),
      password: nuevo.contrasena,
      options: {
        data: { nombre: nuevo.nombre.trim(), rol: nuevo.rol },
        emailRedirectTo: window.location.origin,
      },
    })
    if (error) throw error

    completar(true)
    if (data.session) {
      await aplicarSesion(data.session)
      window.location.hash = 'panel'
      return
    }

    avisoInicio.value = 'Cuenta creada. Revisá tu correo para confirmar el alta y luego iniciá sesión.'
    window.location.hash = 'inicio'
  } catch (causa) {
    mensajeRegistro.value = mensajeAuth(causa)
    completar(false)
  }
}

async function ingresar({ email, contrasena }) {
  try {
    const { data, error } = await clienteSupabase().auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password: contrasena,
    })
    if (error) throw error
    await aplicarSesion(data.session)
    window.location.hash = 'panel'
  } catch (causa) {
    mensaje.value = mensajeAuth(causa)
  }
}

async function restablecerClave(email) {
  try {
    const { error } = await clienteSupabase().auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}${window.location.pathname}#inicio`,
    })
    if (error) throw error
    mensaje.value = 'Si el correo está registrado, recibirás un enlace para restablecer la contraseña.'
  } catch (causa) {
    mensaje.value = mensajeAuth(causa)
  }
}

function mensajeAuth(causa) {
  const detalle = causa instanceof Error ? causa.message : 'Error desconocido.'
  return supabaseConfigurado
    ? `No se pudo completar la operación: ${detalle}`
    : detalle
}

async function actualizarPerfil(datos) {
  if (!sesion.value?.user?.id) return
  try {
    const { data, error } = await clienteSupabase()
      .from('profiles')
      .update({ full_name: datos.nombre.trim() })
      .eq('id', sesion.value.user.id)
      .select('id, full_name, role')
      .single()
    if (error) throw error
    sesion.value = {
      ...sesion.value,
      profile: data,
      user: {
        ...sesion.value.user,
        user_metadata: {
          ...sesion.value.user.user_metadata,
          nombre: data.full_name,
        },
      },
    }
  } catch (causa) {
    errorSesion.value = `No se pudo actualizar el perfil: ${causa instanceof Error ? causa.message : 'Error desconocido.'}`
  }
}

let suscripcion
onMounted(() => {
  window.addEventListener('hashchange', actualizarPagina)
  if (!supabase) {
    cargandoSesion.value = false
    actualizarPagina()
    return
  }
  const { data } = supabase.auth.onAuthStateChange((_evento, nuevaSesion) => {
    queueMicrotask(() => aplicarSesion(nuevaSesion))
  })
  suscripcion = data.subscription
})

onUnmounted(() => {
  window.removeEventListener('hashchange', actualizarPagina)
  suscripcion?.unsubscribe()
})
</script>

<template>
  <p v-if="errorSesion" class="error-sesion" role="alert">{{ errorSesion }}</p>
  <p v-if="!supabaseConfigurado" class="error-sesion" role="alert">
    La aplicación necesita conexión a Supabase. Configurá VITE_SUPABASE_URL y
    VITE_SUPABASE_ANON_KEY en un archivo .env.local.
  </p>
  <p v-if="cargandoSesion" class="cargando-sesion" role="status">
    Verificando sesión…
  </p>
  <KeepAlive v-else>
    <component
      :is="actual"
      v-bind="
        pagina === 'demo-gestion'
          ? { demo: true }
          : ['inicio', 'registro', 'recuperar'].includes(pagina)
          ? {
              mensaje: pagina === 'registro' ? mensajeRegistro : mensaje,
              configurado: supabaseConfigurado,
            }
          : paginasPrivadas.includes(pagina)
            ? { sesion }
            : {}
      "
      v-on="eventos"
    />
  </KeepAlive>
</template>

<style>
.error-sesion {
  position: relative;
  z-index: 20;
  margin: 0;
  padding: 10px 16px;
  background: #fff1ef;
  color: #963f38;
  font-size: 13px;
  text-align: center;
}

.cargando-sesion {
  padding: 24px;
  color: #34795a;
  text-align: center;
}
</style>
