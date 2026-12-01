# associacao-hunter

Hunter Association registry app (UNESP BD2) built on the Hunter × Hunter database from BD1.

## Documentation

Read the relevant guide before changing that area:

| File | Read when |
|---|---|
| `docs/reference/documentation.md` | Writing or maintaining docs, or considering code comments |
| `docs/naming.md` | Naming files, symbols, routes, database objects, or UI copy |
| `docs/styling.md` | Styling UI, adding tokens, animations, or shared visual primitives |
| `docs/testing.md` | Writing or mocking backend or frontend tests |
| `docs/frontend.md` | Working on frontend data flow, screens, modals, portraits, auth, or registration |
| `docs/database.md` | Working on SQL schema, seed data, portraits, or BD1 mappings |
| `docs/assignment.md` | Checking academic scope, requirements, or grading criteria |
| `docs/diary.md` | Reviewing architectural trade-offs and design rationale (report reference) |

## Project layout

| Area | Location |
|---|---|
| Database scripts | `database/schema.sql`, `database/seed.sql`, `database/portraits.sql` (generated) |
| Backend (Express, `:3001`) | `backend/src/`, `backend/test/` |
| Frontend (Next.js, `:3000`) | `frontend/app/` (routes), `frontend/components/`, `frontend/lib/`, `frontend/test/` |
| Design prototype & source art | [Associação Hunter — App](https://claude.ai/artifact/Kvr1UQJ2FSK5Vez5ENMXKC), `assets/` |

## Runtime and workflow

- **Node:** 24 (`.nvmrc`, `nvm use`).
- **Dev servers:** `npm run dev` in `backend/` (`:3001`) and `frontend/` (`:3000`).
- **Tests:** `npm test` per package. Backend tests drop and recreate `TEST_DATABASE_URL`.
- **Branches:** `feature/*` → `develop` → `main` (direct merges, no PRs).
