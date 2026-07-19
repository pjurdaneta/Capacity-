# Capacity

Capacity es un gestor para PYMEs que, a partir de la descripción de cada
puesto y del plan de carrera propuesto, recomienda a cada empleado qué
cursos (Udemy, Coursera, edX, diplomados), tareas y competencias debe
desarrollar para tener éxito en su puesto.

Proyecto final de la materia **IA Aplicada** (Escuela de Relaciones
Industriales, UCAB).

## Empieza aquí

Si vas a construir la app exigida por la asignación (Claude Code + Supabase +
Netlify + GitHub), lee **[`GUIA_CAPACITY.md`](./GUIA_CAPACITY.md)**: tiene el
paso a paso completo de las 4 herramientas, el esquema exacto de las 4 tablas
de Supabase, y el prompt inicial listo para pegar en Claude Code.

## Contenido de este repo

- [`GUIA_CAPACITY.md`](./GUIA_CAPACITY.md): guía de construcción (GitHub,
  Supabase, Claude Code, Netlify) y checklist final.
- [`backend/`](./backend/README.md): prototipo de referencia (Express +
  Prisma) con el motor de recomendación (gap analysis de competencias)
  completamente implementado. Es material de inspiración para la lógica de
  negocio, **no** el entregable oficial de la asignación.

## La idea en una línea

Cada puesto define qué competencias requiere. Cada empleado tiene un nivel
actual en cada competencia. Capacity calcula la brecha entre lo que el
empleado tiene y lo que su puesto (y su siguiente paso en el plan de
carrera) exige, y a partir de esa brecha recomienda cursos y tareas
concretas, priorizados por urgencia e impacto.
