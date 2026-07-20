# AGENTS.md

## Cursor Cloud specific instructions

### What this repo is
Capacity is a training/career-development recommendation engine for SMEs. The only
runnable code is `backend/` — an Express + Prisma + SQLite REST API (TypeScript, ESM
via `tsx`). The root `package.json` declares an npm workspace `frontend`, but **no
`frontend/` directory exists yet**, so `dev:frontend`/`build:frontend` will fail. Only
the backend is expected to run. `GUIA_CAPACITY.md` is a build guide for a future
Supabase/Netlify app and is documentation only.

### Services
| Service | Required | Command (from `/workspace`) | Port |
|---|---|---|---|
| Backend API | yes | `npm run dev:backend` (or `npm run dev` in `backend/`) | 4000 |
| SQLite DB | yes (embedded, no server) | `npm run db:migrate` + `npm run db:seed` | file `backend/prisma/dev.db` |

### Non-obvious setup/run caveats
- `backend/.env` is required and gitignored. Create it once with `cp backend/.env.example backend/.env`. Defaults (SQLite `file:./dev.db`, `PORT=4000`) work with no edits. The update script recreates it if missing.
- The npm `db:migrate` script is `prisma migrate dev --name init`, which is interactive-ish. In a non-interactive environment prefer `npx prisma migrate deploy` (in `backend/`) to apply the existing migration, followed by `npx prisma generate`.
- `ANTHROPIC_API_KEY` is optional. Without it the API works fully using a local rule-based engine and `/api/health` reports `aiEnabled:false`. Set it to enable Claude-generated narrative plans.
- Standard commands are in `backend/package.json`: `lint` = `tsc --noEmit`, `build` = `tsc`, `test` = `tsx --test src/**/*.test.ts` (no test files exist yet, so it passes with 0 tests).

### Hello-world / smoke test
With the server running: `GET /api/health` and `GET /api/recommendations/<employeeId>`
(get an id from `GET /api/employees`) return the gap-analysis + course recommendations,
which is the product's core functionality.
