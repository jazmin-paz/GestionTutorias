import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabaseConfigurado = Boolean(url && anonKey)
export const supabase = supabaseConfigurado ? createClient(url, anonKey) : null

export function clienteSupabase() {
  if (!supabase) {
    throw new Error(
      'Falta configurar VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY para conectar con la base de datos.',
    )
  }
  return supabase
}

export async function obtenerPerfil(id) {
  const { data, error } = await clienteSupabase()
    .from('profiles')
    .select('id, full_name, role')
    .eq('id', id)
    .single()

  if (error) throw error
  return data
}

export async function listarTutorias(usuarioId, rol) {
  let consulta = clienteSupabase()
    .from('tutorias')
    .select('*')
    .order('fecha_tutoria', { ascending: false })
    .order('hora_tutoria', { ascending: false })

  if (rol !== 'Equipo de gestión') {
    consulta = consulta.eq('created_by', usuarioId)
  }

  const { data, error } = await consulta
  if (error) throw error
  return data
}

export async function guardarTutoria(tutoria) {
  const { id, ...datos } = tutoria
  let consulta = clienteSupabase().from('tutorias')

  if (id) {
    consulta = consulta.update(datos).eq('id', id)
  } else {
    consulta = consulta.insert(datos)
  }

  const { data, error } = await consulta.select().single()
  if (error) throw error
  return data
}

export async function listarAnios() {
  const { data, error } = await clienteSupabase()
    .from('school_years')
    .select('id, name, display_order')
    .order('display_order')

  if (error) throw error
  return data
}

export async function listarMaterias(anioId, incluirInactivas = false) {
  let consulta = clienteSupabase()
    .from('school_subjects')
    .select('id, school_year_id, name, color, is_active')
    .eq('school_year_id', anioId)
    .order('name')

  if (!incluirInactivas) consulta = consulta.eq('is_active', true)

  const { data, error } = await consulta
  if (error) throw error
  return data
}

export async function listarEstudiantes(anioId, incluirInactivos = false) {
  let consulta = clienteSupabase()
    .from('school_students')
    .select('id, school_year_id, full_name, is_active')
    .order('full_name')

  if (anioId) consulta = consulta.eq('school_year_id', anioId)
  if (!incluirInactivos) consulta = consulta.eq('is_active', true)

  const { data, error } = await consulta
  if (error) throw error
  return data
}

export async function guardarMateria(materia) {
  const { id, ...datos } = materia
  let consulta = clienteSupabase().from('school_subjects')

  if (id) {
    consulta = consulta.update(datos).eq('id', id)
  } else {
    consulta = consulta.insert(datos)
  }

  const { data, error } = await consulta
    .select('id, school_year_id, name, color, is_active')
    .single()
  if (error) throw error
  return data
}

export async function guardarEstudiante(estudiante) {
  const { id, ...datos } = estudiante
  let consulta = clienteSupabase().from('school_students')

  if (id) {
    consulta = consulta.update(datos).eq('id', id)
  } else {
    consulta = consulta.insert(datos)
  }

  const { data, error } = await consulta
    .select('id, school_year_id, full_name, is_active')
    .single()
  if (error) throw error
  return data
}

export async function cambiarEstadoCatalogo(tipo, id, activo) {
  const tabla = tipo === 'materia' ? 'school_subjects' : 'school_students'
  const { error } = await clienteSupabase()
    .from(tabla)
    .update({ is_active: activo })
    .eq('id', id)
  if (error) throw error
}

export async function eliminarElementoCatalogo(tipo, id) {
  const tabla = tipo === 'materia' ? 'school_subjects' : 'school_students'
  const { error } = await clienteSupabase().from(tabla).delete().eq('id', id)
  if (error) throw error
}
