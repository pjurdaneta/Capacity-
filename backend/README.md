# Capacity API (referencia avanzada, opcional)

> **Importante:** esta carpeta es un prototipo de referencia construido con un
> agente en la nube de Cursor, **no** con Claude Code CLI en terminal. La
> asignación de la UCAB exige que el proyecto que se entregue y se presente
> esté construido con **Claude Code + Supabase + Netlify + GitHub**. Por eso
> este backend (Express + Prisma + SQLite) **no es el entregable oficial**:
> es solo una referencia de la lógica de negocio (el motor de
> recomendación/gap analysis) que puedes mirar como inspiración mientras le
> describes la idea a Claude Code. La app real debe construirse con Claude
> Code usando Supabase como base de datos (ver `GUIA_CAPACITY.md` en la raíz
> del repo).

## Qué hace

Implementa el modelo de datos completo de Capacity (empresas, puestos,
competencias, planes de carrera, catálogo de cursos de Udemy/Coursera/edX y
diplomados, tareas, empleados) y un motor de recomendación que:

1. Calcula la brecha entre el nivel actual de un empleado en cada competencia
   y el nivel requerido por su **puesto actual** y por el **siguiente puesto**
   en su **plan de carrera**.
2. Prioriza esas brechas (mayor peso a lo que se necesita hoy para el puesto
   actual que a lo que se necesita a futuro).
3. Busca en el catálogo de cursos y en las tareas de la compañía las mejores
   opciones para cerrar cada brecha, y calcula un puntaje de prioridad.
4. Genera una narrativa en español explicando el plan, usando una plantilla
   local o, si defines `ANTHROPIC_API_KEY`, la API de Claude (Anthropic).

## Cómo correrlo

```bash
npm install
cp .env.example .env
npm run db:migrate   # crea backend/prisma/dev.db y aplica el esquema
npm run db:seed       # carga datos de ejemplo (empresa, puestos, cursos, 3 empleados)
npm run dev            # http://localhost:4000
```

Endpoint clave para probar el motor de recomendación (usa el id de un
empleado del seed, ver el log de `npm run db:seed` o `GET /api/employees`):

```bash
curl "http://localhost:4000/api/recommendations/<employeeId>"
```

## Estructura

- `prisma/schema.prisma`: modelo de datos completo (12 tablas).
- `src/services/recommendationEngine.ts`: el gap analysis y el scoring.
- `src/services/aiService.ts`: integración opcional con la API de Claude.
- `src/routes/*`: API REST con CRUD para cada entidad.
