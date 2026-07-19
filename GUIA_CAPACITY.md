# Guía de construcción de Capacity (Proyecto Final — IA Aplicada, UCAB)

Esta guía cubre, en orden, las 4 herramientas obligatorias del proyecto
(GitHub, Supabase, Claude Code y Netlify) aplicadas específicamente a
**Capacity**: el gestor que recomienda cursos (Udemy/Coursera/edX/diplomados),
tareas y competencias a empleados de PYMEs según su puesto y su plan de
carrera.

Antes de entrar en detalle, una aclaración sobre Claude:

- **Claude.ai / Claude Pro** (tu suscripción de chat) y **Claude Code** (la
  herramienta de terminal que exige la asignación) son cosas distintas, pero
  **sí están conectadas**: cuando instales Claude Code en tu computadora y
  corras `claude` por primera vez, se abre el navegador y puedes iniciar
  sesión **con tu misma cuenta de Claude.ai (Pro)**. No necesitas pagar una
  API por separado para programar con Claude Code si ya tienes Pro.
- Aparte, si quieres que la propia app Capacity use la API de Claude en
  producción (por ejemplo, para redactar un consejo personalizado al
  empleado), eso es una **API key distinta**, de `console.anthropic.com`, con
  créditos propios, que se configura como variable de entorno en Netlify. Yo
  (como agente en la nube) no puedo iniciar sesión en tu cuenta personal de
  Claude.ai; eso lo haces tú, una sola vez, en tu propia máquina.

---

## 0. Arquitectura elegida

Para cumplir "empieza simple" y las 4 herramientas obligatorias:

- **Frontend**: React + Vite + TypeScript + Tailwind CSS. Un solo proyecto,
  sin backend propio: el navegador habla directo con Supabase usando
  `@supabase/supabase-js`.
- **Base de datos**: Supabase (Postgres), 4 tablas: `positions`, `employees`,
  `training_paths`, `employee_progress`.
- **IA (opcional pero recomendado)**: una Netlify Function (serverless) que
  llama a la API de Claude para redactar el consejo personalizado del
  empleado. La API key vive solo en el servidor (Netlify), nunca en el
  navegador.
- **Despliegue**: Netlify, conectado directo al repo de GitHub.
- **Repositorio**: ya existe en `https://github.com/pjurdaneta/Capacity-`
  (público ✅).

Pantallas mínimas:

1. **Dashboard**: resumen (# puestos, # empleados, # rutas de capacitación).
2. **Puestos**: crear/listar puestos con su descripción y competencias
   requeridas.
3. **Rutas de capacitación**: crear/listar cursos y tareas (Udemy, Coursera,
   edX, Diplomado) asociados a un puesto.
4. **Empleados**: crear/listar empleados y asignarles un puesto.
5. **Ficha del empleado**: ver su puesto, sus rutas de capacitación
   recomendadas con estado (pendiente/en progreso/completado) y un botón
   "Generar consejo con IA".

---

## ① GitHub — repo y rutina de commits

### 1.1 El repo ya existe

Ya tienes `https://github.com/pjurdaneta/Capacity-` creado y **público**. No
necesitas crear uno nuevo; solo asegúrate de que en GitHub → Settings →
General diga "Public" (ya lo está).

### 1.2 Clonarlo en tu computadora

```bash
git clone https://github.com/pjurdaneta/Capacity-.git capacity
cd capacity
```

Si es la primera vez que usas git en esa máquina:

```bash
git config --global user.name "Tu Nombre"
git config --global user.email "tu-email@ejemplo.com"
```

### 1.3 Rutina de commits (hazlo así desde el primer día)

Regla de oro: **commit pequeño y frecuente**, no uno gigante al final. Cada
vez que termines una parte que funciona:

```bash
git add -A
git commit -m "feat: mensaje corto y claro de lo que hiciste"
git push origin main
```

Checkpoints sugeridos (un commit por cada uno, mínimo):

```bash
git commit -m "chore: estructura inicial del proyecto con Vite + React + Tailwind"
git commit -m "chore: configurar cliente de Supabase y variables de entorno"
git commit -m "feat: pantalla de Puestos (crear y listar)"
git commit -m "feat: pantalla de Rutas de Capacitacion por puesto"
git commit -m "feat: pantalla de Empleados (crear y listar)"
git commit -m "feat: ficha de empleado con progreso de capacitacion"
git commit -m "feat: integracion con API de Claude para consejo personalizado"
git commit -m "chore: configuracion de Netlify (netlify.toml, redirects)"
git commit -m "docs: README del proyecto"
git commit -m "fix: ..." # cada vez que corrijas un bug
```

Nunca subas tu `.env` (Claude Code y Vite lo ignoran automáticamente si
sigues esta guía). Verifica con `git status` antes de cada commit.

---

## ② Supabase — cuenta, credenciales y las 4 tablas exactas

### 2.1 Crear la cuenta y el proyecto

1. Entra a [supabase.com](https://supabase.com) → **Start your project** →
   inicia sesión con GitHub (más rápido, usa la misma cuenta del repo).
2. **New project** → nombre: `capacity` → crea y guarda una contraseña de
   base de datos (en un gestor de contraseñas, la vas a necesitar poco) →
   elige la región más cercana → plan **Free** → **Create new project**.
3. Espera ~2 minutos mientras se aprovisiona.

### 2.2 Crear las 4 tablas exactas

En el panel izquierdo ve a **SQL Editor** → **New query**, pega esto y dale
**Run**:

```sql
create extension if not exists "pgcrypto";

create table positions (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  department text,
  level text,
  description text,
  required_competencies text,
  created_at timestamptz not null default now()
);

create table employees (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null unique,
  position_id uuid references positions(id) on delete set null,
  hire_date date,
  created_at timestamptz not null default now()
);

create table training_paths (
  id uuid primary key default gen_random_uuid(),
  position_id uuid references positions(id) on delete cascade,
  title text not null,
  type text not null default 'curso' check (type in ('curso', 'tarea')),
  provider text check (provider in ('udemy', 'coursera', 'edx', 'diplomado', 'interno')),
  competency text,
  url text,
  level text,
  duration_hours numeric,
  is_required boolean not null default true,
  created_at timestamptz not null default now()
);

create table employee_progress (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references employees(id) on delete cascade,
  training_path_id uuid not null references training_paths(id) on delete cascade,
  status text not null default 'pendiente' check (status in ('pendiente', 'en_progreso', 'completado')),
  assigned_at timestamptz not null default now(),
  completed_at timestamptz,
  notes text,
  unique (employee_id, training_path_id)
);

-- Para el prototipo de clase, dejamos las tablas con acceso publico via la
-- anon key (mas simple para el demo). En un proyecto real se restringiria
-- con politicas por usuario autenticado.
alter table positions enable row level security;
alter table employees enable row level security;
alter table training_paths enable row level security;
alter table employee_progress enable row level security;

create policy "public read positions" on positions for select using (true);
create policy "public write positions" on positions for insert with check (true);
create policy "public update positions" on positions for update using (true);

create policy "public read employees" on employees for select using (true);
create policy "public write employees" on employees for insert with check (true);
create policy "public update employees" on employees for update using (true);

create policy "public read training_paths" on training_paths for select using (true);
create policy "public write training_paths" on training_paths for insert with check (true);
create policy "public update training_paths" on training_paths for update using (true);

create policy "public read employee_progress" on employee_progress for select using (true);
create policy "public write employee_progress" on employee_progress for insert with check (true);
create policy "public update employee_progress" on employee_progress for update using (true);
```

Verifica en **Table Editor** que aparezcan las 4 tablas con sus columnas.
Esa captura de pantalla es justo lo que pide la Entrega 2.

### 2.3 Obtener las credenciales

**Project Settings** (ícono de engranaje, abajo a la izquierda) → **API**
(o **Data API**):

- **Project URL** → algo como `https://xxxxxxxx.supabase.co`
- **anon public key** (o **Publishable key** en el panel nuevo) → la que se
  usa en el frontend, es segura de exponer.
- **service_role key** (o **Secret key**) → **nunca** la pongas en el
  frontend ni la subas a GitHub; solo se usaría dentro de una función de
  servidor si algún día la necesitas.

Copia la URL y la anon key, las vas a pegar en tu `.env` local y luego en
Netlify.

---

## ③ Claude Code — instalación, apertura del proyecto y prompt inicial

### 3.1 Instalar Claude Code

Instalador nativo (recomendado, no requiere Node):

```bash
# macOS / Linux
curl -fsSL https://claude.ai/install.sh | bash
```

```powershell
# Windows (PowerShell)
irm https://claude.ai/install.ps1 | iex
```

Alternativa con npm (si ya tienes Node 18+):

```bash
npm install -g @anthropic-ai/claude-code
```

Verifica la instalación:

```bash
claude --version
claude doctor
```

### 3.2 Abrirlo en tu carpeta de proyecto

```bash
cd capacity     # la carpeta que clonaste en el paso ①
claude
```

La primera vez se abre el navegador para iniciar sesión. Elige **"Claude.ai
account"** e inicia sesión con tu cuenta de **Claude Pro**: con eso ya puedes
usar Claude Code sin pagar una API por separado. (Si en algún momento no te
deja, corre `/login` dentro de la sesión de `claude` para reintentar, o
`/status` para ver con qué cuenta estás autenticado.)

### 3.3 El prompt inicial completo (listo para pegar)

Pega esto tal cual dentro de la sesión de `claude`, después de haber creado
ya las 4 tablas en Supabase y de tener a mano tu Project URL y anon key:

```text
Vamos a construir "Capacity", una app web para PYMEs que resuelve este
problema: las empresas pequeñas no tienen un plan de capacitación
estructurado, y no saben qué cursos, tareas y competencias debe desarrollar
cada empleado para tener éxito en su puesto. Capacity, a partir de la
descripción de cada puesto y del plan de carrera, sugiere cursos (Udemy,
Coursera, edX o diplomados) y tareas prácticas que el empleado debería
completar.

Stack técnico (no lo cambies):
- React + Vite + TypeScript + Tailwind CSS.
- Cliente de Supabase (@supabase/supabase-js) hablando directo desde el
  frontend, sin backend propio.
- Las variables de entorno se llaman VITE_SUPABASE_URL y
  VITE_SUPABASE_ANON_KEY (ya las voy a poner en un archivo .env local, y
  luego en Netlify). Usa import.meta.env para leerlas. Crea un
  .env.example sin valores reales y agrega .env al .gitignore.
- El proyecto se va a desplegar en Netlify: la carpeta de build de Vite es
  "dist" y el build command es "npm run build". Crea un netlify.toml con
  esa configuración y con un redirect de SPA (/* -> /index.html 200).

Base de datos: en Supabase ya existen estas 4 tablas (no las vuelvas a
crear, solo úsalas):

1. positions: id (uuid), title (text), department (text), level (text),
   description (text), required_competencies (text), created_at
   (timestamptz).
2. employees: id (uuid), name (text), email (text), position_id (uuid, FK a
   positions), hire_date (date), created_at (timestamptz).
3. training_paths: id (uuid), position_id (uuid, FK a positions), title
   (text), type (text: 'curso' o 'tarea'), provider (text: 'udemy',
   'coursera', 'edx', 'diplomado' o 'interno'), competency (text), url
   (text), level (text), duration_hours (numeric), is_required (boolean),
   created_at (timestamptz).
4. employee_progress: id (uuid), employee_id (uuid, FK a employees),
   training_path_id (uuid, FK a training_paths), status (text:
   'pendiente', 'en_progreso' o 'completado'), assigned_at (timestamptz),
   completed_at (timestamptz), notes (text).

Pantallas que necesito (con navegación simple con react-router):

1. Dashboard (/): tarjetas con el total de puestos, empleados y rutas de
   capacitación activas.
2. Puestos (/puestos): tabla con todos los puestos, formulario para crear
   uno nuevo (title, department, level, description,
   required_competencies como texto separado por comas), y al hacer click
   en un puesto se ve su detalle con sus rutas de capacitación asociadas.
3. Rutas de capacitación (/rutas): formulario para crear una ruta
   (elegir un puesto existente, título, tipo curso/tarea, proveedor, URL,
   competencia que desarrolla, nivel, horas estimadas), y tabla con todas
   las existentes, filtrable por puesto.
4. Empleados (/empleados): tabla con todos los empleados, formulario para
   crear uno (name, email, elegir position_id de un select, hire_date).
5. Ficha de empleado (/empleados/:id): muestra el nombre y puesto del
   empleado, y automáticamente calcula sus recomendaciones: todas las
   training_paths cuyo position_id sea igual al position_id del empleado,
   mostrando para cada una su estado en employee_progress (si no existe un
   registro en employee_progress para esa combinación, muéstrala como
   "pendiente" y créala al primer cambio de estado). Debe poder cambiar el
   estado de cada una entre pendiente / en progreso / completado con un
   select o botones, y eso debe hacer un upsert en employee_progress. Al
   marcar "completado" guarda completed_at con la fecha actual.
6. Botón "Generar consejo con IA" en la ficha del empleado: llama a una
   Netlify Function en /netlify/functions/generar-consejo.js que recibe el
   nombre del empleado, su puesto y la lista de rutas de capacitación
   pendientes, y le pide a la API de Claude (usando @anthropic-ai/sdk y la
   variable de entorno ANTHROPIC_API_KEY, que solo existe en el servidor,
   nunca en el frontend) que redacte en español, en un párrafo corto y
   motivador, por qué esas rutas de capacitación son importantes para el
   éxito del empleado en su puesto. Si ANTHROPIC_API_KEY no está
   configurada, la función debe responder con un texto genérico armado en
   el propio código (sin llamar a la API), para que la demo nunca se rompa
   por falta de la key.

Diseño: usa Tailwind, colores neutros con un acento (por ejemplo indigo o
teal), diseño limpio tipo dashboard, tarjetas con bordes redondeados y
buen espaciado, que se vea bien en desktop.

Cómo quiero que trabajes:
- Primero dame un plan corto de los pasos que vas a seguir.
- Ve construyendo por partes pequeñas (primero el esqueleto del proyecto y
  la conexión a Supabase, luego cada pantalla una por una).
- Después de cada parte que quede funcionando, dime exactamente qué
  comandos de git debo correr para hacer el commit de esa parte (no hagas
  el commit tú mismo salvo que te lo pida; solo dime los comandos y yo los
  ejecuto), con un mensaje de commit claro en español siguiendo el
  formato "tipo: descripcion" (feat, fix, chore, docs).
- No inventes tablas ni columnas nuevas sin decírmelo primero.
- No subas nunca el archivo .env ni ninguna API key al código.
```

Trabaja con Claude Code de forma iterativa: revisa cada cambio, pruébalo en
`npm run dev`, y solo entonces pasa al siguiente paso. Cuando quieras seguir
avanzando (por ejemplo, para pedirle que agregue validaciones, mejore el
diseño, o te ayude a depurar un error de Supabase), simplemente contínua la
conversación dentro de la misma sesión de `claude`.

---

## ④ Netlify — conexión, variables de entorno y redeploy automático

### 4.1 Conectarlo a GitHub desde el día uno

1. Entra a [netlify.com](https://www.netlify.com) → **Sign up** con tu
   cuenta de GitHub.
2. **Add new site** → **Import an existing project** → **Deploy with
   GitHub** → autoriza a Netlify → selecciona el repo `Capacity-`.
3. Configuración de build (para Vite):
   - **Base directory**: vacío (o la carpeta del proyecto si Claude Code lo
     puso en una subcarpeta).
   - **Build command**: `npm run build`
   - **Publish directory**: `dist`
   - Rama a desplegar: `main`
4. **Deploy site**. La primera build puede fallar si aún no configuraste las
   variables de entorno (siguiente paso) — es normal, se corrige y se
   vuelve a desplegar.

Puedes fijar esta misma configuración en un archivo `netlify.toml` en la
raíz del proyecto (Claude Code lo puede crear, ver el prompt del punto ③):

```toml
[build]
  command = "npm run build"
  publish = "dist"

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200
```

### 4.2 Variables de entorno para conectar con Supabase (y Claude)

En el sitio de Netlify: **Site configuration** → **Environment variables**
→ **Add a variable**:

| Variable | Valor | Dónde se usa |
|---|---|---|
| `VITE_SUPABASE_URL` | tu Project URL de Supabase | Frontend (bundle de Vite) |
| `VITE_SUPABASE_ANON_KEY` | tu anon/publishable key | Frontend (bundle de Vite) |
| `ANTHROPIC_API_KEY` | tu API key de console.anthropic.com | Solo la Netlify Function, nunca el frontend |

Importante: en Vite, **solo** las variables que empiezan con `VITE_` quedan
incluidas en el código que corre en el navegador. `ANTHROPIC_API_KEY` no debe
llevar ese prefijo justamente para que se quede en el servidor (la Netlify
Function) y no se filtre al público.

Después de agregarlas, ve a **Deploys** → **Trigger deploy** → **Deploy
site** para que la próxima build las tome en cuenta.

### 4.3 Cómo funciona el redespliegue automático

Netlify queda escuchando (vía un webhook) los `push` que hagas a la rama
`main` de tu repo en GitHub. Cada vez que hagas:

```bash
git push origin main
```

Netlify automáticamente:

1. Detecta el nuevo commit.
2. Corre `npm install` y luego tu build command (`npm run build`).
3. Si la build es exitosa, publica el contenido de `dist` en tu URL pública
   (algo como `https://capacity-tunombre.netlify.app`).
4. Puedes ver el progreso y los logs en la pestaña **Deploys** del sitio; si
   algo falla, ahí se ve el error exacto.

No tienes que hacer nada manual: por eso conviene conectar Netlify **desde
el primer día**, para probar que cada avance se despliega bien, en vez de
descubrir un error de build justo antes de la presentación final.

---

## Checklist final (6 puntos)

Antes de la demo, verifica:

1. ☐ La URL pública de Netlify carga la app sin errores en la consola del
   navegador.
2. ☐ El flujo completo funciona en el navegador: crear un puesto → crear una
   ruta de capacitación para ese puesto → crear un empleado con ese puesto →
   ver sus recomendaciones en su ficha → cambiar el estado de una a
   "completado".
3. ☐ Los datos persisten: si recargas la página o vuelves a abrir la URL más
   tarde, la información sigue en Supabase (Table Editor lo confirma).
4. ☐ El repo de GitHub es público, tiene README, y el historial de commits
   muestra el proceso paso a paso (no un solo commit gigante).
5. ☐ Las variables de entorno están puestas en Netlify (no en el código) y
   no hay ninguna API key subida por error al repo (`git log -p | grep -i
   "sb_secret\|sk-ant"` no debería mostrar nada).
6. ☐ Tienes tu guion de presentación de 3 minutos ensayado, y un plan B
   (capturas de pantalla o un video corto) por si falla el internet durante
   la demo.

---

## Notas finales

- La carpeta `backend/` de este mismo repo es un prototipo de referencia
  (Express + Prisma) con el motor de recomendación ya pensado (brechas de
  competencias, priorización, cursos por Udemy/Coursera/edX/Diplomado). No
  es el entregable de la asignación (no usa Supabase/Netlify/Claude Code),
  pero puedes leerlo como inspiración para la lógica de negocio antes de
  describírsela a Claude Code, o pedirle a Claude Code que la traduzca a
  Supabase si más adelante quieres un modelo de datos más rico que las 4
  tablas obligatorias.
- Cuando tengas Claude Code corriendo y quieras que revise algo puntual
  (un error, el diseño, la lógica de recomendación), puedes seguir esta
  conversación aquí para pensar la solución y luego pasarle a Claude Code
  instrucciones concretas.
