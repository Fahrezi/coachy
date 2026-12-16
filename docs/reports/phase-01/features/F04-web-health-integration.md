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
  the Home status block fits the existing page without horizontal overflow. ("Unchanged"
  means structure, labels, hrefs, route table, headings and layout; the primary nav's active
  state is changed deliberately by REQ-F04-10 below.)
- REQ-F04-10: **Nav active state reflects the page actually rendered** (carries
  `docs/reports/backlog.md` `B-01-06` / F03 defect `D-01-F03-1`). The primary nav marks
  `aria-current="page"` (and the active styling) on exactly the link matching the rendered
  page, and on **no** link when `Not found` is rendered:
  - `/`, `/plan`, `/reviews`, `/settings` → matching link current (unchanged).
  - `/plan/`, `/reviews/`, `/settings/` (trailing slash) → the page still renders **and** the
    matching link stays current (unchanged from F03; a bare `end` on all four links would
    drop this highlight, so it is required here).
  - `/PLAN` and other case variants that render a page → matching link stays current
    (unchanged from F03).
  - `/nope`, `/nope/deeper`, `/plan/extra`, `/plan/deep/nested` and any other path that
    renders `Not found` → **no** link carries `aria-current="page"` and no link carries the
    active class.
  - Implementation is the developer's choice (`NavLink` with `end`, or `Link` + an explicit
    active computation from `useLocation()` on a trailing-slash-normalized, lowercased
    pathname). The F03 nav contract must still hold: exactly four entries, labels
    `Home`/`Plan`/`Reviews`/`Settings`, hrefs `/`, `/plan`, `/reviews`, `/settings`, inside
    one `<nav aria-label="Primary">`, `<main>` wrapping the page, active styling
    (`bg-slate-900 text-white`) on the active link only. Do not change the route table, the
    page headings, the `<h1>` count, or the 375 px classes.

## Scope In
- `apps/web/src/api/health.ts`, `apps/web/src/api/health.test.ts`,
  `apps/web/src/routes/HomePage.tsx` (and its test), `apps/web/vite.config.ts` proxy entry,
  `apps/web/package.json` dependency.
- `apps/web/src/components/AppShell.tsx` (+ its colocated test, and `apps/web/src/App.test.tsx`
  if a case needs adding) for the REQ-F04-10 nav active-state fix carried from the F03 gate
  (`B-01-06` / `D-01-F03-1`). Nothing else in `apps/web/src`.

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
- `apps/web/src/components/AppShell.tsx` (REQ-F04-10 only)
- `apps/web/src/components/AppShell.test.tsx`, `apps/web/src/App.test.tsx` (REQ-F04-10 only)
- `apps/web/src/routes/HomePage.test.tsx` (colocated Home test)
- `apps/web/src/source-scan.test.ts` (**PM post-gate addition** for `D-01-F04-1`; scoping only
  — see "PM Post-Gate Update" below)
- `apps/web/vite.config.ts`
- `apps/web/package.json`
- `pnpm-lock.yaml`

Not allowed: `apps/web/src/routes/{PlanPage,ReviewsPage,SettingsPage,NotFoundPage}.tsx`,
`apps/web/src/App.tsx`'s route table, `apps/web/index.html`, `apps/web/tsconfig.json`,
`vitest.config.ts`, root `package.json` (unless the developer stops and reports a concrete
blocker), `tests/**` (QA-owned), any dependency outside DR-06 + DR-09.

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
| AC-F04-12 | REQ-F04-10 nav active state: canonical routes and their trailing-slash/case variants mark exactly the matching link `aria-current="page"`; every path that renders `Not found` (incl. `/plan/extra`, `/plan/deep/nested`, `/nope`, `/nope/deeper`) leaves **no** link current and no link with the active class | developer colocated tests + QA `node --test --test-concurrency=1 tests/f03/*.test.mjs` **72/72** and `tests/f04/*.test.mjs` |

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
- nav active state (REQ-F04-10): the four canonical routes, `/plan/` `/reviews/` `/settings/`,
  `/PLAN`, and the not-found paths `/nope`, `/nope/deeper`, `/plan/extra`,
  `/plan/deep/nested`; active styling (`bg-slate-900 text-white`) on the active link only.

## Risks / Notes
- `wrangler dev` must run for the manual browser check (`pnpm dev` runs both dev servers).
  If port 8787 is busy, use `pnpm dev:api` alone and report; do not change the contract port.
- Fake-timer tests must not leave pending timers; clear the timeout in all paths.
- `AbortSignal.timeout` may be unavailable in jsdom; use `AbortController` + `setTimeout` as
  required by REQ-F04-3.
- The Vite dev proxy is dev-only; production same-origin routing is out of scope for Phase 1.
- REQ-F04-10 touches F03-owned markup: keep the change minimal, keep every existing F03
  colocated test passing (do not edit or skip them to suit the change; `apps/web` F03 tests
  must stay 35/35 unless a case is genuinely added), and report the chosen active-state
  mechanism in the dev report.

## PM Addendum — F03 gate carry-over (D-01-F03-1 -> REQ-F04-10)

Added by PM at the F03 gate (`docs/reports/phase-01/features/F03-web-app-shell-gate.md`).

Why here: F03 was **ACCEPTED** with QA verdict PASS WITH NOTES (0 blocker, 0 major, 2 minor).
The one minor with a code consequence is `D-01-F03-1` — the primary nav sets `end` only on
`/`, so react-router's prefix rule marks the `Plan` link `aria-current="page"` on
`/plan/extra` where the tree renders `Not found` (QA `tests/f03/routes.test.mjs` fails 3/3 on
that assertion). Because F04 already edits `apps/web/src`, the fix is folded into this card
instead of spending a rework loop on F03 (`docs/workflow/WORKFLOW.md` §2d sends minors to the
backlog). Tracked as `docs/reports/backlog.md` `B-01-06`.

Definition of done for the carry-over (all required, not negotiable):
1. REQ-F04-10 / AC-F04-12 behavior holds for canonical, trailing-slash, case-variant, and
   not-found paths as listed in REQ-F04-10.
2. `node --test --test-concurrency=1 tests/f03/*.test.mjs` -> **72/72** (QA re-runs the full
   F03 suite in F04 verification; the previously failing assertion is expected to flip to
   PASS with **no** edit to it).
3. `pnpm test` from the root still passes with the F03 colocated web tests intact; the F03 nav
   contract (4 entries, labels, hrefs, `<nav aria-label="Primary">`, `<main>`, 44 px tap
   targets, 375 px classes) is unchanged.
4. No change to the route table (`/`, `/plan`, `/reviews`, `/settings`, `*`), page headings,
   or `NotFoundPage` text.

If the developer finds that satisfying both the trailing-slash highlight and the "no current
link on Not found" rule requires touching `apps/web/src/App.tsx`'s route table or the page
files, stop and report to PM instead of widening scope. (Reference for the mechanism:
`react-router@7.18.7` `NavLink` computes `isActive = locationPathname === toPathname ||
(!end && locationPathname.startsWith(toPathname) && locationPathname.charAt(endSlashPosition)
=== "/")`, so `end` alone matches only the exact pathname and would drop the `/plan/`
highlight.)

## PM Post-Gate Update — F04 ACCEPTED (`D-01-F04-1` -> backlog `B-01-08`)

Added by PM at the F04 gate (`docs/reports/phase-01/features/F04-web-health-integration-gate.md`).

The developer edited `apps/web/src/source-scan.test.ts` (F03 colocated scan, not named in the
original Allowed Files) because that scan forbade `fetch(` in **every** `apps/web/src` file
while `REQ-F04-1` / `REQ-F04-2` require a `fetch`-based client. The edit re-scoped one
assertion (identical regex, `./api/health.ts` the only exempt file) and **added** a pinning
assertion (single `fetch(` call site, no other transport, endpoint literal present); it
deleted nothing and lowered no assertion. QA verified this by diff and filed it as minor
`D-01-F04-1`; the dev report disclosed it (Assumptions 1 / Known Gaps 1).

PM decision at the gate: **accepted as a test-scope scoping adaptation, no rework loop**
(same class as `B-01-07` for `tests/f01` and the F02 adaptation). Consequences for the
record:
- `apps/web/src/source-scan.test.ts` is added to this card's Allowed Files (this section);
  the omission from the original card was a PM card defect, not a developer defect.
- Standing rule **DR-10** (`docs/reports/decisions.md`): a feature card whose requirement
  deliberately introduces a capability covered by the colocated web source scan must either
  list that scan file in Allowed Files (scoping-only, no assertion deleted or lowered, plus a
  new assertion that pins the new capability) or the developer stops and reports instead of
  widening scope.
- The F06 card is pre-authorized accordingly (its dev-only `localStorage` marker collides
  with the scan's storage rule).
- Accepted as-is, recorded as observations only: the health client does not check
  `content-type` (`B-01-09`) and the bundle grew after adding full `zod` (`B-01-10`).
