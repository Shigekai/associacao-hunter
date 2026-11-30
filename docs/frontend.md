# Frontend

Next.js only routes; every piece of data comes from the Express API.

## Data

| From | Through | Why |
|---|---|---|
| Server Components, Server Actions | `frontend/lib/api.ts` (`server-only`) | `API_URL` never reaches the browser |
| Client components, the image optimizer | Route handlers in `frontend/app/api/` (thin GET proxies to Express) | Same origin, no public API URL, no CORS |

- Every read calls `connection()` first: prerendering stops there, so the build never needs the API running.
- Requests time out after 60 s: Render's free tier holds the request while the service wakes up.
- Trailing slashes are stripped from `API_URL` (`/health` would become `//health`, which Express doesn't match).
- Route handler errors answer `502 { error }`; the cause is logged on the server.

## Search (`/search`)

| Behavior | Why |
|---|---|
| `<form action="/hunters" method="get">` with a `name` on each field | A click before hydration still searches through a native GET. Without any JS the form doesn't show: it streams inside `<Suspense>` |
| `autocomplete="off"` on the form | On a full reload the browser would restore the selects without Formik knowing, and the search would differ from the screen |
| The name combobox remounts (`key`) on submit and reset | Closes the list and cancels a pending request; Next keeps the page (Activity) when the user comes back, so the list must not stay open |
| Suggestions: 300 ms debounce on the request only; the previous list stays until the next answer | The field reacts at once and the list doesn't flicker |
| A list from an earlier term is `inert` (dimmed, no active option) | Enter and clicks can't pick a suggestion for a term the user already changed; Enter searches what was typed |
| The list's box stays outside `inert` and keeps focus on `mousedown` | `inert` ignores the pointer like `pointer-events: none`: clicks would fall through to the fields below |
| A match by nickname shows without bold | The term isn't in the displayed name |
| The license card has no `overflow-hidden` | It would clip the suggestions list |
| The `<Suspense>` fallback reserves the fields' height | The card doesn't jump when they arrive |

Native HTML considered: `<search>`, `inert`, `enterkeyhint="search"`, native GET and `type="reset"` are used. `<datalist>` can't show the prototype's count, bold match or empty message. `type="search"` has a native clear button only in Chrome and Safari, smaller than the 44 px target, and its Escape clears the field instead of closing the list.

## Results (`/hunters`)

| Behavior | Why |
|---|---|
| Filters go through `lib/utils.ts` (`readFilters`, `huntersPath`, `withFilters`) | One normalization: empty values (the native GET sends them) dropped, the first of a repeated key, trimmed, fixed order |
| `/characters` plus only the lists of the active select filters, in parallel | The chips need the filter names; without a select filter it is one request |
| API 400 or an empty list → `notFound()` → the root `app/not-found.tsx` | The not-found page gets no props, so it shows no chips. The same page answers unknown URLs and an unknown hunter. Once streaming has started, Next answers 200 + `noindex`, and the tab keeps the page title ("Resultados"); only an unknown URL shows "Não encontrado" (accepted) |
| A chip whose id is missing from its list is left out | Defensive: the list and the search can disagree |
| The card is an `<article>` with a stretched link on the name (recipe in `docs/styling.md`) | `<details>` can't sit inside `<a>`. The whole card opens the sheet; hovering anywhere underlines the name, and its text can't be selected with the mouse (accepted) |
| `prefetch={false}` on the card link | With filters in the URL, Next's intercepted-route prefetch predicts the wrong tree and falls back to a full reload on click (4 API requests instead of 1) |
| Grid `auto-fill` with a 22rem minimum, `items-start` | 3 columns at 1366 px and 2 at 1024 px with no new breakpoint; an open card grows alone |
| The affiliation filter finds past members; the card lists current affiliations only | API behavior (SPEC-02): Hisoka matches Trupe Fantasma and shows Associação Hunter (accepted) |
| Card portrait `sizes` is 240/210 px, wider than its 132/108 px column | `object-cover` scales by height, so the widest picture (Netero, 736 × 768) shows 231/205 px wide. A smaller `sizes` makes the browser fetch a smaller file and stretch it (blurry). Recompute it for a wider picture |
| `images.qualities: [75, 85]`, portraits at 85; `imageSizes` adds 512 | Line art blurs at 75. 512 keeps 2× screens off the 640 file. A `quality` missing from the list is served at the closest listed one, with no error: without 85, the portraits would quietly ship at 75 |
| The chips list has `tabIndex={0}` | WebKit leaves the mobile scroll strip out of the Tab order. On desktop, where the list wraps, it is one extra Tab stop (accepted: dropping it there needs client JS) |
| Back is a `<Link>` to `/search` | Activity restores the filled form (Next keeps up to 3 routes); `router.back()` would leave the site from a shared link |

Native HTML considered: `<details>`/`<summary>` for the affiliations (works before hydration), `<ul>` for the chips and the grid, CSS `scroll-snap` for the chips strip.

## Sheet (`/hunters/[hunterId]`)

| Behavior | Why |
|---|---|
| `React.cache` around `getCharacterSheet` | `AbortSignal.timeout` disables Next's `fetch` memoization; the page and `generateMetadata` share one request |
| Intercepted route `hunters/@sheet/(.)[hunterId]` on card click; `hunters/[hunterId]/page.tsx` on reload or direct link | A click fetches only the sheet and keeps the list in `children`; a reload renders `ResultsMain` + the modal in parallel (2 requests). A plain parallel slot would fall back to `default.tsx`, which gets no `searchParams` |
| `<dialog open>` on the server as the veil itself, `::backdrop` transparent | Renders in place before hydration and doesn't shift when promoted to modal |
| `useLayoutEffect` removes `open` before `showModal()`, then focuses the `<dialog>` (`tabIndex={-1}`) | `showModal()` throws `InvalidStateError` on an open `<dialog>`. Focusing the `<dialog>` keeps focus inside the modal when streaming replaces the loading placeholder's close button (otherwise focus drops to `body`); the first Tab lands on the close button |
| Listen to `close`, not `cancel`; cleanup removes the listener and calls `close()` | Without user interaction in between, Chrome skips `cancel` on a second Escape. Calling `close()` while the `<dialog>` is still in the DOM restores focus to the card and removes `open`, so Activity hiding the route doesn't leave the body scroll-locked |
| `close` navigates only while the `<dialog>` is closed (`!dialog.open`) | The browser fires `close` in a later task. Under Strict Mode (`next dev`) the effect runs, cleans up and runs again at once, so the cleanup's `close` event reached the reopened dialog's new listener and closed the sheet on every click |
| A click closes the sheet only when its `pointerdown`, `pointerup` and `click` all hit the `<dialog>` itself (the veil) | `showModal()` has no light dismiss. A press that starts or ends on the card fires `click` on the `<dialog>` (common ancestor): a selection dragged out of the card, or a press on the veil dragged onto the card to cancel it |
| Scroll lock is `body:has(dialog[open])` | Also covers the server-rendered `<dialog open>` before hydration, which isn't `:modal` yet |
| On hydration, a `<dialog>` already closed navigates instead of opening (first run only) | The X is a native `<form method="dialog">`: clicked before hydration, it closes the dialog with no listener yet. Later runs (Activity showing the route again) find it closed by the cleanup and reopen it |
| `close="back"` (`router.back()`) from the intercepted route; `close="list"` (`router.replace('/hunters' + location.search)`) from the full page | From a shared link, `back()` would leave the site. Closing after a reload fetches the list again because `children` changes page (accepted) |
| `SheetTitle` reads `useId()` from `SheetDialog` context; section headings prefix ids with `sheet-${id}` | Server `useId()` resets per RSC request: after a reload on one hunter, opening another in the intercepted slot would collide on heading and `aria-labelledby` ids |
| `SheetError` (`catchError`) inside the modal, and `sheetMetadata` returns `{}` on error | When the API fails on a card click, the error stays inside the modal over the results list instead of crashing the route (`generateMetadata` runs outside `SheetError`). On a reload with the API down, the list also fails and hits Next's default error page (accepted) |
| Single grid markup for desktop (`290px · 1fr · 340px`) and mobile (`contents` on the middle column) | Reorders portrait, status and sections without duplicating DOM |
| Desktop card: `h-full` of the veil (`100dvh − 64px`), `min-h-140`; the veil scrolls only below that | Prototype: header fixed, only the middle column scrolls. `SheetCard` carries the frame, so loading and error keep the sheet's height |
| Middle column: `region` with `tabIndex={0}`, `dotted-scrollbar`, `relative` | Safari doesn't make scroll containers focusable, so keyboard users couldn't scroll it. Without `relative`, the `sr-only` (absolute) equipment headers take the `<dialog>` as containing block, escape both `overflow` clips and make the veil scroll |
| Portrait `sizes` is `calc(96vh - 196px)` on desktop, wider than its 340 px column | `object-cover` scales by height (`vh − 204px`: veil padding, 100 px header, column padding), and the widest portrait (Netero, 0.96 ratio) renders that much wider. Recompute it if the header or the paddings change |
| `/hunters/3?<filters with no results>` hits the root not-found | `ResultsLoader` calls `notFound()` when the background list is empty (accepted) |

Native HTML considered: `<dialog>` with `showModal()`, `<form method="dialog">`, `:modal`, `<meter>`, `<details>` (`Disclosure`), `:has()`. Server `inert` is unnecessary once `showModal()` makes the page inert; `closedby="any"` is skipped: it only reacts to clicks on `::backdrop`, and the `<dialog>` is the veil itself, so nothing outside it can be clicked.

## Portrait (card and sheet)

| Behavior | Why |
|---|---|
| Source: `hasPortrait` → `/api/hunters/<id>/portrait`; else `public/characters/<slugify(full name)>.jpg` when `existsSync` finds it from `process.cwd()`; else no image at all | The database holds the portraits; the static files are the fallback. The server must run from `frontend/`. The static copies come from `assets/characters/`; Netero's is cropped (empty top) |
| `CharacterPortrait` (server) picks the source; `PortraitImage` (client) draws the frame, loading, image and unavailable states | `existsSync` needs the server, `onLoad`/`onError` the client. `hasPortrait` comes with the card and sheet data, so the HTML never waits for an image |
| `images.localPatterns` allows only `/characters/**` and `/api/hunters/*/portrait`, with no query string | Any other local URL would be fetched and resized on demand |
| The portrait route passes the backend status through (only a failed request answers `502`, logged) and forwards `Content-Type`, `Cache-Control` (1 day, set by Express) and `nosniff`, not `If-None-Match` | The optimizer calls the route, not the browser, and keeps its copy for the larger of `minimumCacheTTL` (4 h) and the route's `max-age`, with no way to invalidate it. A portrait replaced under the same id (a local database rebuilt) stays old for up to a day: in the optimizer until `.next/cache/images` is deleted, and in a browser that already fetched it, which `/_next/image` also tells to keep it a day. `next dev` answers `max-age=0`; check caching with `next start` |
| Loading: `PortraitSkeleton` under the image, `aria-busy` on the frame | The same frame as the `ResultsSkeleton` card, so the list skeleton turns into the card without the portrait changing look |
| The image appears at once; `onLoad` only removes the skeleton | A fade would start hidden and wait for hydration, and a cached image would fade for nothing. Left in place, the pulsing skeleton shows through a transparent PNG or WebP |
| Error or no source → "Imagem indisponível" over a static `halftone`; `aria-hidden` on the card, `role="img"` named "<alt>: imagem indisponível" on the sheet | The card already names the character. `next/image` replays a load or error from before hydration (`img.src = img.src`), so a broken image never stays on the browser's broken-image icon |
| `key` = source on `PortraitImage` | Moving between sheets inside the modal reuses the component, which would keep the previous character's state |
| Sheet `loading="eager"`, cards lazy | The sheet portrait is in view as soon as the modal opens. `priority` is deprecated in Next 16, and `preload` would put the image in `<head>`, competing with the page |

Native HTML considered: `loading="lazy"`/`"eager"` are used. `alt` alone on error leaves the browser's broken-image icon; `<object>` with fallback content skips the optimizer.

## Access (`/login`, `/register`)

The backend checks the write token (Bearer, `ADMIN_TOKEN`); the frontend only carries it in a cookie.

| Behavior | Why |
|---|---|
| `proxy.ts` on `/login` and `/register`, `GET` only: `/register` without the cookie → `/login`; `/login` with it → `/register` | A Server Action is a `POST` to the page's own route and runs through the proxy too: redirecting it would drop a filled registration form, which shows an inline token field on `401` instead. Both pages stay static: reading `cookies()` in the page needs `<Suspense>`, and its `redirect` lands after streaming starts |
| The proxy checks only that the cookie exists | No API call on every visit and prefetch. A cookie holding an old token (after `ADMIN_TOKEN` is rotated) opens `/register`; the first submit gets `401` |
| Cookie `registrarToken` holds the token: httpOnly, SameSite=Lax, 14 days, `secure` only when `NODE_ENV` is `production` | Page scripts can't read it. Safari may refuse a Secure cookie over `http://localhost`, so `next dev` sets it without Secure |
| `lib/access.ts`: `authorize` checks `GET /auth`, sets the cookie and returns the state; `signIn` calls it and redirects; the cookie name lives in `lib/accessCookie.ts` | The inline token field reuses `authorize` and stays on the page. A `'use server'` file exports only async functions, and the proxy needs the name too |
| `signIn` redirects with `RedirectType.replace` | A Server Action redirect pushes by default, so Back would return to `/login`, which then bounces to `/register` |
| A refused token touches no cookie; one outside the public format (64 hex) is refused without calling the API; a failed check asks to try again | A typo doesn't sign out a valid session. A pasted character above U+00FF (curly quotes, an ellipsis) makes `fetch` throw before sending, which would read as an API failure |
| The token input is controlled | React resets uncontrolled fields after a form action; the prototype keeps the refused token in the field |
| On a new error, focus returns to the input; the message has `role="alert"` | The submit button is disabled while pending, which drops its focus |
| The eye button keeps its label ("Mostrar token") and toggles `aria-pressed` | A toggle button whose label also changes announces two contradicting states (WAI-ARIA APG) |
| "Sair" is a `<form action={signOut}>` | Works before hydration |

Native HTML considered: `required`, `type="password"`, `autocomplete="current-password"` (a password manager can keep the token) and `<form action>` are used. No browser-neutral reveal control exists (only Edge's `::-ms-reveal`), hence the eye button.
