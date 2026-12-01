# Architectural Decisions and Trade-offs

Design challenges encountered while building the app: problem, options weighed, and final decision. Maintained as architectural reference and source material for the BD2 report.

## Leaving `fights` out of the UI

- **Problem:** `fights` is part of the BD1 model (a ternary relationship: character × character × location), but surfacing it meaningfully requires dedicated fight-history and head-to-head screens beyond the assignment scope.
- **Decision:** Keep the table and its 3 seeded rows intact in PostgreSQL, while omitting fights from the character sheet API and registration form.

## Character registration scope across 19 tables

- **Problem:** A character touches 18 of the 19 BD1 tables (all except `affiliation_locations`). Allowing inline creation of every related entity explodes form scope; allowing none leaves new characters without abilities or items.
- **Decision:** Split tables by ownership:

| Kind | Tables | Form behavior |
|---|---|---|
| Core & multi-valued attributes | `characters`, `character_nicknames` | Entered directly |
| Links to existing rows | `affiliation_members`, `character_arcs`, `character_nen_categories` | Selected from catalogs (memberships add role and arcs) |
| Owned entities | `abilities` → `nen_abilities`, `nen_conditions`, `nen_ability_categories`, `ability_arcs`; `items` → `item_arcs` | Created inline with the character (up to 3 levels deep); items may only be conjured by a Nen ability created in the same form |
| Shared catalogs | `locations`, `affiliations` | Select only (avoids inline sub-forms, unique-name conflicts, and `affiliation_locations`); nullable `birthplace_id` and optional memberships cover gaps |
| Canonical story lists | `arcs`, `nen_categories`, `nen_affinities` | Select only (fixed by canon; edits would break the Nen hexagon) |
| Out of app scope | `fights` | Excluded |

## Storing uploaded portraits

- **Problem:** Production has no persistent disk — Vercel runs serverless functions and Render's free tier wipes its filesystem on every deploy.
- **Options:** Store bytes in PostgreSQL, store an external image URL, or add an external object storage service.
- **Decision:** Store bytes in a dedicated 1:1 table (`character_portraits`, `BYTEA`, up to 2 MB, JPEG/PNG/WebP), served by its own API route so searches never read binary data. External URLs break or fail hotlinking, and object storage adds another account and cross-system consistency surface. (In MongoDB, the equivalent is `BinData` up to 16 MB or GridFS.)

## Serving and caching portraits from the database

- **Problem:** The browser never calls Express directly (`API_URL` is server-only), and `next/image` only optimizes URLs it can fetch — routing portraits through `browser → Next image optimizer → Next route handler → Express → PostgreSQL`.
- **Options:** Disable optimization (`unoptimized`, sending raw uploads up to 2 MB per card) or optimize through the Next route handler.
- **Decision:** Optimize. At card dimensions, Gon's 38 KB JPEG shrinks to a 6 KB WebP. Trade-off: the optimizer caches responses for `max(4h, max-age)` with no invalidation hook. Since portraits are insert-only, the route sends a 1-day `max-age` (rebuilding a local database with reused IDs can show cached portraits until cleared). `hasPortrait` travels inside card and sheet queries so pages never block on image checks.

## Write access on a public deployment

- **Problem:** Adding character insertion opens a write path to any visitor or bot. CORS only restricts browsers, while full user authentication (accounts, password hashing, sessions) is a separate product feature.
- **Decision:** Require a single backend-only secret (`ADMIN_TOKEN`, 64 hex characters, constant-time comparison after length check) as a Bearer token on write routes. Users enter it once on `/login`, and Next.js stores it in a 14-day `httpOnly` cookie (`SameSite=Lax`, `Secure` in production only so Safari accepts it on `http://localhost`) and forwards it server-side. The token is shared via the submission document and rotated after grading.

## Guarding `/register` without losing form state

- **Problem:** Unauthenticated visitors on `/register` must redirect to `/login`. Checking `cookies()` inside a Cache Components page forces `<Suspense>` streaming (redirecting mid-render), whereas `proxy.ts` intercepts both page `GET` requests and Server Action `POST` requests — redirecting a `POST` would discard a filled form and portrait.
- **Decision:** `proxy.ts` intercepts `GET` only and checks only cookie presence (no API call per visit). Express remains the real guard: submitting with an expired or rotated token returns `401`, prompting for a new token inline without losing form state.

## Idempotent seed portraits and manual deletion

- **Problem:** With live user writes enabled, truncating `character_portraits` before reapplying `database/portraits.sql` would wipe user uploads. Meanwhile, without a delete endpoint, removing a bad entry requires SQL, and `DELETE FROM characters` fails when items or abilities exist because BD1 foreign keys deliberately use `NO ACTION`.
- **Decision:** `database/generatePortraits.ts` emits `INSERT ... ON CONFLICT (character_id) DO UPDATE`, refreshing only the 9 seeded portraits while preserving uploads. BD1 constraints stay untouched, and `docs/database.md` documents the manual deletion order (`items` → `abilities` → `characters`).

## Validation across layers

- **Problem:** PostgreSQL enforces only part of what constitutes a valid character: cross-table rules (`joined_arc <= left_arc`) cannot be `CHECK` constraints, closed value lists stay outside the schema to preserve BD1's constraint count, and registration spans up to 13 tables in one transaction. Validating in both browser and API also creates duplication across separately deployed roots (`frontend/` on Vercel, `backend/` on Render).
- **Decision:** Maintain two dedicated zod schemas (browser form strings/`File` vs. API numbers/`null`) as part of a six-layer pipeline, sharing identical error messages across client and server:
  1. **HTML attributes (`required`, `maxLength`, `type="number"`, `accept`):** input limits, mobile keyboards, accessibility hints.
  2. **Formik + zod (browser):** immediate feedback on blur and full error summary on submit (UX only, never security).
  3. **Server Action:** forwards only expected fields and attaches the Bearer token from the cookie.
  4. **Bearer middleware (Express):** write-access security.
  5. **Backend zod + DB checks:** authoritative validation, returning all errors together (`400` format/domain errors, `409` duplicate names).
  6. **PostgreSQL constraints:** final safety net, mapping Postgres errors to fields (`23505` → `409`, `23503` → `"Opção inválida"`).
- **Trade-off:** Duplicating a small, well-tested rule set across two packages is cheaper than introducing a shared monorepo package for two independent deployments.

## Disabling native browser form validation

- **Problem:** Native HTML validation stops at the first invalid field, displays unstylable browser bubbles, and cannot present a full error summary.
- **Decision:** Set `noValidate` on the registration form while retaining native input attributes for typing limits and assistive tech, and implement accessible validation directly (`aria-invalid`, `aria-describedby`, per-field messages, a focused error summary with field links on submit, and blur/submit timing).

## Driving a Server Action from Formik

- **Problem:** Calling the registration Server Action from Formik's `onSubmit` (instead of `<form action>`) exposed two framework quirks:
  1. Redirecting from a Server Action rejects the client promise with Next's redirect error, which Formik catches and swallows instead of letting Next navigate.
  2. Each Formik helper validates against the previous render's values, so firing two helpers in one event (e.g., setting a value then marking touched) validates stale data and overwrites the correct error state.
- **Decision:** Execute the Server Action inside `startTransition`, call `unstable_rethrow` first in `catch`, drive pending UI from `isPending`, and perform a single Formik state update per user interaction (`setValues` or one entry-level `setFieldValue`).

## A missing portraits table took down the results page

The release reached `main` before the `character_portraits` table existed on Neon (the manual database step was still pending), and `/hunters` showed Next's "This page couldn't load" (React #441) while the search page kept working. The portrait had been built to degrade: the frontend picks database → static file → placeholder, and an image that fails to load becomes the placeholder. But that fallback lives in the image layer. Whether a portrait exists (`hasPortrait`) is an `EXISTS` subquery inside the search and sheet queries (`hasPortraitSql`, `backend/src/queries/characters.ts`), so a failure in optional data failed the essential query: `GET /characters` answered 500.

Three gaps lined up:

- **Coupling:** optional data computed in the same query as essential data. The fallback covered "no portrait" and "image failed to load", never "portrait storage unavailable".
- **No error boundary on `/hunters`:** any failure of the list falls to the framework's generic error page (already accepted for "API down"); `/search` has its own `error.tsx` with retry.
- **Schema changes outside the deploy:** Vercel and Render publish code from `main`, but the database only changes by hand. The required order (token on Render, then the table on Neon, then `main`) lived only in a spec checklist, and nothing stopped the code from going live first. Locally it never showed, because the local database had the table since the task that created it.

Fixed on the spot by creating the table and loading the seeded portraits on Neon. Options for the architecture:

- Read the portrait flags in a separate query that degrades to `false` (and logs) when it fails, so search and sheet no longer depend on it; or drop `hasPortrait` and let the frontend try the database route first and fall back on error (one extra request per card without a portrait).
- An `error.tsx` on `/hunters` with retry, like `/search`.
- Apply schema changes as part of the deploy (an idempotent script run on Render before the backend starts), or check the schema at boot and refuse to start, so Render keeps the previous version running.

Decision: pending, for a follow-up task.

