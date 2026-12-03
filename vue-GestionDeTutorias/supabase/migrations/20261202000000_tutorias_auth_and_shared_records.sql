create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null,
  role text not null default 'Docente'
    check (role in ('Docente', 'Equipo de gestión')),
  created_at timestamptz not null default now()
);

create or replace function public.es_equipo_gestion()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'Equipo de gestión'
  );
$$;

revoke all on function public.es_equipo_gestion() from public, anon;
grant execute on function public.es_equipo_gestion() to authenticated;

create or replace function public.crear_perfil_usuario()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'nombre'), ''),
      nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
      'Usuario'
    ),
    'Docente'
  );
  return new;
end;
$$;

drop trigger if exists al_crear_usuario_gestion_tutorias on auth.users;
create trigger al_crear_usuario_gestion_tutorias
after insert on auth.users
for each row execute function public.crear_perfil_usuario();

insert into public.profiles (id, full_name, role)
select
  id,
  coalesce(
    nullif(trim(raw_user_meta_data ->> 'nombre'), ''),
    nullif(split_part(coalesce(email, ''), '@', 1), ''),
    'Usuario'
  ),
  'Docente'
from auth.users
on conflict (id) do nothing;

create or replace function public.proteger_rol_perfil()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is not null and new.role is distinct from old.role then
    raise exception 'El rol solo puede cambiarlo una persona administradora.';
  end if;
  return new;
end;
$$;

drop trigger if exists proteger_rol_perfil on public.profiles;
create trigger proteger_rol_perfil
before update on public.profiles
for each row execute function public.proteger_rol_perfil();

create table if not exists public.tutorias (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references auth.users (id) on delete restrict,
  profesor text not null,
  estudiante text not null,
  email_estudiante text not null default '',
  email_familia text not null default '',
  curso text not null,
  asignatura text not null,
  fecha_tutoria date not null,
  hora_tutoria time not null,
  notificacion_programada_para timestamptz not null,
  contenidos text not null default '',
  observacion_docente text not null default '',
  asistencia_estado text not null default 'pendiente'
    check (asistencia_estado in ('pendiente', 'presente', 'ausente', 'justificada')),
  motivo_inasistencia text not null default '',
  notificacion_estado text not null default 'pendiente',
  informe_estado text not null default 'no_aplica',
  created_at timestamptz not null default now()
);

create index if not exists tutorias_created_by_fecha_idx
  on public.tutorias (created_by, fecha_tutoria desc);
create index if not exists tutorias_estudiante_fecha_idx
  on public.tutorias (estudiante, fecha_tutoria desc);

create or replace function public.proteger_cambios_tutoria()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if public.es_equipo_gestion() then
    if new.id is distinct from old.id
      or new.created_at is distinct from old.created_at
      or new.created_by is distinct from old.created_by
      or new.profesor is distinct from old.profesor
      or new.estudiante is distinct from old.estudiante
      or new.email_estudiante is distinct from old.email_estudiante
      or new.email_familia is distinct from old.email_familia
      or new.curso is distinct from old.curso
      or new.asignatura is distinct from old.asignatura
      or new.fecha_tutoria is distinct from old.fecha_tutoria
      or new.hora_tutoria is distinct from old.hora_tutoria
      or new.notificacion_programada_para is distinct from old.notificacion_programada_para
      or new.contenidos is distinct from old.contenidos
      or new.observacion_docente is distinct from old.observacion_docente
      or new.notificacion_estado is distinct from old.notificacion_estado
      or new.informe_estado is distinct from old.informe_estado then
      raise exception 'El equipo de gestión solo puede modificar la asistencia.';
    end if;
    if (
      new.asistencia_estado is distinct from old.asistencia_estado
      or new.motivo_inasistencia is distinct from old.motivo_inasistencia
    ) and old.fecha_tutoria + old.hora_tutoria >
      (now() at time zone 'America/Argentina/Cordoba') then
      raise exception 'La asistencia se registra después de la fecha y hora de la tutoría.';
    end if;
  else
    if old.created_by <> auth.uid()
      or new.id is distinct from old.id
      or new.created_at is distinct from old.created_at
      or new.created_by is distinct from old.created_by then
      raise exception 'No tenés permiso para modificar esta tutoría.';
    end if;
    if new.asistencia_estado is distinct from old.asistencia_estado
      or new.motivo_inasistencia is distinct from old.motivo_inasistencia then
      raise exception 'El registro de asistencia solo puede modificarlo el equipo de gestión.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists proteger_cambios_tutoria on public.tutorias;
create trigger proteger_cambios_tutoria
before update on public.tutorias
for each row execute function public.proteger_cambios_tutoria();

alter table public.profiles enable row level security;
alter table public.tutorias enable row level security;

drop policy if exists "Cada usuario consulta su perfil y gestión consulta todos" on public.profiles;
drop policy if exists "Cada usuario consulta su propio perfil" on public.profiles;
create policy "Cada usuario consulta su propio perfil"
  on public.profiles for select to authenticated
  using (id = auth.uid());

drop policy if exists "Cada usuario actualiza su propio perfil" on public.profiles;
create policy "Cada usuario actualiza su propio perfil"
  on public.profiles for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

drop policy if exists "Docentes ven sus tutorías y gestión ve todas" on public.tutorias;
create policy "Docentes ven sus tutorías y gestión ve todas"
  on public.tutorias for select to authenticated
  using (created_by = auth.uid() or public.es_equipo_gestion());

drop policy if exists "Docentes crean sus tutorías" on public.tutorias;
create policy "Docentes crean sus tutorías"
  on public.tutorias for insert to authenticated
  with check (
    created_by = auth.uid()
    and not public.es_equipo_gestion()
  );

drop policy if exists "Docentes editan propias y gestión administra todas" on public.tutorias;
create policy "Docentes editan propias y gestión administra todas"
  on public.tutorias for update to authenticated
  using (created_by = auth.uid() or public.es_equipo_gestion())
  with check (created_by = auth.uid() or public.es_equipo_gestion());

grant select, update on public.profiles to authenticated;
grant select, insert, update on public.tutorias to authenticated;
