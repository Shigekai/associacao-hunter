# Frontend

Next.js handles routing and rendering only; all data comes from the Express API.

## Data fetching

| Caller | Channel | Purpose |
|---|---|---|
| Server Components, Server Actions | `frontend/lib/api.ts` (`server-only`) | Keeps `API_URL` off the client |
| Client components, Next image optimizer | `frontend/app/api/` (thin `GET` proxies) | Same origin, no public API URL, no CORS |

- **Dynamic reads:** every read calls `connection()` first, stopping prerendering so builds never require a running API.
- **60 s timeout:** absorbs Render free-tier cold starts.
- **URL normalization:** trailing slashes are stripped from `API_URL` (`//health` does not match Express routes).
- **Proxy failures:** route handlers respond `502 { error }` and log the underlying cause on the server.

## Search (`/search`)

### Form behavior

- **Native GET fallback:** `<form action="/hunters" method="get">` includes a `name` on every field so pre-hydration submits still search natively. Because the form streams inside `<Suspense>`, it does not render without JS.
- **Disabled browser autofill (`autocomplete="off"`):** prevents full reloads from restoring `<select>` values out of sync with Formik.
- **Stable layout:** the `<Suspense>` fallback reserves the fields' height to avoid layout shift, and the license card omits `overflow-hidden` so the suggestions dropdown is not clipped.

### Name combobox and suggestions

- **Remount via `key` on submit and reset:** closes the dropdown, cancels pending requests, and prevents Next.js Activity from restoring a stale open list on Back navigation.
- **300 ms request debounce:** debounces only the fetch while keeping the previous list visible until the next response arrives (no flicker).
- **Stale list handling:** a list belonging to an earlier query term becomes `inert` (dimmed, no active option), so Enter submits the typed text rather than an outdated option. The outer container stays outside `inert` and preserves focus on `mousedown` so clicks do not fall through to fields underneath.
- **Nickname matches:** render without bold highlighting because the query term does not appear in the displayed name.

### Native HTML choices

Uses `<search>`, `inert`, `enterkeyhint="search"`, native GET, and `type="reset"`. Avoids `<datalist>` (cannot show counts, bold matches, or empty states) and `type="search"` (clear button is non-standard, smaller than 44 px, and Escape clears the input instead of closing the dropdown).

## Results (`/hunters`)

### Filters and loading

- **Filter normalization:** all filter params flow through `lib/utils.ts` (`readFilters`, `huntersPath`, `withFilters`), which drops empty values sent by native GET, keeps the first of repeated keys, trims whitespace, and enforces a fixed parameter order.
- **Minimal parallel fetches:** requests `/characters` in parallel with only the catalog lists needed to label active select filters (one request when no select filter is active).
- **Not-found handling:** API `400` or an empty result calls `notFound()` → root `app/not-found.tsx` (shared with unknown URLs and unknown hunters; renders no filter chips). Once streaming starts, Next responds `200` + `noindex` and keeps the `"Resultados"` tab title (only unknown URLs show `"Não encontrado"`).
- **Defensive chips:** a filter chip whose ID is missing from its catalog list is omitted.
- **Back navigation:** uses `<Link href="/search">` so Next.js Activity restores the filled form (unlike `router.back()`, which would exit the site on a shared link).

### Cards and layout

- **Full-card stretched link:** each card is an `<article>` with a stretched link on the name (recipe in `docs/styling.md`) because `<details>` cannot sit inside `<a>`. Trade-off: card text cannot be selected with the mouse.
- **`prefetch={false}` on card links:** with query filters present, Next's intercepted-route prefetch predicts the wrong tree and triggers a full reload on click (4 API requests instead of 1).
- **Responsive grid:** `auto-fill` with a `22rem` minimum and `items-start` yields 3 columns at 1366 px and 2 at 1024 px with no extra breakpoint, letting an expanded card grow independently.
- **Affiliation display vs. filter:** by API design, the affiliation filter matches past memberships as well, whereas cards display active affiliations only (e.g., Hisoka matches Trupe Fantasma and displays Associação Hunter).
- **Keyboard-accessible chip strip:** `tabIndex={0}` on the chips list ensures WebKit includes the mobile horizontal scroll strip in the Tab order (trade-off: one extra desktop Tab stop to avoid client JS).

### Portraits and image settings

- **Oversized `sizes` (`240px` / `210px` vs. `132px` / `108px` column):** `object-cover` scales by height, so the widest portrait (Netero, 736 × 768) renders up to 231/205 px wide. Smaller `sizes` cause the browser to download and upscale a blurry file; recompute if a wider portrait is added.
- **Optimizer config (`next.config.ts`):** `images.qualities: [75, 85]` with portraits at `85` (line art blurs at 75; unlisted qualities silently fall back to the nearest listed value), and `imageSizes` includes `512` to keep 2× displays off the 640 px variant.

### Native HTML choices

Uses `<details>`/`<summary>` for affiliations (works pre-hydration), `<ul>` for chips and cards, and CSS `scroll-snap` for the mobile chips strip.

## Character sheet (`/hunters/[hunterId]`)

### Routing and data

- **Request deduplication:** `getCharacterSheet` is wrapped in `React.cache` because `AbortSignal.timeout` disables Next's automatic `fetch` memoization, allowing the page and `generateMetadata` to share one request.
- **Intercepted vs. direct route:** card clicks hit `hunters/@sheet/(.)[hunterId]` (fetches only the sheet, keeping results in `children`); reloads and direct links hit `hunters/[hunterId]/page.tsx` (renders `ResultsMain` and the modal in parallel, 2 requests). A plain parallel slot would fall back to `default.tsx`, which receives no `searchParams`.
- **Close behavior:** the intercepted route uses `close="back"` (`router.back()`); the full page uses `close="list"` (`router.replace('/hunters' + location.search)`) so closing a shared link stays on the site (trade-off: refetches the list after reload).
- **Scoped errors:** `SheetError` (`catchError`) keeps card-click API errors inside the modal while `sheetMetadata` returns `{}` on error. On reload with the API down, the background list fails to Next's error page.
- **Empty background list:** `/hunters/3?<filters with no results>` renders root not-found because `ResultsLoader` calls `notFound()`.

### Modal dialog lifecycle

- **Server-rendered open dialog:** renders `<dialog open>` as the veil itself with a transparent `::backdrop`, avoiding layout shift on modal promotion.
- **Scroll lock:** `body:has(dialog[open])` locks scrolling before hydration too (before `:modal` applies).
- **Promoting to modal:** `useLayoutEffect` removes `open` before calling `showModal()` (which throws `InvalidStateError` on an already-open dialog) and focuses `<dialog>` (`tabIndex={-1}`), preserving focus inside the modal when streaming swaps the loading state so the first Tab lands on the close button.
- **Closing via `close` event:** listens to `close` instead of `cancel` (Chrome skips `cancel` on a second Escape with no interaction in between). Cleanup removes the listener and calls `close()` while still in the DOM to restore focus to the card and clear `open` before Activity hides the route.
- **Strict Mode guard:** the `close` handler navigates only while `!dialog.open`. Because `close` fires asynchronously, Strict Mode's immediate cleanup/remount would otherwise deliver the cleanup's `close` event to the reopened dialog.
- **Veil click dismissal:** closes only when `pointerdown`, `pointerup`, and `click` all target `<dialog>` itself, preventing dragged text selections or canceled presses from closing the sheet.
- **Pre-hydration close:** on the initial hydration run only, an already-closed `<dialog>` navigates instead of reopening — handling a pre-hydration click on the native `<form method="dialog">` close button without breaking subsequent Activity re-entries.

### Layout and accessibility

- **Collision-free IDs:** `SheetTitle` reads `useId()` from `SheetDialog` context and section headings prefix IDs with `sheet-${id}`. Server `useId()` resets per RSC request, which would otherwise collide when opening a second sheet after a reload.
- **Single responsive DOM:** desktop uses a 3-column grid (`290px · 1fr · 340px`); mobile applies `contents` to the middle column to reorder portrait, status, and sections without duplicating markup.
- **Desktop scroll framing:** the card spans `h-full` of the veil (`100dvh − 64px`, `min-h-140`), so only the middle column scrolls above `min-h-140` and `SheetCard` preserves height across loading and error states.
- **Middle column:** marked as a `region` with `tabIndex={0}` (Safari does not make scroll containers keyboard-focusable), `dotted-scrollbar`, and `relative` (keeps `sr-only` absolute equipment headings inside the overflow clip so they do not make the veil scroll).
- **Desktop portrait `sizes` (`calc(96vh - 196px)`):** wider than the 340 px column because `object-cover` scales by height (`vh − 204px`, Netero's 0.96 ratio). Recompute if header height or paddings change.

### Native HTML choices

Uses `<dialog>` (`showModal()`), `<form method="dialog">`, `:modal`, `<meter>`, `<details>` (`Disclosure`), and `:has()`. Skips server `inert` (`showModal()` makes the page inert) and `closedby="any"` (reacts only to `::backdrop`, whereas `<dialog>` itself is the veil).

## Portraits (card and sheet)

### Source resolution and caching

- **Fallback chain:** `hasPortrait` → `/api/hunters/<id>/portrait`; else `public/characters/<slugify(fullName)>.jpg` when `existsSync` finds it from `process.cwd()` (Next must run from `frontend/`; static copies come from `assets/characters/`, with Netero cropped at the top); else unavailable state.
- **Server/client split:** `CharacterPortrait` (server) resolves the URL using `existsSync`; `PortraitImage` (client) manages frame, loading, image, and error states. `hasPortrait` arrives with card and sheet payloads so HTML never blocks on image lookups.
- **Restricted optimizer patterns:** `images.localPatterns` allows only `/characters/**` and `/api/hunters/*/portrait` with no query string.
- **Proxy headers and cache TTL:** the portrait route forwards Express status codes (`502` logged only on network failure) plus `Content-Type`, `Cache-Control` (1 day), and `nosniff` (omits `If-None-Match`). The Next image optimizer caches for `max(minimumCacheTTL 4h, max-age 1d)` with no manual invalidation: replacing a portrait under a reused ID (such as after a local DB rebuild) serves stale images for up to a day until `.next/cache/images` and browser caches are cleared. `next dev` serves `max-age=0`; test caching with `next start`.

### Loading and fallback states

- **Seamless skeleton:** `PortraitSkeleton` renders behind the image with `aria-busy` on the frame (matching `ResultsSkeleton`). The image renders immediately with no fade, and `onLoad` removes the skeleton so it does not show through transparent PNGs or WebPs.
- **Error / missing state:** renders `"Imagem indisponível"` over static `halftone` (`aria-hidden` on cards since the card already names the character; `role="img"` labeled `"<alt>: imagem indisponível"` on the sheet). `next/image` replays pre-hydration load/error events (`img.src = img.src`), avoiding browser broken-image icons.
- **State reset (`key={src}`):** prevents `PortraitImage` from retaining the previous character's state when switching sheets inside the modal.
- **Loading eagerness:** sheet portraits use `loading="eager"`, cards use `loading="lazy"`. Avoids deprecated `priority` and avoids `preload` (competes with page resources in `<head>`).

### Native HTML choices

Uses `loading="lazy"`/`"eager"`. Avoids relying on bare `alt` fallback (renders broken-image icon) and `<object>` (bypasses the image optimizer).

## Write access (`/login`, `/register`)

### Proxy and cookie

- **Backend as authority:** Express enforces Bearer `ADMIN_TOKEN`; Next only carries it in the `registrarToken` cookie (`httpOnly`, `SameSite=Lax`, 14-day TTL, `secure` in `production` only because Safari may reject Secure cookies over `http://localhost`).
- **GET-only proxy (`proxy.ts`):** on `GET`, `/register` without the cookie redirects to `/login`, and `/login` with the cookie redirects to `/register`. Skipping `POST` avoids interrupting registration Server Actions (which post to `/register`), letting a `401` trigger the inline token prompt without losing form data.
- **Presence check only:** `proxy.ts` does not call the API on visits or prefetches, keeping both routes static (reading `cookies()` in a page requires `<Suspense>` and redirects after streaming starts). A rotated token still opens `/register` and fails with `401` on submit.

### Token flow and form UX

- **Server Actions (`lib/access.ts`):** `authorize` validates against `GET /auth`, sets the cookie, and returns status (reused inline on `/register`); `signIn` calls `authorize` and redirects with `RedirectType.replace` so Back does not loop through `/login`. The cookie name lives in `lib/accessCookie.ts` (`'use server'` files export async functions only, and `proxy.ts` imports it too).
- **Safe failure handling:** a refused token never clears an existing cookie. Inputs outside the 64-hex format fail immediately without calling `fetch` (preventing pasted non-Latin1 characters like curly quotes from throwing in `fetch` and mimicking an API outage).
- **Accessible controls:** the token input is controlled so a refused token stays in the field after submission; new errors return focus to the input and render inside `role="alert"` (because disabling the submit button drops focus); the eye button keeps the static label `"Mostrar token"` and toggles `aria-pressed` (WAI-ARIA APG); `"Sair"` uses `<form action={signOut}>` so it works pre-hydration.

### Native HTML choices

Uses `required`, `type="password"`, `autocomplete="current-password"`, and `<form action>`. A custom reveal button is required because no browser-neutral reveal control exists.

## Registration (`/register`)

### Module layout

- **Components:** `frontend/components/register/`
- **Logic:** `lib/registerForm.ts` (initial values, payload serialization), `lib/registerFormSchema.ts` (zod schema), `lib/registerFormErrors.ts` (error mapping, field labels, sections), `lib/portraitFile.ts` (magic-byte check), and `lib/registration.ts` (Server Action).
- **Converter naming:** `<source>To<Target>` — `zodIssuesToFormikErrors`, `apiFieldErrorsToFormikErrors`, `formValuesToCharacterPayload`, `formikErrorsToSummaryItems`.

### Loading and header

- **Streamed catalog loading:** the page heading renders immediately; `RegisterFormLoader` fetches locations, affiliations, arcs, and Nen categories in parallel inside `<Suspense>` (`connection()` requires it under Cache Components); `error.tsx` offers `"Tentar novamente"`.
- **Static header link:** `"Cadastrar"` is `RegisterLink`, a client component reading `usePathname()` inside `<Suspense>` with a plain link fallback. The header never reads cookies (which would force every page dynamic) and handles `usePathname()` suspension on `/hunters/[hunterId]`.

### Validation and errors

- **Two-layer validation:** the browser validates every rule checkable without the database (required fields, lengths, aura cost 1–5, dates, duplicates, at most one `Principal`, `leftArc >= joinedArc` by `startChapter`, conjuring by a Nen ability, portrait file); the backend validates everything again and checks database state (`409` duplicate names, missing catalog IDs). Duplicating rules is intentional (`docs/diary.md`).
- **Unified messages:** client and server emit identical error copy (prototype copy where defined, backend copy otherwise).
- **Error visibility timing:** individual fields display errors after blur or after a submit attempt; the error summary (`role="alert"`, focused on submit, one link per field) and section badge counts appear only after a submit attempt.
- **Separate server-error state:** `400`/`409` `fields` from the API live outside Formik and merge at render time (Formik's `validate` replaces errors on every change, which would wipe a `409` on the first keystroke). Each server error clears when its field, ancestor, or child changes; removing a list item clears that list's server errors to prevent index shifting.
- **API-to-form error paths:** `nicknames.N` → `.name`; `nenCategories.*`, `arcIds.*`, and `categoryIds.M` → group path; `conjuredByIndex` → `conjuredBy`; `affiliations`, `abilities`, and `items` → section path; `data` → general notice.

### Formik and dynamic fields

- **One state update per user action:** use `setValues`, a single `setFieldValue` on the whole entry, `setFormikState` + `validateForm` (when removing an ability and shifting `touched`), or `setTouched(true, false)` before `setValue` (portrait). Calling two validating Formik helpers in one event validates stale previous-render values and overwrites the right result.
- **Numeric `auraCost` (`number | ''`):** Formik's `handleChange` coerces `type="number"` inputs to numbers (`''` when empty), so the schema validates numbers rather than strings.
- **Stable ability keys:** each ability carries a local `key`; conjured items store that key and convert it to `conjuredByIndex` only when serializing the payload. Removing an ability or unchecking `"É de Nen"` clears referencing items' `"Conjurado por"` with the neutral notice `"A habilidade escolhida saiu da lista"`. Unnamed abilities appear as `"Habilidade N (sem nome)"`.
- **Toggling `"É de Nen"`:** unchecking on an ability hides the Nen fields while retaining their state (omitted from the payload on submit) and disables/clears item `"Conjurado por"`.
- **Single `Principal` category:** checked Nen categories default to `Secundária`. Once one is `Principal`, the remaining categories disable the `Principal` option (linked to the header hint via `aria-describedby`, intentional deviation from the prototype; schema and backend still enforce the rule).

### Submission and portrait upload

- **Transition-wrapped Server Action:** submit runs `registerCharacter` inside `startTransition`, calls `unstable_rethrow` first in `catch`, and binds `"Enviando…"`, the status banner, and `<fieldset disabled>` to `isPending`. Because a redirecting Server Action rejects its client promise with a redirect error and Formik swallows `onSubmit` rejections, rethrowing inside a transition lets Next's redirect boundary handle navigation.
- **Trusted payload forwarding:** `registerCharacter` builds a fresh `FormData` with only `data` and `portrait`, returns `unauthorized` without calling the API if the cookie is absent, and on `201` runs `revalidatePath('/hunters')` + `redirect('/hunters/<id>')` outside `try`.
- **Inline re-authentication:** on `unauthorized`, the dark-tone `TokenField` renders inside the submit bar; submitting calls `authorize` first and then resubmits the preserved values and portrait.
- **Portrait verification and preview:** magic bytes (the 3 backend signatures) and the 2 MB limit are checked on file selection or drop; preview uses an `<img>` on a `blob:` URL revoked on change and unmount (`next/image` does not accept `blob:` URLs).

### Native HTML and library choices

Uses `noValidate` alongside `required`, `maxLength`, `type="date"`, `type="number"` (`min`/`max`/`step`), `accept`, `<fieldset disabled>`, `<fieldset>`/`<legend>`, and native `dragover`/`drop`. Skips browser validation bubbles (stop at the first field, cannot be styled), `react-dropzone` (trusts declared MIME types), and `file-type` (100+ formats unnecessary for 3 signatures).
