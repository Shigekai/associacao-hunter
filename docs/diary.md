# Diary

Difficulties met while building the app: the problem, the options weighed, the decision. Source material for the assignment report. Newest last; a pending decision is filled in once taken.

## Fights left out of the app

`fights` is in the BD1 model (a ternary relationship: character × character × location), but no screen uses it: the character sheet API dropped fights, and character registration doesn't create them. A fights feature with a real purpose (a character's fight history, head-to-head records) would cost more than the assignment's scope. The table and its 3 seeded rows stay.

## Character registration: what the form creates and what it only selects

A character touches 18 of the 19 tables (all but `affiliation_locations`), and they are not all alike. Allowing every one to be created from the form explodes the scope; allowing none leaves a new character without abilities or items, which a new character usually brings.

| Kind | Tables | Decision |
|---|---|---|
| Columns and multi-valued attributes of the character | `characters`, `character_nicknames` | Filled in the form |
| Links to existing rows | `affiliation_members`, `character_arcs`, `character_nen_categories` | Picked from lists; membership also carries a role and arcs |
| Owned entities (no owner, no row) | `abilities` → `nen_abilities`, `nen_conditions`, `nen_ability_categories`, `ability_arcs`; `items` → `item_arcs` | Created with the character, nested up to 3 levels. An item can only be conjured by an ability created in the same form |
| Shared catalogs | `locations`, `affiliations` | Select only. A new one inline needs a sub-form, unique-name conflicts and, for affiliations, `affiliation_locations`. An unknown birthplace (`NULL`) and optional memberships cover the gaps |
| Canonical lists | `arcs`, `nen_categories`, `nen_affinities` | Select only: fixed by the story, and editing them breaks the Nen hexagon |
| Out of the app | `fights` | See above |

## Where to store an uploaded portrait

Production has no persistent disk: the frontend runs on Vercel functions and the free Render instance wipes its disk on every deploy, so a file saved by the server is lost. Options: the image in the database, a link to an external image, or an external storage service holding the file while the database holds its URL.

Decision: the image goes in the database, in a 1:1 table (`character_portraits`, `BYTEA`) so searches don't read the bytes, served by its own API route. Up to 2 MB, JPEG, PNG or WebP. It costs a table, an upload dependency, a route and reworking the portrait component; a link would break or be hotlink-blocked, and a storage service adds an account and a second system to keep consistent. In MongoDB it becomes `BinData` in a document (16 MB limit) or GridFS.

## Write access on a public app

Inserting turns the API into a write path to the database for any visitor or bot. CORS is no protection: it only binds browsers, and a script calls the API directly. A full login (users table, password hashing, sessions) is a feature of its own. The difficulty is a minimum that blocks anonymous writes, plus a way for the professor to use it.

Decision: one secret token, only in the backend environment, required as a Bearer token on the insert route. The user types it once on an access page; the Next.js server keeps it in an httpOnly cookie and forwards it to the backend. Page scripts can't read an httpOnly cookie, unlike `localStorage`, and the browser never calls the backend directly anyway. The token goes to the professor in the delivery PDF and is rotated after grading.

## Validation moves above the database

The database guarantees only part of what a valid character is. Some rules can't be a constraint: a membership's joined arc must not come after its left arc (a CHECK can't read `arcs`), and inserting a character spans up to 13 tables, so it needs one transaction. Others were deliberately kept out of the schema: closed value lists (`hatsu_type`, `nen_conditions.type`) would change BD1's constraint count. And some are app rules: at most one main Nen category, an item conjured only by a Nen ability of the same character. Modern stacks push this into the layers above: a schema validating the form for feedback, the same rules again in the API as the source of truth, and the database constraints as the last line. The difficulty is the same rule living in up to three places.

Decision: two zod schemas, one per layer. The form's gives feedback while typing; the API's is the source of truth and answers 400 per field. They differ on purpose: the form holds strings, empty strings and a `File`, the API receives numbers and `null`. A single shared schema would need a shared package, and the repo deploys `frontend/` (Vercel) and `backend/` (Render) as separate roots. The database constraints stay as the last line, with Postgres errors translated to the field they belong to (a duplicate name → 409).

## Serving a portrait stored in the database

The browser never calls the backend (`API_URL` exists only on the Next.js server), and `next/image` resizes only what it can fetch. A portrait from the database therefore travels browser → Next.js image optimizer → a Next.js route → Express → PostgreSQL. Options: skip the optimizer (`unoptimized`), so the browser downloads the original file, up to 2 MB per card once uploads exist; or let the optimizer fetch the route.

Decision: optimize. At card size, Gon's 38 KB JPEG becomes a 6 KB WebP. The cost is the cache: the optimizer keeps its copy for the larger of 4 hours and the route's `max-age`, and cannot be told to drop it. Portraits are only inserted, never edited, so the route allows 1 day; a database rebuilt with reused ids can show an old portrait until then. Whether a character has a portrait (`hasPortrait`) comes in the same query as the card, so a page never waits for an image.

## Guarding the registration page without losing the form

`/register` must send a visitor without the token cookie to `/login`. Two places can check: the page itself, or the Next.js proxy, which runs before any route. With Cache Components, a page that reads cookies must stream that part inside `<Suspense>`, so its redirect arrives after the page started rendering. The proxy answers before rendering, but it also sees the form's Server Action, a `POST` to the same route: redirecting that request would throw away a filled form, portrait included.

Decision: the proxy redirects only `GET` requests and checks only that the cookie exists, without calling the API. The backend's Bearer check stays the real guard: a submit with an expired or rotated token gets `401`, and the form asks for the token in place. A visitor with the cookie who opens `/login` goes to `/register`. The cookie lasts 14 days, enough for grading, and is Secure only in production: Safari may refuse a Secure cookie over `http://localhost`. On the backend, the token must be 64 hex characters or the server doesn't start; the comparison checks the length first (public, since the format is) and then runs in constant time.

## Seed portraits and manual character deletion once writes arrive

Once `POST /characters` writes to the database, two earlier shortcuts stop working cleanly:

- Reapplying `database/portraits.sql` used to require `TRUNCATE character_portraits` first, which would wipe every portrait uploaded by users. Options: delete only the 9 seeded characters before reapplying, or make the generated inserts idempotent.
- Registration has no delete endpoint, so removing a bad entry happens by SQL. `DELETE FROM characters` fails whenever the character owns items or abilities because BD1's foreign keys (`abilities.owner_id`, `items.owner_id`, `items.conjured_by_id`) deliberately use `NO ACTION` instead of `ON DELETE CASCADE` to protect independent entities from silent deletion. Options: alter the BD1 schema to add cascades, or delete in dependency order.

Decision: `database/generatePortraits.ts` now emits `INSERT ... ON CONFLICT (character_id) DO UPDATE`, so reapplying `portraits.sql` refreshes only the 9 seeded portraits and leaves uploads intact. The BD1 schema stays untouched, and `docs/database.md` documents the manual deletion order (`items` → `abilities` → `characters`, with everything else cascading).

## Validation from the form to the database

With the registration screen, the rule "a valid character" ended up checked in six layers, each with a different job:

1. Native HTML attributes (`maxlength`, `type="number"`, `required`, `accept`): limits while typing, the right keyboard, hints for screen readers.
2. Formik + zod in the browser: feedback. A field shows its error when the user leaves it, and a submit attempt lists every error at once. It is not security: anyone can bypass it.
3. The Server Action: no validation. It forwards only the expected fields and adds the token from the cookie.
4. The backend's Bearer middleware: security.
5. The backend's zod schema and the rules that need the database: the source of truth, answering everything at once (`400` for format, then `409` for names already taken).
6. PostgreSQL constraints: the last line, their errors translated to the field (`23505` → `409`, `23503` → "Opção inválida").

The working split: the browser prevents every error it can detect with what the page already has, including cross-field rules (one Principal, left arc not before joined arc), but never asks the database; the server checks it all again and returns all errors in one answer. The cost is the same rule written twice (the two-schema decision above). Given the scope (two packages deployed separately, one developer), that repetition is a conscious trade-off, and the lesson: duplicating rules is cheap while they are few and tested on both sides, and a shared package only pays off once they start to drift. The messages also had to match, so the same rule reads the same whichever layer catches it: the prototype's text became the source, and five backend messages changed to it.

## Turning off the browser's own validation

Native form validation stops at the first invalid field, shows a browser bubble that can't take the prototype's style, and can't list every error at once. The form keeps the native attributes (they still limit typing and inform assistive technology) but sets `noValidate`, and rebuilds what the browser did: `aria-invalid` and `aria-describedby` on each field, a message under it, an error summary with a link per field that takes focus on submit, and the timing (after leaving the field, or after a submit attempt).

## Driving a Server Action from a form library

Two surprises came from calling the registration Server Action from Formik's `onSubmit` instead of a `<form action>`:

- A Server Action that redirects rejects its promise on the client with a redirect error (Next's `server-action-reducer`), which Next's redirect boundary is meant to catch. Formik catches and swallows any rejection from `onSubmit`, so the success path would look like a failure. Decision: run the action inside `startTransition`, call `unstable_rethrow` first in the `catch`, and drive the "sending" state from the transition's `isPending`.
- Formik validates each helper call with the values of the last render. Two calls in one event (set the value, then mark the field touched; uncheck "É de Nen", then release the items it conjured) validate stale values, and the later result overwrites the right one: the portrait error never appeared. Decision: one update per user action (`setValues`, or one `setFieldValue` on the whole entry).

