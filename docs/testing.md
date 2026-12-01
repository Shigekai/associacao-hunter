# Testing

- **Test behavior, not style.** Assert what the user sees and what the code returns, never CSS or class names.
- **One behavior, one place.** Test a behavior in the component that owns it. A component that reuses another doesn't retest it.
- **Reusable mocks, central folder.** One per package: `frontend/test/mocks/`, `backend/test/mocks/` (created with the first test). No ad-hoc mocks inside test files when a shared one fits.

## Backend

| Case | How |
|---|---|
| A test that writes to the database | Run it inside a transaction rolled back at the end (`inRolledBackTransaction()`, `backend/test/mocks/database.ts`): test files run in parallel on one database, and other tests assert exact character lists. It routes both `pool.query` and `pool.connect()` through the test's client, one query at a time (`pg` deprecates overlapping queries on one client), translating app `BEGIN`/`COMMIT`/`ROLLBACK` into `SAVEPOINT`/`RELEASE SAVEPOINT`/`ROLLBACK TO SAVEPOINT`. App transactions stay isolated and roll back cleanly without aborting the outer test transaction (`25P02`) |
| Multipart upload (`POST /characters`) | Use Supertest `.field('data', JSON.stringify(...))` and `.attach('portrait', buffer, { filename, contentType })`. Portrait format validation inspects magic bytes, ignoring the declared MIME type and extension |
| Deleting a character | Insert a throwaway one: `abilities.owner_id` and `items.owner_id` have no cascade, so deleting a seeded character fails |
| An environment variable read at import (`src/config.ts`) | `vi.stubEnv`, `vi.resetModules()`, then a dynamic `import`. `dotenv` is an external dependency, so `resetModules()` doesn't run it again: the stub is all `config.ts` sees. The fixed `ADMIN_TOKEN` of every test lives in `test.env` (`vitest.config.ts`) |

## Frontend

| Case | How |
|---|---|
| Async Server Component | Vitest can't render it: `await` it as a function, then `render` the result |
| Fake timers (debounce) | Use `fireEvent`, not user-event: Testing Library's async wrapper waits on a `setTimeout` that only Jest's fake timers advance, so user-event hangs under Vitest's |
| Request order or abort | `mockFetchQueue()`: each request waits until the test answers it, and aborting rejects it like the real `fetch` |
| `useRouter` | `mockRouter()`, with `vi.mock('next/navigation')` in the test file |
| `notFound()` | `mockNotFound()`, with `vi.mock('next/navigation')`: the automock returns, so the component would keep rendering. Assert `rejects.toBe(notFoundError)` |
| `redirect()` in a Server Action | `mockRedirect()`, with `vi.mock('next/navigation')`, for the same reason. Assert `rejects.toBe(redirectError)` |
| `cookies()` | `mockCookies()`, with `vi.mock('next/headers')`: returns the store with `get`/`has`/`set`/`delete` spies |
| Form bound to a Server Action (`useActionState`) | `vi.mock` the actions module and resolve the action with the next state; a promise the test resolves later holds the pending state |
| `proxy.ts` | `// @vitest-environment node`; call `proxy(new NextRequest(...))` and read the result with `getRedirectUrl`, the matcher with `unstable_doesMiddlewareMatch` (`next/experimental/testing/server`) |
| `<dialog>` (`showModal` / `close`) | `mockDialog()` (`frontend/test/mocks/dialog.ts`): jsdom 30 doesn't implement either method |
| `next/image` load or error | `fireEvent.load` / `fireEvent.error` on the `<img>`. `onLoad` runs after a promise inside `next/image`, so `waitFor` its effect |
| `React.cache` | No-op outside the `react-server` build condition; verify deduplication end-to-end against the backend |
| `<search>` landmark | Testing Library's `aria-query` doesn't map it to the `search` role yet: reach the form through its submit button |
| File upload checked by signature | `new File([new Uint8Array(signatureBytes)], name, { type })`. user-event's `upload` drops files outside `accept`, so give an accepted `type` even to a disguised file |
| `URL.createObjectURL` (upload preview) | jsdom lacks it: `vi.stubGlobal('URL', { ...URL, createObjectURL, revokeObjectURL })` |
| Server Action called from a client handler (not `useActionState`) | `vi.mock` the actions module and resolve each call with a result. Hold the pending state with a deferred promise and settle it before the test ends: an async transition that never settles stays entangled with later ones, and `isPending` never turns false in the next tests |
| `<fieldset disabled>` | Assert the fieldset's `disabled`: a descendant's `disabled` property reflects only its own attribute |
| Native behavior jsdom lacks (`inert`, form restore) | Check it in a real browser (Playwright, Chrome and WebKit) |
