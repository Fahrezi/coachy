# F04 Test Report

## Scope
F04 — Web calls `/api/health`: zod client, dev proxy, Home status, plus the PM addendum
**REQ-F04-10 / AC-F04-12** (nav active state, backlog `B-01-06` / F03 defect `D-01-F03-1`).
Verified independently against `docs/reports/phase-01/features/F04-web-health-integration.md`
(REQ-F04-1..10, AC-F04-1..12), `docs/reports/phase-01/plan.md` §Health client contract,
§Web contract, §API contract, and `AGENTS.md`.

QA-owned carryovers closed in this pass: `B-01-06` (F03 nav active state) and `B-01-07`
(`tests/f01` DR-06 → DR-09 allowlist adaptation), plus the F04 point-in-time adaptations of
`tests/f03` that the F03 gate anticipated.

## Environment
- clean clone: **yes** — `git clone /Users/user/Documents/Latihan/coachy <scratch>/clone-f03`
  (clone of committed `phase-01-scaffold` HEAD, `git status --short` empty before and after
  `pnpm install --frozen-lockfile`).
- branch/commit: `phase-01-scaffold` @ `3d9e26a` (`phase-01: web app shell [F03]`).
- **F04 is uncommitted** in this working tree (HEAD is still the F03 commit). All F04 evidence is
  therefore split:
  - *committed baseline* = the fresh clone at `3d9e26a` (built from committed files only),
  - *F04 working tree* = the clone's tree **plus** the uncommitted F04 feature
    (`apps/web/src/api/`, `HomePage.tsx`, `AppShell.tsx`, `vite.config.ts`, `package.json`,
    `pnpm-lock.yaml`, dev tests) **plus** QA's uncommitted `tests/f01`, `tests/f03`, `tests/f04`
    changes. F04 cannot be evidenced from a clone until the orchestrator commits it.
- toolchain: Node v22.19.0, pnpm 10.18.0, macOS.
- QA wrote `tests/f04/**` from the card and plan **before** reading
  `apps/web/src/api/health.ts` / `HomePage.tsx` / `AppShell.tsx` (first run was 117 tests:
  114 pass / 3 fail — all 3 were defects in QA's own assertions, fixed without touching any
  production file; the implementation passed every behavioural check from the first run).

## Acceptance Evidence

| Criterion | Test or command | Result | Evidence |
|---|---|---|---|
| AC-F04-1 valid `{status:'ok',service:'coach-api'}` renders `API: ok` + `coach-api` | `tests/f04/home-page.test.mjs` (REQ-F04-5 Home ok state) + `tests/f04/health-client.test.mjs` | PASS | rendered `<main>` text ends `…yet.API: ok coach-api`; client result deep-equals `{state:'ok',service:'coach-api'}` |
| AC-F04-2 pending renders `Checking API…` | `tests/f04/home-page.test.mjs` (deferred/never-settling fetch) | PASS | pending snapshot contains `Checking API…` (U+2026) with no `API: ok` / `unreachable` |
| AC-F04-3 non-2xx renders `API: unreachable (bad-status)` | `tests/f04/home-page.test.mjs`, `tests/f04/health-client.test.mjs` | PASS | 500 and 503 → `(bad-status)`; 503/404/401/302 client-side → `bad-status`; `SENTINEL_RESPONSE_BODY` absent from both result and page |
| AC-F04-4 rejected fetch renders `API: unreachable (network)` | `tests/f04/home-page.test.mjs`, `tests/f04/health-client.test.mjs` | PASS | reject → `(network)`; `TypeError`/string/undefined rejections and a synchronous `fetch` throw all settle to `network`, never throw; `SENTINEL_ERROR_MESSAGE` never rendered |
| AC-F04-5 5000 ms timeout renders `(timeout)`, resolves, never rejects | `tests/f04/health-client.test.mjs` (REQ-F04-3 timeout), `tests/f04/home-page.test.mjs` | PASS | controlled clock: one timer created with delay **exactly 5000**, request signal aborted, result `{state:'error',reason:'timeout'}`, no rejection; Home renders `API: unreachable (timeout)`; reason independent of the abort error name (`SENTINEL_ABORTED_BY_CLIENT` not surfaced) |
| AC-F04-6 malformed JSON / schema mismatch renders `(invalid-response)` | `tests/f04/health-schema.test.mjs`, `tests/f04/health-client.test.mjs`, `tests/f04/home-page.test.mjs` | PASS | schema rejects missing `service`, non-string `service`, `status` other than literal `'ok'`, **extra fields (strict, no passthrough)**, `__proto__` extra key, non-objects; client maps them + non-JSON/empty/`204` bodies to `invalid-response`; Home renders `API: unreachable (invalid-response)` for missing-service, extra-field and HTML-body payloads |
| AC-F04-7 `<script>` payload in `service` renders as literal text | `tests/f04/home-page.test.mjs` (XSS block) | PASS | `<script>alert(1)</script>`, `<img src=x onerror=alert(1)>`, `" onmouseover="alert(1)" data-x="` all appear verbatim in `textContent`; 0 `script`/`img`/`iframe`/`object`/`embed` elements, 0 inline handler attributes, no `<script`/`<img` in `main` innerHTML |
| AC-F04-8 no `console.*`; no response body in rendered text | `tests/f04/health-client.test.mjs` (REQ-F04-4), `tests/f04/home-page.test.mjs`, `tests/f04/source-guards.test.mjs` | PASS | console spies over 28 client scenarios + 15 Home scenarios + 16 nav renders: `[]`; source scan: no `console.` anywhere in `apps/web/src`; no `SENTINEL_*`, `Failed to fetch`, `Unexpected token`, `<!doctype`, `<html`, `{"error"`, `Service Unavailable` in any rendered text; rendered reason parenthetical always one of the four codes |
| AC-F04-9 `vite.config.ts` proxy `/api` → `http://127.0.0.1:8787` | `tests/f04/config-proxy.test.mjs` (Vite `loadConfigFromFile`, dev/serve) | PASS | `server.proxy` keys exactly `['/api']`; `target === 'http://127.0.0.1:8787'`, `changeOrigin === false`; no `rewrite`/`bypass`/`router`/`configure`/`ws`/`headers`; target is a literal (no `process.env`/`import.meta.env` in the config); React + Tailwind plugins still registered |
| AC-F04-10 unmount aborts in-flight request, no post-unmount state, no timer leak | `tests/f04/home-page.test.mjs` (REQ-F04-5 unmount) | PASS | on unmount while pending: `fetch` call carries a signal and `signal.aborted === true`; `timers.leaked === 0` (created 1, cleared 1); no console output, no unhandled rejection; every settled scenario also leaks 0 timers |
| AC-F04-11 `pnpm lint` / `typecheck` / `test` / `build` pass from the root | commands below | PASS | root `pnpm lint` exit 0; `pnpm typecheck` exit 0 with **8** `typecheck: Done`; `pnpm test` **17 files / 156 tests** passed; `NODE_ENV=production pnpm test` 17/156; `pnpm format:check` `All matched files use Prettier code style!`; `pnpm build` exit 0; `pnpm install --frozen-lockfile` exit 0 |
| AC-F04-12 REQ-F04-10 nav active state | `tests/f04/nav-active.test.mjs` (16 paths), `tests/f03/*.test.mjs` | PASS | see the nav matrix below; `tests/f04` 119/119; `tests/f03` **75/75** with the previously red `B-01-06` assertion now green **unedited** |

### REQ-level evidence

| Req | Evidence |
|---|---|
| REQ-F04-1 exports | `HEALTH_ENDPOINT === '/api/health'` (relative, no origin), `HEALTH_TIMEOUT_MS === 5000` (number), `fetchHealth` is a function, `healthResponseSchema` is a zod schema (`safeParse` present); `HealthResult` union present in source with the four reason codes |
| REQ-F04-2 mapping / never throws | 28 client scenarios (23 error, 5 ok): `syncThrow` null, `rejected` null, `hung` false for every one; exact result keys `['reason','state']` for errors and `['service','state']` for ok |
| REQ-F04-3 timeout shape | source: `HEALTH_TIMEOUT_MS = 5000`, `new AbortController(`, `setTimeout(`, `clearTimeout(`, **no** `AbortSignal.timeout` / `AbortSignal.any`; runtime: one 5000 ms timer per call, fired or cleared in every scenario |
| REQ-F04-4 no console | see AC-F04-8 |
| REQ-F04-5 Home behaviour | pending / ok / error strings exact; `fetchHealth` imported (HomePage contains no `fetch(` call); abort on unmount proven at runtime |
| REQ-F04-6 proxy | see AC-F04-9 |
| REQ-F04-7 dependency | `apps/web` `dependencies` = `react, react-dom, react-router-dom, **zod ^4.6.7**`; `devDependencies` = DR-06 web dev + DR-09 (`@types/react ^19.3.4`, `@types/react-dom ^19.3.0`, `wrangler ^4.173.1`); installed `zod` 4.6.7 matches the range; no `@tanstack/*`, `react-query`, `swr`, `dexie`, `axios`, `ky`, `node-fetch`, `playwright` in any manifest; `pnpm-lock.yaml` delta is **+8 lines** (apps/web importer `zod` + `zod@4.6.7` package/snapshot) |
| REQ-F04-8 one endpoint only | `fetch(` exists in exactly one production file (`apps/web/src/api/health.ts`), exactly one call; the `'/api/health'` literal exists only there; every request URL is the relative `/api/health`; ≤1 request per `fetchHealth` / per Home mount; no request body, no `authorization`/`cookie` header, `credentials !== 'include'`; built bundle contains `/api/health` exactly once and none of `/api/me`, `/api/templates`, `/api/strava`, `/api/reviews`, `/coach/token` |
| REQ-F04-9 shell + 375 px unchanged | `tests/f03` (shell contract, 44 px tap targets, no fixed width > 320 px, no `overflow-x-hidden`, viewport meta) 75/75; Home status block renders no inline pixel width; HomePage source adds no fixed width |
| REQ-F04-10 nav active state | nav matrix below |

### Nav active-state matrix (REQ-F04-10 / AC-F04-12, rendered by `tests/f04/probe/home-scenarios.tsx`)

| Path | rendered `h1` | `aria-current="page"` | `bg-slate-900 text-white` |
|---|---|---|---|
| `/` | Home | Home | Home |
| `/plan`, `/reviews`, `/settings` | Plan / Reviews / Settings | matching link | matching link |
| `/plan/`, `/reviews/`, `/settings/` | Plan / Reviews / Settings | matching link | matching link |
| `/PLAN`, `/PLAN/`, `/Reviews` | Plan / Plan / Reviews | matching link | matching link |
| `/nope`, `/nope/deeper`, `/plan/extra`, `/plan/deep/nested`, `/reviews/extra`, `/settings/a/b` | Not found | **none** | **none** |

Every path renders exactly one `<main>` and the four contracted nav links (`Home`/`Plan`/`Reviews`/
`Settings` → `/`, `/plan`, `/reviews`, `/settings`), nav outside `<main>`.

## Tests Added (QA-owned, `tests/f04/`, 7 files / 119 tests)

| File | Tests | Focus |
|---|---|---|
| `tests/f04/health-client.test.mjs` | 34 | REQ-F04-1/2/3/4 exports, reason mapping (28 mocked-fetch scenarios), never-throw, no console, no unhandled rejection, request shape/privacy, timer hygiene |
| `tests/f04/health-schema.test.mjs` | 6 | zod schema: 21 inputs incl. strictness/no-passthrough, `__proto__`, non-objects, empty/unicode/script/10k `service` |
| `tests/f04/home-page.test.mjs` | 27 | Home pending/ok/error states, 5000 ms timeout via controlled clock, XSS payloads, control characters, oversized display, console/unhandled hygiene, unmount abort + timer leak, no storage/other network, no fixed widths |
| `tests/f04/nav-active.test.mjs` | 20 | REQ-F04-10 matrix over 16 paths, active class ↔ `aria-current` agreement, no leak between renders |
| `tests/f04/config-proxy.test.mjs` | 5 | Vite `loadConfigFromFile` dev proxy contract |
| `tests/f04/dependency-contract.test.mjs` | 7 | DR-06 + DR-09 + zod allowlist, installed versions, lockfile importers, untouched root/api manifests |
| `tests/f04/source-guards.test.mjs` | 20 | single `fetch` call site, `'/api/health'` literal confinement, zod confined to `src/api/**`, no `any`, no `@ts-ignore`/`eslint-disable`, no HTML sink, no storage/other transport, no external origin, AbortController+timer (no `AbortSignal.timeout`), HomePage contract strings |

Harness (test-only): `tests/f04/helpers.mjs` (esbuild bundle + Node probe runner),
`tests/f04/probe/clock.mjs` (deterministic 5 s clock — no real-time sleeping),
`tests/f04/probe/{health,home}-entry.mjs`, `health-scenarios.mjs`, `home-scenarios.tsx`.
Deterministic: fixed clock, mocked `fetch`, synthetic payloads, no network, no randomness.

## Mutation check (negative evidence, run in a throwaway copy outside the repo)

QA copied the working tree to the scratchpad and mutated production behaviour to prove the new
tests fail on broken code (`node --test tests/f04/*.test.mjs` in the copy; the repo was never
modified):

| Mutation | Result | Failing tests (sample) |
|---|---|---|
| M0 baseline (unmutated copy; run before two later display-hygiene tests were added to `home-page.test.mjs`) | 117/117 pass | — |
| M1 `z.strictObject(` → `z.object(` (unknown keys stripped) | 3 fail | `extra unknown fields are rejected (no passthrough)`, `rejects extra unknown fields — no passthrough (AC-F04-6)`, `schema mismatches … render "API: unreachable (invalid-response)"` |
| M2 timeout reason reported as `network` | 3 fail | `the client timer fires timeout …`, `the timeout decision does not depend on the abort error name`, `the 5000 ms timeout renders "API: unreachable (timeout)"` |
| M3 `clearTimeout(timer)` removed | 5 fail | `no timer leaks …`, `unmounting while pending leaves no timer behind`, `every settled scenario clears its timer`, `rendering any path logs nothing and leaks no health timer`, `uses AbortController with a timer that is cleared` |
| M4 nav active = exact pathname (bare `end`) | 6 fail | `/plan/ … keeps the Plan link current`, `/reviews/`, `/settings/`, `/PLAN`, `/PLAN/`, `/Reviews` |
| M5 HomePage `controller.abort()` removed | 4 fail | `unmounting while pending aborts the in-flight request`, `unmounting while pending leaves no timer behind …`, `aborts the request on unmount …` |
| M6 `service` rendered via `dangerouslySetInnerHTML` | 4 fail | `a <script> payload … injects no element`, `<img onerror=…> payload … no image element`, `no scenario renders script/iframe/object/embed/img`, `no dangerouslySetInnerHTML …` |
| M7 proxy target changed to `http://localhost:9999` | 2 fail | `targets http://127.0.0.1:8787 with changeOrigin false`, `keeps the proxy target as a literal …` |
| M8 `apps/web/src/api/health.ts` deleted | loud failure | esbuild `Could not resolve "../../../apps/web/src/api/health"` — every F04 test fails, none skipped |

Rule 3 ("fail first against missing behaviour") is therefore evidenced by M1–M8 plus M8 for the
absent-implementation case.

## Extra Checks

- **happy path:** 200 + `{"status":"ok","service":"coach-api"}` → `API: ok` + `coach-api` (Home),
  `{state:'ok',service:'coach-api'}` (client).
- **boundaries:** empty `service` (renders `API: ok`, no `undefined`/`null`); unicode service;
  exact 5000 ms timer delay; 204 / empty 2xx body; 302 / 401 / 404 / 503; 10k–50k `service`
  values (client preserves, display bounded: 20k payload renders 306 chars, no flood);
  oversized route paths (F03).
- **invalid input:** non-JSON HTML body, `[]`, `null`, `"string"`, `42`, missing `service`,
  non-string `service`, `status` `"degraded"`/`"OK"`/`200`, extra field, nested extra field,
  `__proto__` key.
- **failure modes:** offline/`TypeError` rejection → `(network)` (page never blank); HTTP 500/503
  → `(bad-status)`; timeout → `(timeout)`; caller abort pre-aborted / mid-flight / post-settle;
  synchronous `fetch` throw; unmount during request; no response body, header, URL query or raw
  error text surfaced, logged or stored.
- **security/XSS:** three payload shapes in `service` render as text with zero injected elements
  and zero handler attributes; no `dangerouslySetInnerHTML`/`innerHTML`/`eval`/`new Function`/
  `document.write`/`insertAdjacentHTML` in production source; no `@ts-ignore`/`eslint-disable`;
  no explicit `any`; control characters stripped from display (AGENTS.md untrusted free text).
- **offline / 375 px (UI):** offline → explicit `(network)` state rather than a blank page; Home
  status block renders no inline pixel width and adds no fixed width > 320 px (F03 viewport scan
  now covers the new files and stays green); nav tap targets and fluid layout unchanged
  (`tests/f03/viewport.test.mjs`).
- **privacy invariants:** single relative same-origin `GET /api/health`, no request body, no
  `authorization`/`cookie` header, `credentials !== 'include'`, no query string; no
  `localStorage`/`sessionStorage`/`indexedDB`/cookie access during render (probe spies: `[]`);
  no `XMLHttpRequest`/`WebSocket`/`EventSource`/`sendBeacon`; no external origin in source,
  built HTML or built CSS; zero `console.*` output.
- **regression (F04 working tree):** `tests/f01` **71/71**, `tests/f02` **38/38**,
  `tests/f03` **75/75**, `tests/f04` **119/119** — each repeated 3× with identical results
  (`tests/f04` 119/119 ×3, `tests/f03` 75/75 ×3, `tests/f01` 71/71 ×3). No skipped, focused or
  expected-fail test was added.

### Command log (F04 working tree, repo root)

| Command | Result | Last output lines |
|---|---|---|
| `pnpm install --frozen-lockfile` | PASS (exit 0) | `Done in 472ms using pnpm v10.18.0` (only the known `Ignored build scripts: workerd` box, `B-01-03`) |
| `pnpm lint` | PASS (exit 0) | `> eslint .` — no findings |
| `pnpm typecheck` | PASS (exit 0) | 8 × `typecheck: Done` (`grep -c` → `8`) |
| `pnpm test` | PASS (exit 0) | `Test Files 17 passed (17)` / `Tests 156 passed (156)` |
| `NODE_ENV=production pnpm test` | PASS (exit 0) | `Test Files 17 passed (17)` / `Tests 156 passed (156)` |
| `pnpm format:check` | PASS (exit 0) | `All matched files use Prettier code style!` |
| `pnpm build` | PASS (exit 0) | `dist/index.html 0.40 kB`, `dist/assets/index-*.css 6.91 kB`, `dist/assets/index-*.js 348.13 kB │ gzip: 108.18 kB`, `✓ built in 5.67s`, `apps/web build: Done` (non-fatal zod `@__PURE__` rollup notices) |
| `node --test tests/f04/*.test.mjs` | PASS | `# tests 119 / # pass 119 / # fail 0` (×3) |
| `node --test tests/f03/*.test.mjs` | PASS | `# tests 75 / # pass 75 / # fail 0` (×3) |
| `node --test tests/f01/*.test.mjs` | PASS | `# tests 71 / # pass 71 / # fail 0` (×3) |
| `node --test tests/f02/*.test.mjs` | PASS | `# tests 38 / # pass 38 / # fail 0` |

### Fresh clone at committed HEAD (`3d9e26a`, F03 — F04 not present)

| Command | Result | Output |
|---|---|---|
| `git clone` + `git status --short` | clean | empty before and after install |
| `pnpm install --frozen-lockfile` | PASS (exit 0) | `Done in 3.2s using pnpm v10.18.0`; `pnpm-lock.yaml` unchanged |
| `pnpm lint` | PASS (exit 0) | — |
| `pnpm typecheck` | PASS (exit 0) | 8 × `typecheck: Done` |
| `pnpm test` | PASS (exit 0) | `Test Files 14 passed (14)` / `Tests 64 passed (64)` (the F03 baseline the dev report quotes) |
| `pnpm format:check` | PASS (exit 0) | `All matched files use Prettier code style!` |
| `pnpm build` | PASS (exit 0) | `dist/assets/index-*.css 6.49 kB`, `dist/assets/index-*.js 263.85 kB │ gzip: 83.73 kB`, `✓ built in 836ms` |
| `node --test tests/f01/*.test.mjs` | 69/71 | 2 failures = the committed pre-adaptation DR-06 allowlist (`B-01-07`, open at HEAD) |
| `node --test tests/f02/*.test.mjs` | **38/38** | — |
| `node --test tests/f03/*.test.mjs` | 71/72 | 1 failure = `AC-F03-1 boundary: a nested unknown path that renders Not found marks no nav link current` (`B-01-06`, **red at HEAD**) |

The clone proves the F03 baseline was green for F02 and red for exactly the two QA-owned items
`B-01-06` and `B-01-07`; both are green in the F04 working tree (below). F04 itself cannot be
evidenced from a clone until it is committed.

## QA-owned Carryover Closure

### B-01-06 — nav active state on nested paths (F03 `D-01-F03-1` → REQ-F04-10 / AC-F04-12)

- **Closed.** Closure condition 1 (REQ-F04-10 behaviour): `tests/f04/nav-active.test.mjs` 20/20
  over the 16-path matrix above. Condition 2 (`tests/f03` **72/72** with the failing assertion
  **unedited**): the target assertion
  `AC-F03-1 boundary: a nested unknown path that renders Not found marks no nav link current` is
  now `ok 15` and `tests/f03` is **75/75** (72 original + 3 QA additions, see register). At the
  F03 commit the same assertion was `not ok 15` (71/72).
- Condition 3 (F03 colocated web tests intact): `pnpm test` 17 files / 156 tests pass; the F03
  nav contract is unchanged — `tests/f03` `REQ-F03-6` (header, four links, `<main>`,
  nav outside `<main>`), `viewport.test.mjs` (44 px tap targets, no fixed width > 320 px,
  `w-full flex-1`), `routes.test.mjs` (labels/hrefs/order) all pass unmodified.
- Condition 4 (no route table / headings / `NotFoundPage` change): `apps/web/src/App.tsx`,
  `routes/{Plan,Reviews,Settings,NotFound}Page.tsx` are **not** in `git status` — untouched.
  Developer's mechanism (`Link` + `matchPath(to, pathname)` from `useLocation()`) is inside the
  card's allowed mechanism space and matches the route tree's own matcher.
- Developer-owned tests were only **added to** (`App.test.tsx` +33/-0, `AppShell.test.tsx` +50/-0
  — zero deleted lines, verified with `git diff --numstat`), so no F03 colocated case was
  weakened.

### B-01-07 — `tests/f01` DR-06 allowlist predates DR-09

- **Closed.** `tests/f01/lib.mjs` now expresses the allowlist as DR-06 **as amended by DR-09**
  (`DR09_APP_DEPS.web = ['@types/react', '@types/react-dom', 'wrangler']` spread into
  `DR06_APP_DEPS.web`, with the DR-09A/DR-09B rationale and the `B-01-07` reference in a
  comment). `node --test tests/f01/*.test.mjs` → **71/71** (was 69/71 in the clone), ×3 runs.
- **Not weakened:** the guard is still a per-importer **membership** check on both
  `package.json` and `pnpm-lock.yaml`; no assertion was removed or loosened; `packages/*`
  importers must still be empty; `apps/api` allowlist untouched; `zod` remains the only F04
  runtime addition and is listed in DR-06 already. The three added names are exactly the DR-09
  record.

### F03 point-in-time adaptations (QA-owned, `tests/f03`)

| # | File / assertion | Before | Adapted to | Why it is not a weakening |
|---|---|---|---|---|
| 1 | `source-guards.test.mjs` `AC-F03-8: no fetch(), XMLHttpRequest, storage or other network APIs` | `fetch(` forbidden in **every** `apps/web/src` file | Same regex over every file **except** `apps/web/src/api/health.ts`; all other rules (`XMLHttpRequest`, `localStorage`, `sessionStorage`, `indexedDB`, `sendBeacon`, `WebSocket`, `EventSource`, `document.cookie`) still apply to **all** files incl. the health client | F04 REQ-F04-1/2 require a `fetch`-based client. The exception is one named file, and a **new** assertion (§2) pins the `fetch(` call site count to exactly one and forbids `AbortSignal.timeout` — strictly more coverage than before |
| 2 | `source-guards.test.mjs` (new) `F04 scoping: the health client is the only fetch() call site …` | — | New: fetch sites `deepEqual ['apps/web/src/api/health.ts']`, exactly 1 call, targets `/api/health`, no `AbortSignal.timeout`, no other transport/storage | Adds the constraint the old blanket rule implied |
| 3 | `source-guards.test.mjs` `F05/F04 scope guards: no PWA, zod, state library or placeholder package imports` | `zod` and `/api/health` forbidden everywhere | PWA/`serviceWorker`/`@tanstack`/`dexie`/`@coach/*` still forbidden everywhere; **new** test confines `from 'zod'` and the quoted `'/api/health'` literal to `apps/web/src/api/**` and requires ≥1 zod importer inside it | F04 introduces zod + the endpoint in exactly one module. Every other file (HomePage, App, AppShell, route pages) is still checked — a stricter rule than "absent everywhere", since hardcoding the endpoint in HomePage is now caught |
| 4 | `package-contract.test.mjs` `scope guard: no PWA assets … at F03` | `apps/web/src/api` must not exist | Guard replaced by: `src/api` **exists**, `src/api/health.ts` **exists**, and every file in `src/api` matches `^(health\.ts\|.+\.test\.ts)$`; `public/`, `src/pwa`, `src/dev` still absent | The F03 scope guard is superseded by F04 (card Scope In). The replacement still forbids anything unrelated landing in `src/api` and keeps the F05/F06 guards |
| 5 | `routes.test.mjs` `REQ-F03-11 privacy: rendering triggers no network, XHR or storage access` | `networkCalls` must be `[]` | `networkCalls deepEqual ['fetch:/api/health','fetch:/api/health']` (the probe renders Home twice: `/` and `App`), storage still `[]` | REQ-F04-5 requires Home to call `/api/health` on mount. Asserting the exact list is stricter than "≤ some requests": any other endpoint, any origin, any XHR/WebSocket/EventSource would still fail |
| 6 | `build.test.mjs` `scope guard: F04/F05/F06 artifacts are not in the F03 build` | `/api/health` absent from the bundle | `/api/health` guard split out into a **new** assertion: present **exactly once**, and `/api/me`, `/api/templates`, `/api/strava`, `/api/reviews`, `/coach/token` absent; `Load demo profile`, `coach.dev.demoProfileStub`, `serviceWorker.register`, `manifest.webmanifest`, `sw.js`, `icons` still absent | The endpoint moved from "must be absent" to "must be present exactly once with no sibling endpoints" — coverage preserved and sharpened |

No F03/F01 test was deleted, skipped, focused, or given a looser tolerance: the original 72 F03
tests and 71 F01 tests are all still present, and 3 F03 assertions were **added** (75 total).

## Defects

| Id | Severity | Spec ref | Repro | Expected vs actual |
|---|---|---|---|---|
| D-01-F04-1 | minor | `docs/reports/phase-01/features/F04-web-health-integration.md` §Allowed Files / §Scope In; `docs/workflow/WORKFLOW.md` §2b ("implements exactly the feature card's contract and requirements in allowed files"); `AGENTS.md` agent charters | `git status --short` shows ` M apps/web/src/source-scan.test.ts` in the F04 working tree. `git diff apps/web/src/source-scan.test.ts` = 1 assertion re-scoped (`contains no network access` → `contains no network access outside the health client`, `./api/health.ts` filtered out, identical regex) + 1 new assertion (`the health client is the only fetch call site and uses no other transport`). | Expected: the developer edits only the card's Allowed Files (`apps/web/src/api/**`, `routes/HomePage.tsx`, `components/AppShell.tsx`, `AppShell.test.tsx`, `App.test.tsx`, `vite.config.ts`, `package.json`, `pnpm-lock.yaml`), and stops/reports before touching any other file. Actual: `apps/web/src/source-scan.test.ts` (F03 colocated test, not in Allowed Files) was edited. Mitigation verified by QA: the change is purely a scope narrowing forced by REQ-F04-1/2 (without it the developer-owned F03 scan forbids the required `fetch`), it deletes nothing, lowers no assertion, and adds a pinning test; it was disclosed in the dev report (Assumptions 1 / Known Gaps 1) and requested PM confirmation. **No production behaviour, config or dependency is affected.** PM decision needed at the gate: accept as a scoping adaptation (same class as `B-01-07`) or add the file to a card/backlog record. |

**Blocker: 0 · Major: 0 · Minor: 1.**

## Observations / Notes (not defects)

1. **Bundle size:** `apps/web` JS grows `263.85 kB → 348.13 kB` minified (gzip 83.73 → 108.18 kB)
   from importing full `zod` (the card's contract type is `z.ZodType<…>`). Confirmed independently;
   no Phase 1 size budget exists. Build also prints non-fatal Rollup notices about `@__PURE__`
   comments in `zod/v4/core/{util,regexes}.js` (exit 0).
2. **`content-type` is not checked** by the client: a 200 reply with a valid JSON body but a
   non-JSON content type is accepted (flagged by the developer). Not required by the F04 card or
   the F02 health contract (which fixes `application/json; charset=UTF-8`); worth a card decision
   when the API starts returning other content types.
3. **`204`/empty-body 2xx** is reported as `invalid-response` (not `bad-status`), which follows the
   card's "non-2xx → bad-status" wording; asserted as a boundary so the choice cannot drift.
4. **Owner manual check `OA-01`** ("health result visible in the browser") is still an owner
   action: Phase 1 has no browser harness (`test:e2e` placeholder, DR-07). QA's evidence is the
   jsdom render probe plus the developer's recorded proxy probe, reproduced as static contract
   checks (`tests/f04/config-proxy.test.mjs`).
5. **F04 is uncommitted.** All F04 evidence is from the working tree (plus a working-tree copy for
   the F01 clean-copy command contract). `docs/reports/backlog.md` `B-01-02` precedent applies:
   after the orchestrator commits F04, a fresh clone should be re-checked to confirm the same
   numbers (expected: `tests/f01` 71/71, `tests/f02` 38/38, `tests/f03` 75/75, `tests/f04` 119/119,
   `pnpm test` 17/156).
6. `pnpm install` still prints the known non-fatal warnings `Ignored build scripts: workerd`
   (`B-01-03`) and the `@cloudflare/workers-utils` unmet peer `vitest` (`B-01-05`). Unchanged.

## Verdict

**PASS WITH NOTES** — 0 blocker, 0 major, 1 minor (`D-01-F04-1`, disclosed out-of-Allowed-Files
edit of a developer-owned F03 test that narrows a scope guard forced by REQ-F04-1 and deletes
nothing; PM decision at the gate).

Both QA-owned carryovers are closed: **`B-01-06`** (REQ-F04-10 verified over 16 paths; the F03
assertion flipped to PASS **unedited**; `tests/f03` 75/75) and **`B-01-07`** (`tests/f01` 71/71
with the DR-06 + DR-09 allowlist, no assertion lowered).
