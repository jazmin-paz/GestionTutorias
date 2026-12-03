# GestionTutorias

La aplicación integrada está en `vue-GestionDeTutorias` y utiliza Supabase para el inicio de sesión, las cuentas y los registros compartidos. Configurá `.env.local` y aplicá la migración indicada en su README antes de ejecutarla:

```sh
cd vue-GestionDeTutorias
npm install
npm run dev
```

Consultá [la guía de configuración, roles y pruebas](vue-GestionDeTutorias/README.md). El envío de correos sigue requiriendo confirmación manual desde el programa de correo.

## Descripción del proyecto

**Gestión Tutorías** es una aplicación web diseñada para facilitar la organización, el seguimiento y el registro de las tutorías realizadas.

La aplicación permite que los **profesores** puedan organizar y consultar las tutorías que tienen programadas con los alumnos de los distintos cursos y materias mediante un **calendario mensual**.

Además, el **equipo de gestión**, puede utilizar el sistema para llevar un seguimiento de la asistencia de los estudiantes y consultar las observaciones realizadas por los profesores después de cada tutoría.


## Objetivos

El objetivo principal es centralizar toda la información relacionada con las tutorías en un solo lugar, evitando registros dispersos y facilitando el seguimiento de cada estudiante.

* Organizar las tutorías de manera sencilla y ordenada.
* Permitir que los profesores consulten sus tutorías mediante un calendario.
* Registrar la asistencia de los alumnos convocados.
* Permitir que las preceptoras registren si un estudiante asistió o no a una tutoría.
* Guardar observaciones realizadas por los profesores sobre cada estudiante.
* Facilitar el seguimiento del progreso académico de los alumnos.
* Permitir identificar si un estudiante necesita nuevas tutorías o diferentes estrategias de enseñanza.
* Centralizar la información para facilitar el trabajo del personal de la institución.


## Usuarios del sistema

### Profesores

Los profesores pueden:

* Consultar sus tutorías programadas.
* Ver las tutorías organizadas por fecha, curso y materia.
* Consultar qué estudiantes fueron convocados.
* Registrar observaciones sobre cada estudiante.
* Indicar si el alumno está comprendiendo los contenidos.
* Señalar si el estudiante necesita más tutorías.


### Preceptoras

Las preceptoras pueden:

* Consultar las tutorías programadas.
* Ver qué estudiantes fueron convocados.
* Registrar la asistencia de los alumnos.
* Indicar si un estudiante asistió o estuvo ausente.
* Consultar las observaciones realizadas por los profesores.


### Directora, coordinadora y secretaria

Estos usuarios pueden:

* Consultar las tutorías registradas.
* Revisar los registros de asistencia.
* Consultar las observaciones de los estudiantes.
* Realizar un seguimiento general de las tutorías realizadas en la institución.


## Funcionalidades principales

### Calendario de tutorías

El sistema cuenta con un calendario mensual donde los profesores pueden visualizar las tutorías que tienen programadas.

Cada tutoría muestra información como:

* Fecha y horario.
* Profesor responsable.
* Curso.
* Materia.
* Estudiantes convocados.


## Funcionamiento general

1. El profesor programa una tutoría para una fecha determinada, al menos 48hs antes.
2. Se seleccionan el curso, la materia y los estudiantes convocados.
3. La tutoría aparece en el calendario automaticamente.
4. El estudiante asiste a la tutoría.
5. La preceptora registra la asistencia.
6. El profesor realiza una observación sobre el trabajo realizado durante la tutoría.
7. La institución puede consultar posteriormente la asistencia y las observaciones para realizar un seguimiento del estudiante.


## Problema que busca solucionar

La gestión de tutorías puede resultar complicada cuando la información se encuentra distribuida entre diferentes registros, planillas o documentos en papel.

**Gestión de Tutorías** busca solucionar este problema centralizando la información en una aplicación web, permitiendo que las personas autorizadas puedan acceder fácilmente a los datos necesarios.

Esto facilita la comunicación entre profesores y personal institucional y permite llevar un seguimiento más organizado de las necesidades académicas de cada estudiante.


## Beneficios

* Mayor organización de las tutorías.
* Acceso rápido a la información.
* Registro digital de asistencia.
* Seguimiento individual de los estudiantes.
* Mejor comunicación entre los integrantes de la institución.
* Historial de observaciones de cada alumno.
* Reducción del uso de registros en papel.
* Información centralizada y fácil de consultar.


## Acceso y privacidad

La información almacenada en la aplicación está destinada al uso del personal autorizado de la escuela.

Cada usuario debería contar con permisos adecuados según su función dentro de la institución, de manera que pueda acceder únicamente a las herramientas e información que necesita para realizar su trabajo.


## Tecnologías utilizadas

* HTML
* Javascript
* CSS
* GitHub


## Estado del proyecto

**En desarrollo.**

El proyecto se encuentra en proceso de desarrollo y puede incorporar nuevas funcionalidades y mejoras a medida que avance su implementación.


## Autores

Proyecto desarrollado por los siguientes estudiantes:

* Belluscio Giovana
* Fernández Nicolás
* Paz Jazmin

* Escuela Experimental con énfasis en Tics ProA La Falda
