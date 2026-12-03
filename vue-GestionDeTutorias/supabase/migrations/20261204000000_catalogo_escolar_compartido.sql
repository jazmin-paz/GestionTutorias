create table if not exists public.school_years (
  id smallint primary key check (id between 1 and 6),
  name text not null unique,
  display_order smallint not null unique
);

insert into public.school_years (id, name, display_order)
values
  (1, 'Primer año', 1),
  (2, 'Segundo año', 2),
  (3, 'Tercer año', 3),
  (4, 'Cuarto año', 4),
  (5, 'Quinto año', 5),
  (6, 'Sexto año', 6)
on conflict (id) do nothing;

create table if not exists public.school_subjects (
  id uuid primary key default gen_random_uuid(),
  school_year_id smallint not null references public.school_years (id) on delete restrict,
  name text not null check (char_length(trim(name)) between 1 and 100),
  color text not null default '#b9d9c5' check (color ~ '^#[0-9A-Fa-f]{6}$'),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists school_subjects_active_name_idx
  on public.school_subjects (school_year_id, lower(name))
  where is_active;

create index if not exists school_subjects_year_active_idx
  on public.school_subjects (school_year_id, name)
  where is_active;

create table if not exists public.school_students (
  id uuid primary key default gen_random_uuid(),
  school_year_id smallint not null references public.school_years (id) on delete restrict,
  full_name text not null check (char_length(trim(full_name)) between 2 and 120),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists school_students_active_name_idx
  on public.school_students (school_year_id, lower(full_name))
  where is_active;

insert into public.school_subjects (school_year_id, name)
select datos.school_year_id, datos.name
from (
  values
  (1, 'Pensamiento computacional'),
  (1, 'Matemática'),
  (1, 'Lengua y literatura'),
  (1, 'Inglés'),
  (1, 'Ciencias naturales'),
  (1, 'Educación tecnológica'),
  (1, 'Geografía'),
  (1, 'Historia'),
  (2, 'Programación'),
  (2, 'Matemática'),
  (2, 'Lengua y literatura'),
  (2, 'Inglés'),
  (2, 'Biología'),
  (2, 'Física'),
  (2, 'Geografía'),
  (2, 'Historia'),
  (3, 'Programación'),
  (3, 'Matemática'),
  (3, 'Lengua y literatura'),
  (3, 'Inglés'),
  (3, 'Biología'),
  (3, 'Física'),
  (3, 'Química'),
  (3, 'Bases de datos'),
  (4, 'Programación'),
  (4, 'Matemática'),
  (4, 'Lengua y literatura'),
  (4, 'Inglés'),
  (4, 'Bases de datos'),
  (4, 'Desarrollo de software'),
  (4, 'Sistemas operativos'),
  (4, 'Redes'),
  (5, 'Programación'),
  (5, 'Matemática'),
  (5, 'Inglés'),
  (5, 'Bases de datos'),
  (5, 'Desarrollo de software'),
  (5, 'Redes'),
  (5, 'Sistemas operativos'),
  (5, 'Ética y legislación informática'),
  (6, 'Programación'),
  (6, 'Matemática'),
  (6, 'Inglés'),
  (6, 'Bases de datos'),
  (6, 'Desarrollo de software'),
  (6, 'Proyecto de software'),
  (6, 'Redes'),
  (6, 'Prácticas profesionalizantes')
) as datos(school_year_id, name)
where not exists (
  select 1
  from public.school_subjects as existente
  where existente.school_year_id = datos.school_year_id
    and lower(existente.name) = lower(datos.name)
);

insert into public.school_students (school_year_id, full_name)
select datos.school_year_id, datos.full_name
from (
  values
    (1, 'Mateo González'),
    (1, 'Valentina Rodríguez'),
    (1, 'Santiago Fernández'),
    (2, 'Camila Martínez'),
    (2, 'Tomás López'),
    (2, 'Martina Sánchez'),
    (3, 'Lucas Romero'),
    (3, 'Agustina Torres'),
    (3, 'Benjamín Herrera'),
    (4, 'Julieta Castro'),
    (4, 'Franco Medina'),
    (5, 'Sofía Navarro'),
    (5, 'Juan Cruz Molina'),
    (6, 'Emilia Vargas'),
    (6, 'Nicolás Pereyra')
) as datos(school_year_id, full_name)
where not exists (
  select 1
  from public.school_students as existente
  where existente.school_year_id = datos.school_year_id
    and lower(existente.full_name) = lower(datos.full_name)
);

alter table public.tutorias
  add column if not exists school_year_id smallint
    references public.school_years (id) on delete restrict,
  add column if not exists school_student_id uuid
    references public.school_students (id) on delete restrict,
  add column if not exists school_subject_id uuid
    references public.school_subjects (id) on delete restrict;

alter table public.tutorias
  drop constraint if exists tutorias_school_student_id_fkey;
alter table public.tutorias
  add constraint tutorias_school_student_id_fkey
  foreign key (school_student_id)
  references public.school_students (id) on delete restrict;
alter table public.tutorias
  drop constraint if exists tutorias_school_subject_id_fkey;
alter table public.tutorias
  add constraint tutorias_school_subject_id_fkey
  foreign key (school_subject_id)
  references public.school_subjects (id) on delete restrict;

update public.tutorias
set school_year_id = case lower(trim(curso))
  when 'primer año' then 1
  when '1° año' then 1
  when '1er año' then 1
  when 'segundo año' then 2
  when '2° año' then 2
  when '2do año' then 2
  when 'tercer año' then 3
  when '3° año' then 3
  when '3er año' then 3
  when 'cuarto año' then 4
  when '4° año' then 4
  when '4to año' then 4
  when 'quinto año' then 5
  when '5° año' then 5
  when '5to año' then 5
  when 'sexto año' then 6
  when '6° año' then 6
  when '6to año' then 6
  else null
end
where school_year_id is null;

insert into public.school_subjects (school_year_id, name)
select distinct tutorias.school_year_id, trim(tutorias.asignatura)
from public.tutorias
where tutorias.school_year_id is not null
  and char_length(trim(tutorias.asignatura)) between 1 and 100
  and not exists (
    select 1
    from public.school_subjects as materia
    where materia.school_year_id = tutorias.school_year_id
      and lower(materia.name) = lower(trim(tutorias.asignatura))
  )
on conflict do nothing;

insert into public.school_students (school_year_id, full_name)
select distinct tutorias.school_year_id, trim(tutorias.estudiante)
from public.tutorias
where tutorias.school_year_id is not null
  and char_length(trim(tutorias.estudiante)) between 2 and 120
  and not exists (
    select 1
    from public.school_students as estudiante
    where estudiante.school_year_id = tutorias.school_year_id
      and lower(estudiante.full_name) = lower(trim(tutorias.estudiante))
  )
on conflict do nothing;

update public.tutorias as tutoria
set school_student_id = (
  select estudiante.id
  from public.school_students as estudiante
  where estudiante.school_year_id = tutoria.school_year_id
    and lower(estudiante.full_name) = lower(trim(tutoria.estudiante))
  order by estudiante.created_at, estudiante.id
  limit 1
)
where tutoria.school_year_id is not null
  and tutoria.school_student_id is null
  and char_length(trim(tutoria.estudiante)) between 2 and 120;

update public.tutorias as tutoria
set school_subject_id = (
  select materia.id
  from public.school_subjects as materia
  where materia.school_year_id = tutoria.school_year_id
    and lower(materia.name) = lower(trim(tutoria.asignatura))
  order by materia.created_at, materia.id
  limit 1
)
where tutoria.school_year_id is not null
  and tutoria.school_subject_id is null
  and char_length(trim(tutoria.asignatura)) between 1 and 100;

create or replace function public.validar_catalogo_tutoria()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if tg_op = 'UPDATE'
    and new.school_year_id is not distinct from old.school_year_id
    and new.school_student_id is not distinct from old.school_student_id
    and new.school_subject_id is not distinct from old.school_subject_id then
    return new;
  end if;

  if new.school_year_id is null
    or new.school_student_id is null
    or new.school_subject_id is null then
    raise exception 'Seleccioná curso, estudiante y materia del catálogo escolar.';
  end if;

  if not exists (
    select 1
    from public.school_students as estudiante
    where estudiante.id = new.school_student_id
      and estudiante.school_year_id = new.school_year_id
      and estudiante.is_active
  ) then
    raise exception 'El estudiante no pertenece al curso seleccionado o ya no está activo.';
  end if;

  if not exists (
    select 1
    from public.school_subjects as materia
    where materia.id = new.school_subject_id
      and materia.school_year_id = new.school_year_id
      and materia.is_active
  ) then
    raise exception 'La materia no pertenece al curso seleccionado o ya no está activa.';
  end if;

  return new;
end;
$$;

drop trigger if exists validar_catalogo_tutoria on public.tutorias;
create trigger validar_catalogo_tutoria
before insert or update on public.tutorias
for each row execute function public.validar_catalogo_tutoria();

create or replace function public.actualizar_fecha_catalogo()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists actualizar_fecha_catalogo on public.school_subjects;
create trigger actualizar_fecha_catalogo
before update on public.school_subjects
for each row execute function public.actualizar_fecha_catalogo();

drop trigger if exists actualizar_fecha_catalogo on public.school_students;
create trigger actualizar_fecha_catalogo
before update on public.school_students
for each row execute function public.actualizar_fecha_catalogo();

alter table public.school_years enable row level security;
alter table public.school_subjects enable row level security;
alter table public.school_students enable row level security;

drop policy if exists "Usuarios autenticados consultan los años escolares" on public.school_years;
create policy "Usuarios autenticados consultan los años escolares"
  on public.school_years for select to authenticated
  using (true);

drop policy if exists "Usuarios consultan materias activas y gestión todas" on public.school_subjects;
create policy "Usuarios consultan materias activas y gestión todas"
  on public.school_subjects for select to authenticated
  using (is_active or public.es_equipo_gestion());

drop policy if exists "Gestión crea materias" on public.school_subjects;
create policy "Gestión crea materias"
  on public.school_subjects for insert to authenticated
  with check (public.es_equipo_gestion());

drop policy if exists "Gestión modifica materias" on public.school_subjects;
create policy "Gestión modifica materias"
  on public.school_subjects for update to authenticated
  using (public.es_equipo_gestion())
  with check (public.es_equipo_gestion());

drop policy if exists "Gestión elimina materias" on public.school_subjects;
create policy "Gestión elimina materias"
  on public.school_subjects for delete to authenticated
  using (public.es_equipo_gestion());

drop policy if exists "Usuarios consultan estudiantes activos y gestión todos" on public.school_students;
create policy "Usuarios consultan estudiantes activos y gestión todos"
  on public.school_students for select to authenticated
  using (is_active or public.es_equipo_gestion());

drop policy if exists "Gestión crea estudiantes" on public.school_students;
create policy "Gestión crea estudiantes"
  on public.school_students for insert to authenticated
  with check (public.es_equipo_gestion());

drop policy if exists "Gestión modifica estudiantes" on public.school_students;
create policy "Gestión modifica estudiantes"
  on public.school_students for update to authenticated
  using (public.es_equipo_gestion())
  with check (public.es_equipo_gestion());

drop policy if exists "Gestión elimina estudiantes" on public.school_students;
create policy "Gestión elimina estudiantes"
  on public.school_students for delete to authenticated
  using (public.es_equipo_gestion());

grant select on public.school_years to authenticated;
grant select, insert, update, delete on public.school_subjects to authenticated;
grant select, insert, update, delete on public.school_students to authenticated;
