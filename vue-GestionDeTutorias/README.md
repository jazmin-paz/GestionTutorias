# Gestión de Tutorías

Aplicación Vue 3 para organizar tutorías escolares con cuentas y datos compartidos mediante Supabase.

## Configuración inicial

Requiere Node.js 22.18+ o 24.12+ y un proyecto Supabase.

1. En Supabase, ejecutá desde **SQL Editor** estos SQL, en orden: [configuración inicial](./supabase/migrations/20261202000000_tutorias_auth_and_shared_records.sql), [selección de rol al registrarse](./supabase/migrations/20261203000000_registro_roles.sql) y [catálogo escolar compartido](./supabase/migrations/20261204000000_catalogo_escolar_compartido.sql).
2. Copiá `.env.example` como `.env.local` y completá las credenciales públicas del proyecto:

   ```dotenv
   VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
   VITE_SUPABASE_ANON_KEY=tu-clave-publica
   ```

3. En **Authentication → URL Configuration**, configurá **Site URL** como `http://127.0.0.1:5174` y agregá `http://127.0.0.1:5174/**` a los redirect URLs. Al publicar la aplicación, actualizá ambas con el dominio público. Para recuperar contraseñas, habilitá el proveedor de email.
4. Instalá dependencias y ejecutá la aplicación:

   ```powershell
   npm install
   npm run dev
   ```

El formulario permite elegir **Docente** o **Equipo de gestión** para probar ambas experiencias. Esta elección pública es temporal: hasta implementar aprobación de roles, cualquier persona que se registre puede elegir gestión y acceder a los datos institucionales. Usalo solo con datos de prueba y no publiques la aplicación así. No compartas ni pongas claves `service_role` en el frontend.

### Habilitar una cuenta de gestión

Para asignar el rol manualmente (por ejemplo, cuando se deshabilite la selección pública), usá SQL Editor después de comprobar la cuenta y el correo de la persona:

```sql
update public.profiles
set role = 'Equipo de gestión'
where id = (
  select id from auth.users
  where email = 'preceptoria@tu-escuela.edu'
);
```

La selección de rol durante el registro es únicamente para la etapa de pruebas; en producción debe reemplazarse por una asignación controlada.

## Roles y datos

- **Docente:** programa y modifica sus propias tutorías, registra contenidos y observaciones docentes, y consulta su calendario e historial.
- **Equipo de gestión:** tiene un panel con estadísticas institucionales, consulta las convocatorias de todas las cuentas docentes, filtra por estudiante, curso, materia, estado y docente, y registra la asistencia y su justificación.
- Gestión también administra el padrón de estudiantes y las materias de cada año desde **Datos de la escuela**. Los docentes solo pueden seleccionar años y materias definidos ahí; estudiantes, materias y tutorías se comparten desde Supabase.
- El panel de gestión muestra primero la vista general y permite filtrar por cada uno de los seis años. El historial y las asistencias permiten filtrar por curso y buscar estudiantes del padrón.
- Las tablas del catálogo usan RLS: docentes autenticados solo leen registros activos y únicamente gestión puede crear, modificar o eliminar. Las bajas se pueden revertir; la eliminación definitiva pide confirmación y se bloquea si el dato está vinculado a tutorías históricas.
- Las tutorías y asistencias se guardan en Supabase y se comparten respetando RLS. La base de datos también impide que un docente cambie asistencias o consulte registros de otras cuentas.
- El catálogo incluye estudiantes ficticios de ejemplo, que pueden editarse o eliminarse antes de usar datos reales. Los cursos/materias, teléfono, foto y notas personales existentes siguen almacenándose localmente por cuenta/navegador. Los registros históricos del modo local no se importan automáticamente a Supabase.

Las notificaciones y los informes de inasistencia siguen abriendo un borrador de correo para confirmar manualmente; no se envían automáticamente.

## Desarrollo y pruebas

```powershell
npm run build
npx playwright install chromium
npm run test:e2e
```

Las pruebas de integración usan respuestas Supabase simuladas y no necesitan credenciales ni un proyecto real. Para producción, configurá las credenciales en `.env.local`.
