# F04 — Web calls `/api/health`: zod client, dev proxy, Home status

## Goal
Connect the shell to the Worker: a small same-origin client in `apps/web/src/api/health.ts`
that fetches `/api/health`, validates the response with zod, enforces a 5 s timeout, never
throws and never logs; a Vite dev proxy for `/api`; and Home page states for loading, ok, and
error so the health result is visible in the browser.

## Spec References
- `COACH_APP_BUILD_PLAN_V2.md` "Phase 0: Scaffold" prompt ("a web page that calls it") and
  acceptance ("health result visible in the browser").
- `AGENTS.md`: validate all external input with zod; never log request bodies, tokens,
  emails, notes, or health data.
- `docs/reports/decisions.md` DR-06 (allowlist includes `zod`).
- `docs/reports/phase-01/plan.md` §Health client contract and §API contract.

## Requirements
- REQ-F04-1: `apps/web/src/api/health.ts` exports `HEALTH_ENDPOINT = '/api/health'`,
  `healthResponseSchema` (zod object `{ status: z.literal('ok'), service: z.string() }` with
  no passthrough fields), the `HealthResult` union type from the plan, and
  `fetchHealth(options?: { signal?: AbortSignal }): Promise<HealthResult>`.
- REQ-F04-2: `fetchHealth` never throws. Mapping: non-2xx → `{ state: 'error', reason: 'bad-status' }`;
  rejected fetch → `'network'`; non-JSON or schema mismatch → `'invalid-response'`; its own
  5000 ms timeout firing → `'timeout'`. A caller-supplied abort signal aborts the request and
  the call resolves to `{ state: 'error', reason: 'network' }` without an unhandled rejection.
- REQ-F04-3: The 5000 ms timeout is a named exported constant (`HEALTH_TIMEOUT_MS = 5000`)
  implemented with `AbortController` + a timer that is always cleared.
- REQ-F04-4: No `console.*` calls anywhere in the health client or Home page; the response
  body is never logged.
- REQ-F04-5: `apps/web/src/routes/HomePage.tsx` calls `fetchHealth` on mount, aborts on
  unmount, and renders: `Checking API…` while pending; `API: ok` plus the `service` value
  when ok; `API: unreachable (<reason>)` when error. All dynamic text is rendered as React
  text (no `dangerouslySetInnerHTML`).
- REQ-F04-6: `apps/web/vite.config.ts` sets
  `server.proxy['/api'] = { target: 'http://127.0.0.1:8787', changeOrigin: false }`.
- REQ-F04-7: `zod` is added to `apps/web` dependencies (DR-06 allowlist); no other new
  dependency, no TanStack Query.
- REQ-F04-8: No other network call is made by the app (no analytics, no fonts, no other
  endpoints), and `Api: unreachable (<reason>)` text contains only the four contract reason
  codes, never raw error messages or response bodies.
- REQ-F04-9: The existing shell (nav, routes, headings) and the 375 px layout are unchanged;
  the Home status block fits the existing page without horizontal overflow.

## Scope In
- `apps/web/src/api/health.ts`, `apps/web/src/api/health.test.ts`,
  `apps/web/src/routes/HomePage.tsx` (and its test), `apps/web/vite.config.ts` proxy entry,
  `apps/web/package.json` dependency.

## Scope Out
- PWA manifest/service worker changes (F05).
- Demo stub (F06).
- Any server change; the API contract is fixed by F02.
- Retries, caching, polling, or a query library.
- Live network assertion in unit tests (fetch is mocked; the browser check is manual).

## Interface Contract
```ts
// apps/web/src/api/health.ts
export const HEALTH_ENDPOINT = '/api/health';
export const HEALTH_TIMEOUT_MS = 5000;
export const healthResponseSchema: z.ZodType<{ status: 'ok'; service: string }>;
export type HealthResult =
  | { state: 'ok'; service: string }
  | { state: 'error'; reason: 'timeout' | 'network' | 'bad-status' | 'invalid-response' };
export function fetchHealth(options?: { signal?: AbortSignal }): Promise<HealthResult>;
```
- Home page rendered strings: `Checking API…`, `API: ok`, `API: unreachable (timeout)`,
  `API: unreachable (network)`, `API: unreachable (bad-status)`,
  `API: unreachable (invalid-response)`.
- Vite proxy target `http://127.0.0.1:8787` for `/api`.

## Allowed Files
- `apps/web/src/api/**`
- `apps/web/src/routes/HomePage.tsx`
- `apps/web/vite.config.ts`
- `apps/web/package.json`
- `pnpm-lock.yaml`

## Acceptance Criteria
| Id | Criterion | Planned test |
|---|---|---|
| AC-F04-1 | Valid `{ status: 'ok', service: 'coach-api' }` response renders `API: ok` and `coach-api` | Vitest + jsdom with mocked `fetch` |
| AC-F04-2 | Pending state renders `Checking API…` before the promise resolves | Vitest with a deferred mock promise |
| AC-F04-3 | Non-2xx (500) renders `API: unreachable (bad-status)` | mocked `fetch` |
| AC-F04-4 | Rejected `fetch` (offline) renders `API: unreachable (network)` | mocked `fetch` reject |
| AC-F04-5 | Timeout after 5000 ms (fake timers) renders `API: unreachable (timeout)` and `fetchHealth` resolves (never rejects) | Vitest fake timers |
| AC-F04-6 | Malformed JSON and schema mismatch (missing `service`, wrong `status`, extra field) render `API: unreachable (invalid-response)` | mocked `fetch` variants |
| AC-F04-7 | A `<script>` payload inside `service` renders as literal text, not HTML | Vitest DOM assertion (no injected element) |
| AC-F04-8 | No `console.*` output during fetch and render; no response body in any rendered text | console spy + text assertions |
| AC-F04-9 | `vite.config.ts` proxy entry for `/api` targets `http://127.0.0.1:8787` | Vitest importing `vite.config.ts` (or QA config assertion) |
| AC-F04-10 | Unmount aborts the in-flight request (no state update after unmount, no timer leak) | Vitest unmount + fake-timer assertion |
| AC-F04-11 | `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` pass from the root | commands |

## Required Test Coverage
- happy path: 200 + valid body → ok state with `service` shown.
- boundaries: empty string `service` renders `API: ok` with no visible value; extra unknown
  field in the payload is rejected (schema without passthrough); exactly-5000 ms boundary uses
  fake timers.
- invalid input: non-JSON body, wrong `status` literal, missing `service`, HTML/script
  payload in `service`.
- failure modes: HTTP 500/503, `fetch` rejection (offline), timeout, caller abort, unmount
  during request; response body and raw error text never surfaced or logged.
- security/XSS: `<script>` and `<img onerror=...>` payloads in `service` render as text; no
  `dangerouslySetInnerHTML`; error text limited to the four reason codes.
- offline / 375 px: offline produces the `network` error state rather than a blank page; the
  status block is fluid and adds no fixed widths (structural assertion, 375 px unchanged).
- privacy invariants: only same-origin `/api/health` is requested; no request body is sent;
  no localStorage/sessionStorage writes; no console output.

## Risks / Notes
- `wrangler dev` must run for the manual browser check (`pnpm dev` runs both dev servers).
  If port 8787 is busy, use `pnpm dev:api` alone and report; do not change the contract port.
- Fake-timer tests must not leave pending timers; clear the timeout in all paths.
- `AbortSignal.timeout` may be unavailable in jsdom; use `AbortController` + `setTimeout` as
  required by REQ-F04-3.
- The Vite dev proxy is dev-only; production same-origin routing is out of scope for Phase 1.
