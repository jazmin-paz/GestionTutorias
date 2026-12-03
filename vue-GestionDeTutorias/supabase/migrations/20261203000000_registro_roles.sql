create or replace function public.crear_perfil_usuario()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  rol_solicitado text;
begin
  rol_solicitado := case
    when new.raw_user_meta_data ->> 'rol' in ('Docente', 'Equipo de gestión')
      then new.raw_user_meta_data ->> 'rol'
    else 'Docente'
  end;

  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'nombre'), ''),
      nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
      'Usuario'
    ),
    rol_solicitado
  );
  return new;
end;
$$;

update public.profiles as perfil
set role = usuario.raw_user_meta_data ->> 'rol'
from auth.users as usuario
where usuario.id = perfil.id
  and usuario.raw_user_meta_data ->> 'rol' in ('Docente', 'Equipo de gestión')
  and perfil.role is distinct from usuario.raw_user_meta_data ->> 'rol';
