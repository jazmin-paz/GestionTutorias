<script setup>
import { ref } from 'vue'

defineProps({
  mensaje: { type: String, default: '' },
})
const emit = defineEmits(['ingresar'])
const email = ref('')
const contrasena = ref('')

function ingresar() {
  emit('ingresar', {
    email: email.value.trim(),
    contrasena: contrasena.value,
  })
  contrasena.value = ''
}
</script>

<template>
  <section class="pantalla-acceso">
    <div class="cuadro">
      <div class="marca" aria-label="ProA La Falda">
        <span class="marca-simbolo" aria-hidden="true">
          <svg viewBox="0 0 32 32" width="30" height="30" fill="none">
            <path
              d="M7 23.5V8.5h8.2a5.2 5.2 0 1 1 0 10.4H11"
              stroke="currentColor"
              stroke-width="2.4"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
            <path
              d="M18 18.5h6.5M21.25 15.25v6.5M11 23.5v-6"
              stroke="currentColor"
              stroke-width="2.4"
              stroke-linecap="round"
            />
          </svg>
        </span>
        <span>ProA · La Falda</span>
      </div>
      <h1>INICIO DE SESIÓN</h1>
      <form @submit.prevent="ingresar">
        <label for="email">Correo electrónico</label>
        <input
          id="email"
          v-model="email"
          type="email"
          autocomplete="username"
          required
        />
        <label for="contrasena">Contraseña</label>
        <input
          id="contrasena"
          v-model="contrasena"
          type="password"
          autocomplete="current-password"
          required
        />
        <a class="restablecer" href="#recuperar">Restablecer contraseña</a>
        <button type="submit">ACCEDER</button>
      </form>
      <p id="mensaje" role="status">{{ mensaje }}</p>
      <p>¿No tenés una cuenta? <a href="#registro">REGISTRATE</a></p>
      <a class="enlace-demo" href="#demo-gestion">
        Ver demo del equipo de gestión
      </a>
    </div>
  </section>
</template>

<style scoped src="../assets/inicio.css"></style>

<style scoped>
.enlace-demo {
  display: inline-flex;
  justify-content: center;
  margin-top: 8px;
  padding: 10px 13px;
  border: 1px solid #dfe8e1;
  border-radius: 10px;
  background: #f7faf7;
  font-size: 12px;
  text-decoration: none;
}

.enlace-demo:hover {
  border-color: #b9d7c3;
  background: #f0f7f1;
}
</style>
