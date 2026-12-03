import { test, expect } from '@playwright/test'

const docenteId = '11111111-1111-4111-8111-111111111111'
const gestionId = '22222222-2222-4222-8222-222222222222'
const tutoriaId = '33333333-3333-4333-8333-333333333333'
const otraTutoriaId = '44444444-4444-4444-8444-444444444444'

function aniosIniciales() {
  return ['Primer año', 'Segundo año', 'Tercer año', 'Cuarto año', 'Quinto año', 'Sexto año']
    .map((name, index) => ({ id: index + 1, name, display_order: index + 1 }))
}

function materiasIniciales() {
  return [
    { id: 'a0000001-0000-4000-8000-000000000001', school_year_id: 1, name: 'Matemática', color: '#b9d9c5', is_active: true },
    { id: 'a0000002-0000-4000-8000-000000000002', school_year_id: 1, name: 'Pensamiento computacional', color: '#f0dfa5', is_active: true },
    { id: 'a0000003-0000-4000-8000-000000000003', school_year_id: 1, name: 'Inglés', color: '#edc3c8', is_active: true },
    { id: 'a0000004-0000-4000-8000-000000000004', school_year_id: 4, name: 'Bases de datos', color: '#b9d9c5', is_active: true },
  ]
}

function estudiantesIniciales() {
  return [
    { id: 'b0000001-0000-4000-8000-000000000001', school_year_id: 1, full_name: 'Mateo González', is_active: true },
    { id: 'b0000002-0000-4000-8000-000000000002', school_year_id: 1, full_name: 'Valentina Rodríguez', is_active: true },
    { id: 'b0000003-0000-4000-8000-000000000003', school_year_id: 1, full_name: 'Santiago Fernández', is_active: true },
    { id: 'b0000004-0000-4000-8000-000000000004', school_year_id: 2, full_name: 'Camila Martínez', is_active: true },
    { id: 'b0000005-0000-4000-8000-000000000005', school_year_id: 2, full_name: 'Tomás López', is_active: true },
    { id: 'b0000006-0000-4000-8000-000000000006', school_year_id: 2, full_name: 'Martina Sánchez', is_active: true },
    { id: 'b0000007-0000-4000-8000-000000000007', school_year_id: 3, full_name: 'Lucas Romero', is_active: true },
    { id: 'b0000008-0000-4000-8000-000000000008', school_year_id: 3, full_name: 'Agustina Torres', is_active: true },
    { id: 'b0000009-0000-4000-8000-000000000009', school_year_id: 3, full_name: 'Benjamín Herrera', is_active: true },
    { id: 'b0000010-0000-4000-8000-000000000010', school_year_id: 4, full_name: 'Julieta Castro', is_active: true },
    { id: 'b0000011-0000-4000-8000-000000000011', school_year_id: 4, full_name: 'Franco Medina', is_active: true },
    { id: 'b0000012-0000-4000-8000-000000000012', school_year_id: 5, full_name: 'Sofía Navarro', is_active: true },
    { id: 'b0000013-0000-4000-8000-000000000013', school_year_id: 5, full_name: 'Juan Cruz Molina', is_active: true },
    { id: 'b0000014-0000-4000-8000-000000000014', school_year_id: 6, full_name: 'Emilia Vargas', is_active: true },
    { id: 'b0000015-0000-4000-8000-000000000015', school_year_id: 6, full_name: 'Nicolás Pereyra', is_active: true },
  ]
}

function tutoriasIniciales() {
  return [
    {
      id: tutoriaId,
      created_by: docenteId,
      profesor: 'Docente Uno',
      estudiante: 'Mateo González',
      email_estudiante: 'mateo@example.com',
      email_familia: 'familia@example.com',
      curso: 'Primer año',
      asignatura: 'Matemática',
      fecha_tutoria: '2026-11-15',
      hora_tutoria: '09:00:00',
      notificacion_programada_para: '2026-11-14T09:00:00.000Z',
      contenidos: 'Fracciones',
      observacion_docente: '',
      asistencia_estado: 'pendiente',
      motivo_inasistencia: '',
      notificacion_estado: 'pendiente',
      informe_estado: 'no_aplica',
    },
    {
      id: otraTutoriaId,
      created_by: '55555555-5555-4555-8555-555555555555',
      profesor: 'Docente Dos',
      estudiante: 'Camila Martínez',
      email_estudiante: 'camila@example.com',
      email_familia: 'familia-camila@example.com',
      curso: 'Segundo año',
      asignatura: 'Lengua',
      fecha_tutoria: '2026-11-12',
      hora_tutoria: '10:30:00',
      notificacion_programada_para: '2026-11-11T09:00:00.000Z',
      contenidos: 'Comprensión lectora',
      observacion_docente: '',
      asistencia_estado: 'ausente',
      motivo_inasistencia: 'No se presentó',
      notificacion_estado: 'pendiente',
      informe_estado: 'pendiente',
    },
  ]
}

async function mockSupabase(page, rol) {
  const userId = rol === 'Equipo de gestión' ? gestionId : docenteId
  const profile = {
    id: userId,
    full_name: rol === 'Equipo de gestión' ? 'Preceptora' : 'Docente Uno',
    role: rol,
  }
  const tutorias = tutoriasIniciales()
  const anios = aniosIniciales()
  const materias = materiasIniciales()
  const estudiantes = estudiantesIniciales()

  await page.route('**/*', async (route) => {
    const request = route.request()
    const url = new URL(request.url())
    const method = request.method()
    if (
      !url.pathname.includes('/auth/v1/') &&
      !url.pathname.includes('/rest/v1/')
    ) {
      await route.continue()
      return
    }

    if (url.pathname.endsWith('/auth/v1/signup')) {
      expect(url.searchParams.get('redirect_to')).toBe(new URL(page.url()).origin)
      const payload = request.postDataJSON()
      expect(payload.data.rol).toBe(rol)
      await route.fulfill({
        json: {
          user: {
            id: userId,
            email: payload.email,
            user_metadata: payload.data || {},
            app_metadata: { provider: 'email', providers: ['email'] },
            aud: 'authenticated',
            created_at: '2026-01-01T00:00:00.000Z',
          },
          session: null,
        },
      })
      return
    }

    if (url.pathname.endsWith('/auth/v1/token')) {
      const payload = request.postDataJSON()
      await route.fulfill({
        json: {
          access_token: 'test-access-token',
          refresh_token: 'test-refresh-token',
          token_type: 'bearer',
          expires_in: 3600,
          user: {
            id: userId,
            email: payload.email,
            user_metadata: { nombre: profile.full_name },
            app_metadata: { provider: 'email', providers: ['email'] },
            aud: 'authenticated',
            created_at: '2026-01-01T00:00:00.000Z',
          },
        },
      })
      return
    }

    if (url.pathname.endsWith('/auth/v1/logout')) {
      await route.fulfill({ status: 204, body: '' })
      return
    }

    if (url.pathname.endsWith('/rest/v1/profiles')) {
      if (method === 'PATCH') {
        profile.full_name = request.postDataJSON().full_name
      }
      await route.fulfill({ json: profile })
      return
    }

    if (url.pathname.endsWith('/rest/v1/school_years')) {
      await route.fulfill({ json: anios })
      return
    }

    if (url.pathname.endsWith('/rest/v1/school_subjects')) {
      const yearFilter = url.searchParams.get('school_year_id')?.replace('eq.', '')
      if (method === 'GET') {
        const resultado = materias.filter((materia) =>
          (!yearFilter || String(materia.school_year_id) === yearFilter) &&
          (url.searchParams.get('is_active') !== 'eq.true' || materia.is_active),
        )
        await route.fulfill({ json: resultado })
        return
      }
      if (method === 'POST') {
        const registro = {
          ...request.postDataJSON(),
          id: 'a0000099-0000-4000-8000-000000000099',
          is_active: true,
        }
        materias.push(registro)
        await route.fulfill({ json: registro })
        return
      }
      const id = url.searchParams.get('id')?.replace('eq.', '')
      const registro = materias.find((materia) => materia.id === id)
      if (method === 'PATCH') {
        Object.assign(registro, request.postDataJSON())
        await route.fulfill({ json: registro })
        return
      }
      if (method === 'DELETE') {
        materias.splice(materias.indexOf(registro), 1)
        await route.fulfill({ status: 204, body: '' })
        return
      }
    }

    if (url.pathname.endsWith('/rest/v1/school_students')) {
      const yearFilter = url.searchParams.get('school_year_id')?.replace('eq.', '')
      if (method === 'GET') {
        const resultado = estudiantes.filter((estudiante) =>
          (!yearFilter || String(estudiante.school_year_id) === yearFilter) &&
          (url.searchParams.get('is_active') !== 'eq.true' || estudiante.is_active),
        )
        await route.fulfill({ json: resultado })
        return
      }
      if (method === 'POST') {
        const registro = {
          ...request.postDataJSON(),
          id: 'b0000099-0000-4000-8000-000000000099',
          is_active: true,
        }
        estudiantes.push(registro)
        await route.fulfill({ json: registro })
        return
      }
      const id = url.searchParams.get('id')?.replace('eq.', '')
      const registro = estudiantes.find((estudiante) => estudiante.id === id)
      if (method === 'PATCH') {
        Object.assign(registro, request.postDataJSON())
        await route.fulfill({ json: registro })
        return
      }
      if (method === 'DELETE') {
        if (tutorias.some((tutoria) => tutoria.estudiante === registro.full_name)) {
          await route.fulfill({
            status: 409,
            json: {
              code: '23503',
              message: 'El estudiante está vinculado a tutorías históricas.',
            },
          })
          return
        }
        estudiantes.splice(estudiantes.indexOf(registro), 1)
        await route.fulfill({ status: 204, body: '' })
        return
      }
    }

    if (url.pathname.endsWith('/rest/v1/tutorias')) {
      if (method === 'GET') {
        const propias = rol === 'Equipo de gestión'
          ? tutorias
          : tutorias.filter((tutoria) => tutoria.created_by === userId)
        await route.fulfill({ json: propias })
        return
      }
      if (method === 'PATCH') {
        const id = url.searchParams.get('id')?.replace('eq.', '')
        const registro = tutorias.find((tutoria) => tutoria.id === id)
        Object.assign(registro, request.postDataJSON())
        await route.fulfill({ json: registro })
        return
      }
      if (method === 'POST') {
        const registro = {
          ...request.postDataJSON(),
          id: '66666666-6666-4666-8666-666666666666',
        }
        tutorias.push(registro)
        await route.fulfill({ json: registro })
        return
      }
    }

    await route.fulfill({ status: 404, json: { message: 'Unexpected mock request' } })
  })
}

async function iniciarSesion(page, correo = 'usuario@example.com') {
  await page.goto('/')
  await page.getByLabel('Correo electrónico').fill(correo)
  await page.getByLabel('Contraseña', { exact: true }).fill('Prueba123!')
  await page.getByRole('button', { name: 'ACCEDER', exact: true }).click()
}

test('el alta pública crea docentes y autentica contra Supabase', async ({ page }) => {
  await mockSupabase(page, 'Docente')
  const errores = []
  page.on('pageerror', (error) => errores.push(error.message))
  await page.goto('/#registro')
  await page.getByLabel('Nombre y apellido').fill('Docente Uno')
  await page.getByLabel('Correo electrónico', { exact: true }).fill('docente@example.com')
  await page.getByLabel('Contraseña', { exact: true }).fill('Prueba123!')
  await page.getByLabel('Confirmar contraseña', { exact: true }).fill('Prueba123!')
  await page.getByRole('button', { name: 'Registrarme', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'INICIO DE SESIÓN' })).toBeVisible()
  await expect(page.getByRole('status')).toContainText('Cuenta creada')
  await page.getByLabel('Correo electrónico').fill('docente@example.com')
  await page.getByLabel('Contraseña', { exact: true }).fill('Prueba123!')
  await page.getByRole('button', { name: 'ACCEDER', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Mis Tutorías' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Asistencias', exact: true })).toHaveCount(0)
  await page.getByLabel('1° año', { exact: true }).check()
  await page.getByLabel('Matemática', { exact: true }).check()
  await page.getByRole('button', { name: 'Confirmar cursos y materias' }).click()
  await page.getByRole('link', { name: 'Biblioteca', exact: true }).click()
  await page.getByRole('link', { name: 'Mis tutorías', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Mateo González' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Camila Martínez' })).toHaveCount(0)
  expect(errores).toEqual([])
})

test('el alta permite elegir gestión y muestra el panel institucional al ingresar', async ({ page }) => {
  await mockSupabase(page, 'Equipo de gestión')
  await page.goto('/#registro')
  await page.getByLabel('Nombre y apellido').fill('Preceptora')
  await page.getByLabel('Rol').selectOption('Equipo de gestión')
  await page.getByLabel('Correo electrónico', { exact: true }).fill('gestion@example.com')
  await page.getByLabel('Contraseña', { exact: true }).fill('Prueba123!')
  await page.getByLabel('Confirmar contraseña', { exact: true }).fill('Prueba123!')
  await page.getByRole('button', { name: 'Registrarme', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'INICIO DE SESIÓN' })).toBeVisible()
  await expect(page.getByRole('status')).toContainText('Cuenta creada')
  await page.getByLabel('Correo electrónico').fill('gestion@example.com')
  await page.getByLabel('Contraseña', { exact: true }).fill('Prueba123!')
  await page.getByRole('button', { name: 'ACCEDER', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Equipo de gestión' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Historial institucional' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'CrearTutoria' })).toHaveCount(0)
})

test('el demo de gestión muestra ejemplos sin iniciar sesión ni consultar la base', async ({ page }) => {
  await page.goto('/#demo-gestion')
  await expect(page.getByRole('heading', { name: 'Equipo de gestión' })).toBeVisible()
  await expect(page.getByRole('status')).toContainText('Todos los nombres y registros que aparecen acá son ficticios')
  await expect(page.getByRole('heading', { name: 'Últimas convocatorias' })).toBeVisible()
  await expect(page.getByText('Mateo González', { exact: true }).first()).toBeVisible()
  await expect(page.getByRole('link', { name: 'Abrir registro de asistencias' })).toHaveCount(0)
  await page.getByRole('link', { name: 'Volver al inicio de sesión' }).click()
  await expect(page.getByRole('heading', { name: 'INICIO DE SESIÓN' })).toBeVisible()
})

test('gestión consulta el historial institucional completo y filtra estudiantes', async ({ page }) => {
  await mockSupabase(page, 'Equipo de gestión')
  await iniciarSesion(page)
  await expect(page.getByRole('heading', { name: 'Equipo de gestión' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Elegí tus cursos y materias' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: '1° año', exact: true })).toBeVisible()
  await expect(page.getByText('2', { exact: true })).toHaveCount(2)
  await page.screenshot({
    path: `test-results/panel-gestion-${page.viewportSize().width}.png`,
    fullPage: true,
  })
  await expect(page.getByRole('link', { name: 'CrearTutoria' })).toHaveCount(0)
  await page.evaluate(() => { window.location.hash = 'CrearTutoria' })
  await expect(page.getByRole('heading', { name: 'Registro de asistencias' })).toBeVisible()
  await page.getByRole('link', { name: 'Historial institucional' }).click()
  await expect(page.getByRole('heading', { name: 'Historial de tutorías' })).toBeVisible()
  await expect(page.getByText('Convocó: Docente Dos')).toBeVisible()
  await expect(page.getByText('Ver padrón completo (15)')).toBeVisible()
  await page.getByText('Ver padrón completo (15)').click()
  await page.getByRole('button', { name: 'Camila Martínez · Segundo año' }).click()
  await expect(page.getByLabel('Filtrar por curso')).toHaveValue('Segundo año')
  await expect(page.getByRole('heading', { name: 'Camila Martínez' })).toBeVisible()
  await page.getByRole('button', { name: 'Limpiar filtros' }).click()
  await page.screenshot({
    path: `test-results/historial-gestion-${page.viewportSize().width}.png`,
    fullPage: true,
  })
  await page.getByLabel('Buscar estudiante', { exact: true }).fill('Camila')
  await expect(page.getByRole('heading', { name: 'Camila Martínez' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Mateo González' })).toHaveCount(0)
  await expect(page.getByText('Mostrando 1 resultado')).toBeVisible()
  await page.getByRole('button', { name: 'Limpiar filtros' }).click()
  await expect(page.getByRole('heading', { name: 'Mateo González' })).toBeVisible()
})

test('gestión administra el padrón con confirmaciones antes de modificar y eliminar', async ({ page }) => {
  await mockSupabase(page, 'Equipo de gestión')
  await iniciarSesion(page)
  await page.getByRole('link', { name: 'Datos de la escuela' }).click()

  await expect(page.getByRole('heading', { name: 'Datos de la escuela' })).toBeVisible()
  await expect(page.getByText('Mateo González', { exact: true })).toBeVisible()
  const estudianteHistorico = page.locator('.fila-catalogo').filter({ hasText: 'Mateo González' })
  page.once('dialog', (dialog) => dialog.accept())
  await estudianteHistorico.getByRole('button', { name: 'Eliminar' }).click()
  await expect(page.getByRole('alert')).toContainText('No se puede eliminar porque figura en tutorías')

  await page.getByLabel('Nuevo estudiante').fill('Lucía de prueba')
  await page.getByRole('button', { name: 'Agregar', exact: true }).click()
  await expect(page.getByText('Lucía de prueba', { exact: true })).toBeVisible()

  const estudiante = page.locator('.fila-catalogo').filter({ hasText: 'Lucía de prueba' })
  await estudiante.getByRole('button', { name: 'Editar' }).click()
  await page.getByLabel('Editar estudiante').fill('Lucía actualizada')
  let avisoModificacion = ''
  page.once('dialog', async (dialog) => {
    avisoModificacion = dialog.message()
    await dialog.accept()
  })
  await page.getByRole('button', { name: 'Guardar cambios' }).click()
  expect(avisoModificacion).toContain('Lucía actualizada')
  await expect(page.getByText('Lucía actualizada', { exact: true })).toBeVisible()

  const estudianteEditado = page.locator('.fila-catalogo').filter({ hasText: 'Lucía actualizada' })
  page.once('dialog', (dialog) => dialog.accept())
  await estudianteEditado.getByRole('button', { name: 'Dar de baja' }).click()
  await expect(estudianteEditado.getByText('Inactivo')).toBeVisible()

  page.once('dialog', (dialog) => dialog.accept())
  await estudianteEditado.getByRole('button', { name: 'Eliminar' }).click()
  await expect(page.getByText('Lucía actualizada', { exact: true })).toHaveCount(0)
})

test('docentes confirman sus años y materias y confirman antes de quitar un año', async ({ page }) => {
  await mockSupabase(page, 'Docente')
  await iniciarSesion(page)

  await expect(page.getByRole('heading', { name: 'Elegí tus cursos y materias' })).toBeVisible()
  await page.getByLabel('1° año', { exact: true }).check()
  await expect(page.getByRole('heading', { name: 'Materias de 1° año' })).toBeVisible()
  await expect(page.getByLabel('Pensamiento computacional', { exact: true })).toBeVisible()
  await page.getByLabel('Matemática', { exact: true }).check()
  await page.getByLabel('4° año', { exact: true }).check()
  await expect(page.getByLabel('Bases de datos', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Confirmar cursos y materias' }).click()

  await expect(page.getByRole('button', { name: '1° año', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: '4° año', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Modificar cursos y materias' }).click()
  await page.getByLabel('1° año', { exact: true }).uncheck()

  let mensajeConfirmacion = ''
  page.once('dialog', async (dialog) => {
    mensajeConfirmacion = dialog.message()
    await dialog.dismiss()
  })
  await page.getByRole('button', { name: 'Confirmar cursos y materias' }).click()
  expect(mensajeConfirmacion).toContain('1° año')
  await page.getByRole('button', { name: 'Cancelar cambios' }).click()
  await expect(page.getByRole('button', { name: '1° año', exact: true })).toBeVisible()

  await page.getByRole('button', { name: 'Modificar cursos y materias' }).click()
  await page.getByLabel('1° año', { exact: true }).uncheck()
  page.once('dialog', (dialog) => dialog.accept())
  await page.getByRole('button', { name: 'Confirmar cursos y materias' }).click()
  await expect(page.getByRole('button', { name: '1° año', exact: true })).toHaveCount(0)
  await expect(page.getByRole('button', { name: '4° año', exact: true })).toBeVisible()
})

test('docente selecciona curso antes del estudiante y ve solo sus materias', async ({ page }) => {
  await page.addInitScript((userId) => {
    localStorage.setItem(
      `gestion-cursos:${userId}`,
      JSON.stringify([
        {
          id: 1,
          nombre: 'Primer año',
          materias: [
            { id: 1, nombre: 'Matemática', color: '#b9d9c5' },
            { id: 2, nombre: 'Pensamiento computacional', color: '#f0dfa5' },
          ],
        },
        {
          id: 4,
          nombre: 'Cuarto año',
          materias: [{ id: 1, nombre: 'Bases de datos', color: '#b9d9c5' }],
        },
      ]),
    )
  }, docenteId)
  await mockSupabase(page, 'Docente')
  await iniciarSesion(page)
  await expect(page.getByRole('heading', { name: 'Mis Tutorías' })).toBeVisible()
  await page.goto('/#CrearTutoria')

  const campos = page.locator('.formulario-cita .campo')
  await expect(campos.nth(0).locator('label')).toHaveText('Curso')
  await expect(campos.nth(1).locator('label')).toHaveText('Estudiante')

  const curso = page.getByLabel('Curso', { exact: true })
  const estudiante = page.getByLabel('Estudiante', { exact: true })
  const asignatura = page.getByLabel('Asignatura', { exact: true })
  await expect(estudiante).toBeDisabled()
  await curso.selectOption('Primer año')
  await expect(estudiante.locator('option')).toHaveText([
    'Seleccionar estudiante',
    'Mateo González',
    'Valentina Rodríguez',
    'Santiago Fernández',
  ])
  await expect(asignatura.locator('option')).toHaveText([
    'Agregá o seleccioná una materia en el inicio',
    'Matemática',
    'Pensamiento computacional',
  ])

  await estudiante.selectOption('Mateo González')
  await curso.selectOption('Cuarto año')
  await expect(estudiante).toHaveValue('')
  await expect(estudiante.locator('option')).toHaveText([
    'Seleccionar estudiante',
    'Julieta Castro',
    'Franco Medina',
  ])
  await expect(asignatura.locator('option')).toHaveText([
    'Agregá o seleccioná una materia en el inicio',
    'Bases de datos',
  ])

  await page.evaluate(() => { window.location.hash = 'catalogo' })
  await expect(page.getByRole('heading', { name: 'Mis Tutorías' })).toBeVisible()
})

test('gestión registra asistencias sobre las tutorías compartidas', async ({ page }) => {
  await mockSupabase(page, 'Equipo de gestión')
  await iniciarSesion(page)
  await page.getByRole('link', { name: 'Asistencias', exact: true }).click()
  await expect(page.getByText('Convocó: Docente Dos')).toBeVisible()
  await page.getByRole('button', { name: 'Registrar asistencia', exact: true }).click()
  await page.getByLabel('Resultado').selectOption('presente')
  await page.getByRole('button', { name: 'Guardar', exact: true }).click()
  await expect(page.locator('.chip-asistencia').filter({ hasText: 'Presente' })).toHaveCount(1)
})
