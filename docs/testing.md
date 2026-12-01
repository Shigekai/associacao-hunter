# Testing

## Principles

- **Test behavior, not style:** assert rendered output, user interactions, and return values — never CSS rules or class names.
- **One behavior, one place:** test a behavior in the component or module that owns it; callers that reuse it do not retest it.
- **Centralized mocks:** put shared helpers in `backend/test/mocks/` and `frontend/test/mocks/`. Reuse them instead of duplicating ad-hoc mocks across test files.

## Backend

- **Database writes (`inRolledBackTransaction()`):** wrap write tests with `backend/test/mocks/database.ts`. Test files run in parallel against one database and read tests assert exact seeded lists. The helper routes `pool.query` and `pool.connect()` through one test client (serialized, since `pg` deprecates overlapping queries on a single client) and translates `BEGIN`/`COMMIT`/`ROLLBACK` into `SAVEPOINT` statements so app transactions stay isolated without aborting the outer rollback (`25P02`).
- **Multipart uploads (`POST /characters`):** use Supertest `.field('data', JSON.stringify(...))` and `.attach('portrait', buffer, { filename, contentType })`. Format validation inspects magic bytes, ignoring declared MIME type and filename extension.
- **Character deletion tests:** insert a throwaway character first. `abilities.owner_id` and `items.owner_id` use `NO ACTION`, so deleting a seeded character fails.
- **Import-time env vars (`src/config.ts`):** use `vi.stubEnv`, `vi.resetModules()`, then dynamic `import`. Because `dotenv` is an external dependency, `resetModules()` does not re-run it and `config.ts` sees only the stubbed values. The shared test `ADMIN_TOKEN` lives in `test.env` (`vitest.config.ts`).

## Frontend

### Next.js and routing

| Case | Approach |
|---|---|
| Async Server Component | `await` it as a function, then `render` the returned JSX |
| `useRouter` | `mockRouter()` with `vi.mock('next/navigation')` |
| `notFound()` | `mockNotFound()` with `vi.mock('next/navigation')` (automock returns instead of throwing); assert `rejects.toBe(notFoundError)` |
| `redirect()` in a Server Action | `mockRedirect()` with `vi.mock('next/navigation')`; assert `rejects.toBe(redirectError)` |
| `cookies()` | `mockCookies()` with `vi.mock('next/headers')` (provides `get`/`has`/`set`/`delete` spies) |
| `proxy.ts` | Add `// @vitest-environment node`; call `proxy(new NextRequest(...))` and inspect via `getRedirectUrl` and `unstable_doesMiddlewareMatch` (`next/experimental/testing/server`) |
| `React.cache` | No-op outside the `react-server` build condition; verify deduplication end-to-end against the backend |

### Forms, uploads, and actions

| Case | Approach |
|---|---|
| Action bound via `useActionState` | `vi.mock` the actions module and resolve with the next state; hold pending state with a deferred promise |
| Action called from a client handler | Same mock pattern, but always settle deferred promises before the test ends — an unsettled async transition leaks `isPending` into later tests |
| Request ordering or abort | `mockFetchQueue()`: each request waits for manual resolution and respects `AbortSignal` |
| File upload checked by magic bytes | Build `new File([new Uint8Array(signatureBytes)], name, { type })`. `userEvent.upload` skips files outside `accept`, so give disguised files an accepted `type` |
| Upload preview (`URL.createObjectURL`) | Missing in jsdom: `vi.stubGlobal('URL', { ...URL, createObjectURL, revokeObjectURL })` |
| `<fieldset disabled>` | Assert `disabled` on the `<fieldset>` itself; descendant elements only reflect their own attribute |

### Browser and DOM quirks

| Case | Approach |
|---|---|
| Fake timers (debounce) | Use `fireEvent` instead of `userEvent`: Testing Library's async wrapper hangs under Vitest fake timers |
| `<dialog>` (`showModal` / `close`) | `mockDialog()` (`frontend/test/mocks/dialog.ts`); jsdom 30 does not implement either method |
| `next/image` load / error | `fireEvent.load` / `fireEvent.error` on `<img>`; `waitFor` effects because `onLoad` settles after an internal promise |
| `<search>` landmark | Testing Library's `aria-query` does not map it to the `search` role yet; query the form via its submit button |
| Features missing in jsdom (`inert`, form restore) | Verify in real browsers via Playwright (Chrome and WebKit) |
