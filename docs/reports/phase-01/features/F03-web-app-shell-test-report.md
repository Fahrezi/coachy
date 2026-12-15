# F03 Test Report

## Scope
F03 — Web app baseline: Vite + React + Tailwind + router + nav shell (`apps/web`, `@coach/web`).

Verified against `docs/reports/phase-01/features/F03-web-app-shell.md` (including the
"PM Update — DR-09 dependency decision" section), `docs/reports/phase-01/plan.md`
§Web contract / §Root scripts, and `docs/reports/decisions.md` DR-06 + DR-09.

QA wrote acceptance tests from the card's requirements/ACs first (`tests/f03/**`), then read
the developer report and `apps/web` source only to look for coverage gaps. No production,
config, PM, or developer file was edited; only `tests/f03/**` and this report were written.

## Environment
- clean clone: yes for committed HEAD (`ae027752f5ae93b00f8aeff81d6849165c99eb6e`,
  `phase-01: api worker health [F02]`); F03 itself is **uncommitted** in the working tree
  (`apps/web/` untracked, `vitest.config.ts` + `pnpm-lock.yaml` modified), so the clone covers
  F01 + F02 only.
- branch/commit: `phase-01-scaffold` @ `ae02775`; working tree carries the F03 changes.
- node v22.19.0, pnpm 10.18.0, macOS.
- QA suite invocation: `node --test --test-concurrency=1 tests/f03/*.test.mjs`
  (serial so the build/typecheck/lint commands inside the suite do not race).

### QA test files added (72 tests, 12 suites)
| File | Tests | Covers |
|---|---|---|
| `tests/f03/helpers.mjs` | — | repo paths, route/label map, pnpm + esbuild helpers, custom esbuild + jsdom React 19 DOM probe (probe lives in `tests/f03/probe/{entry.mjs,scenarios.tsx}`) |
| `tests/f03/routes.test.mjs` | 22 | AC-F03-1/2/3/4/10, REQ-F03-4/6/7/11, boundaries, XSS-in-path, privacy spies |
| `tests/f03/source-guards.test.mjs` | 20 | REQ-F03-2/3/9, AC-F03-6/8, no `any`/`dangerouslySetInnerHTML`/`console.`/network/storage, F04/F05/F06 scope guards, root vitest jsdom wiring |
| `tests/f03/package-contract.test.mjs` | 13 | REQ-F03-1, DR-06/DR-09 dependency contract, tsconfig, lockfile single wrangler, root scripts unchanged |
| `tests/f03/viewport.test.mjs` | 6 | AC-F03-7 / REQ-F03-8: fixed width > 320 px, 44 px tap targets, fluid shell, OA-02 recorded |
| `tests/f03/build.test.mjs` | 8 | AC-F03-5/6/9: root `pnpm build`, `dist/index.html` + JS + CSS, `.flex`, external-origin scan, scope guard |
| `tests/f03/root-commands.test.mjs` | 3 | AC-F03-9: `pnpm typecheck` (8 `Done` lines), `pnpm lint`, `pnpm format:check` |

The render tests mount the real `apps/web/src/App.tsx` `AppRoutes` inside
`<MemoryRouter initialEntries={[path]}>` with React 19 `createRoot` + `act` under jsdom
(esbuild bundle of the QA probe, React/RR resolved from `apps/web/node_modules`, `NODE_ENV=test`).
jsdom applies no CSS, so AC-F03-7 is structural plus the recorded owner manual check.

### QA suite result (3 consecutive runs — flake classification)
`node --test --test-concurrency=1 tests/f03/*.test.mjs` — identical all 3 runs:
`# tests 72 / # pass 71 / # fail 1 / # cancelled 0 / # skipped 0`
The single failure is **deterministic** and is defect `D-01-F03-1` (a real minor deviation, not
flakiness). Nothing is skipped, focused, or expected-fail.

## Acceptance Evidence
| Criterion | Test or command | Result | Evidence |
|---|---|---|---|
| AC-F03-1 (routes render `<h1>` + matching `aria-current="page"`) | `tests/f03/routes.test.mjs` (MemoryRouter probe) | **PASS** (with minor boundary deviation D-01-F03-1) | `/` → `["Home"]` + only Home `aria-current="page"`; `/plan` → `["Plan"]` + only Plan; `/reviews` → `["Reviews"]` + only Reviews; `/settings` → `["Settings"]` + only Settings; each page one `<main>` and the `h1` inside it. Active link class `bg-slate-900 text-white`. 8 route assertions pass. |
| AC-F03-2 (unknown path → `Not found`, nav shown) | `tests/f03/routes.test.mjs` | **PASS** | `/nope` → `h1 ["Not found"]`, `mainCount 1`, 4 nav links in order, none `aria-current="page"`; `/nope/deeper` same. |
| AC-F03-3 (exactly four nav links, contract labels/hrefs) | `tests/f03/routes.test.mjs` | **PASS** | `getAllByRole`-equivalent: `nav a` = `Home→/`, `Plan→/plan`, `Reviews→/reviews`, `Settings→/settings` in order on all 5 rendered routes; `allHrefs` equals the same 4 hrefs (no extra link anywhere); `navCount 1`. |
| AC-F03-4 (one `<h1>` per page, `<main>` present) | `tests/f03/routes.test.mjs` | **PASS** | `h1` arrays are length 1 with exact titles `Home`, `Plan`, `Reviews`, `Settings`, `Not found`; `headingList` contains only that one heading (header app name is a `<span>`, not a heading); `mainCount 1`; `h1InMain true`. |
| AC-F03-5 (`pnpm build` emits `dist/index.html` + JS + CSS, CSS has `.flex`) | `tests/f03/build.test.mjs` + manual `pnpm build` | **PASS** | `pnpm build` exit 0: `apps/web build$ vite build` / `dist/index.html 0.40 kB` / `dist/assets/index-BRBo_7oC.css 6.49 kB` / `dist/assets/index-597YS5cp.js 263.85 kB` / `✓ built in 767ms` / `apps/web build: Done`. `dist` contains exactly those 3 files. Built HTML has `lang="en"`, viewport meta `width=device-width, initial-scale=1`, `<title>Running Coach</title>`, `<div id="root">`, local module script `/assets/index-597YS5cp.js` and local stylesheet `/assets/index-BRBo_7oC.css`. Built CSS contains `.flex{`, `.flex-wrap`, `.min-h-11`, `.w-full` (6 486 bytes). |
| AC-F03-6 (no external-origin URL in `index.html`, built HTML, built CSS) | `tests/f03/source-guards.test.mjs`, `tests/f03/build.test.mjs` | **PASS** | `index.html`: zero `http(s)://`, zero `//cdn`, no hosted fonts, no `<link rel=stylesheet>`; only local `/src/main.tsx`. Built HTML: zero `http(s)://` / `//cdn`, all `src`/`href` root-relative `/assets/...`. Built CSS: zero `https?://` matches and zero `url(//…)` / external `@import`. (Built **JS** has library-internal strings only — `react.dev/errors/`, `reactrouter.com/...`, `w3.org` namespaces, `http://localhost`; out of AC-F03-6 scope, no runtime request. See Notes.) |
| AC-F03-7 (375 px: no fixed width > 320 px, nav tap target ≥ 44 px, manual check recorded) | `tests/f03/viewport.test.mjs` | **PASS (structural); manual check pending owner action `OA-02`** | Fixed-width scan of all non-test `apps/web/src` files: 0 findings for `w-[Npx]` / `min-w-[Npx]` / `basis-[Npx]` / CSS `width|min-width: Npx` / inline `width: 'Npx'` above 320 px (actual widths: none — shell uses `min-h-screen`, `w-full`, `flex-wrap`, `px-*`). Every nav link class string = `flex min-h-11 items-center rounded px-3 text-sm font-medium …` → `min-h-11` = 44 px (`tapTargetHeightPx` → 44 ≥ 44) on all 5 routes. No `w-screen`/`overflow-x-hidden`/`overflow-x-clip` in `AppShell`. `index.html` viewport keeps `width=device-width`, no `user-scalable=no`. `docs/reports/owner-actions.md` row `OA-02` ("Check Home, Plan, Reviews, Settings render with no horizontal scroll and nav links are easy to tap" at 375 px) exists and is `pending` — TRUE visual 375 px verification is owner action `OA-02` per DR-07 (no browser harness in Phase 1). |
| AC-F03-8 (no `fetch(`/`XMLHttpRequest`/`localStorage` in `apps/web/src`) | `tests/f03/source-guards.test.mjs` + render-time spies in `routes.test.mjs` | **PASS** | Static scan of all non-test `apps/web/src` files (comments stripped): 0 hits for `fetch(`, `XMLHttpRequest`, `localStorage`, `sessionStorage`, `indexedDB`, `sendBeacon`, `WebSocket`, `EventSource`, `document.cookie`. Runtime: probe installed spies before rendering all 12 scenarios — `privacy.networkCalls: []`, `privacy.storageCalls: []`. |
| AC-F03-9 (`pnpm lint`, `pnpm typecheck`, `pnpm test` pass from root) | `tests/f03/root-commands.test.mjs`, `tests/f03/build.test.mjs`, manual runs | **PASS** | Reproduced at repo root: `pnpm lint` exit 0 (`> eslint .`, no findings); `pnpm typecheck` exit 0 (`Scope: 8 of 9 workspace projects`, **8** `typecheck: Done` lines = 6 `packages/*` + `apps/api` + `apps/web`, including `apps/web typecheck: Done` — PM standing check `B-01-01`); `pnpm test` exit 0 (`Test Files 14 passed (14)` / `Tests 64 passed (64)`, incl. `|apps/web|` 4 files: source-scan 9, pages 5, AppShell 8, App 13); `pnpm format:check` exit 0 (`All matched files use Prettier code style!`); `pnpm build` exit 0 (above). `pnpm install --frozen-lockfile` exit 0 (`Lockfile is up to date`). |
| AC-F03-10 (rendered shell emits no `console.*`) | `tests/f03/routes.test.mjs` (console captured for the whole probe, per scenario) | **PASS** | `console.error/warn/log/info/debug` patched before any render; `report.consoleCalls: []` and every scenario `consoleCalls: []`, across `/`, `/plan`, `/reviews`, `/settings`, `/nope`, trailing-slash, nested, wrong-case, XSS path, oversized path, direct `AppShell`, and default `App` export. Source scan also finds no `console.` in production source. |

### Additional contract checks (card requirements not in the AC table)
| Requirement | Test | Result | Evidence |
|---|---|---|---|
| REQ-F03-1 package/tsconfig/scripts | `tests/f03/package-contract.test.mjs`, `source-guards.test.mjs` | PASS | `@coach/web`, `private: true`, `type: module`; scripts `dev: vite`, `build: vite build`, `preview: vite preview`, `typecheck: tsc --noEmit`, `deploy: wrangler pages deploy dist`; `tsconfig.json` extends `../../tsconfig.base.json`, `jsx: react-jsx`, `noEmit: true`, no `strict: false`, no forbidden `@types` in `types`. Root `deploy:web` = `pnpm --filter @coach/web deploy`, root `build`/`test`/`typecheck` unchanged from plan. |
| REQ-F03-2 `index.html` | `source-guards.test.mjs` | PASS | `lang="en"`, viewport `width=device-width, initial-scale=1`, title `Running Coach`, `#root`, single module script `/src/main.tsx`, no external refs. |
| REQ-F03-3 Tailwind v4 | `source-guards.test.mjs` | PASS | `src/index.css` contains `@import 'tailwindcss';` (semantic match per PM clarification 2, single quotes per root Prettier); `vite.config.ts` registers `react()` and `tailwindcss()` from `@vitejs/plugin-react` / `@tailwindcss/vite`; no PostCSS-based Tailwind v3 setup, no `tailwind.config.*`. |
| REQ-F03-4 `AppRoutes` + default `App` | `routes.test.mjs` | PASS | `AppRoutes` renders inside `MemoryRouter` for every path; default `App` renders `Home` with 4 nav links inside `BrowserRouter` in jsdom at `/`. |
| REQ-F03-5 route files/default exports | `source-guards.test.mjs` + probe imports | PASS | `src/routes/{HomePage,PlanPage,ReviewsPage,SettingsPage,NotFoundPage}.tsx` exist and each is imported as a default export by the probe-bundled `App.tsx`. |
| REQ-F03-6 `AppShell({ children })` | `routes.test.mjs` (`shell-direct`) | PASS | Direct `<AppShell><p data-probe-child>…</p></AppShell>` inside `MemoryRouter`: 1 `<header>` with text `Running Coach`, 1 `<nav>` with the 4 contract links (outside `<main>`), 1 `<main>` containing the child, no heading added by the shell. |
| REQ-F03-7 honest placeholder, one `<h1>` | `routes.test.mjs` | PASS | Each of the 4 pages renders copy matching `/later phase/i` (`… arrives in a later phase…`), no invented numbers/data; `Not found` renders explanatory copy; no `img`/`script`/`iframe`/inline handlers in any rendered page. |
| REQ-F03-8 375 px | `viewport.test.mjs` | PASS (structural) | See AC-F03-7. |
| REQ-F03-9 `main.tsx` | `source-guards.test.mjs` | PASS | Imports `./index.css`, `createRoot(document.getElementById('root'))`, renders `<App />`; no `serviceWorker`, no PWA register, no analytics, no `console.`. (Dev server probe: `GET /src/main.tsx` → HTTP 200 transformed module.) |
| REQ-F03-10 root vitest project | `source-guards.test.mjs` + `pnpm test` | PASS | Root `vitest.config.ts` registers `apps/web` with `environment: 'jsdom'` and `test.env.NODE_ENV === 'test'`; `pnpm test` runs `|apps/web|` 4 files / 35 tests from the root. `NODE_ENV=production pnpm test` (ambient shell) → `Test Files 14 passed (14)` / `Tests 64 passed (64)` (PM clarification 1 verified). |
| REQ-F03-11 no network/storage | `source-guards.test.mjs`, `routes.test.mjs` | PASS | Static + runtime spies (AC-F03-8 evidence). |

### Dependency contract — DR-09 (`tests/f03/package-contract.test.mjs`)
| Check | Result | Evidence |
|---|---|---|
| runtime deps | PASS | exactly `react ^19.3.1`, `react-dom ^19.3.1`, `react-router-dom ^7.18.7` (all DR-06) |
| dev deps | PASS | 10 entries, all DR-06/DR-09: `@tailwindcss/vite ^4.3.5`, `@testing-library/react ^16.3.3`, `@types/react ^19.3.4`, `@types/react-dom ^19.3.0`, `@vitejs/plugin-react ^5.2.0`, `jsdom ^31.3.0`, `tailwindcss ^4.3.5`, `vite ^7.3.8`, `vitest ^3.2.7`, `wrangler ^4.173.1` |
| no forbidden packages | PASS | no `typescript`, `@types/node`, `@types/react-router-dom`, `@types/jsdom`, `@testing-library/jest-dom`, or any other `@types/*` in either section; no `workspace:`/`link:`/`file:` ranges |
| `@types/react` / `@types/react-dom` major 19 | PASS | ranges `^19.3.4` / `^19.3.0`; installed `19.3.4` / `19.3.0`; `react` installed `19.3.1` |
| `wrangler` pin + single resolution | PASS | `apps/web` devDep `^4.173.1` equals `apps/api`; lockfile `packages:` has only `wrangler@4.173.1` (base + peer-variant snapshot, same version); `apps/web` importer specifier `^4.173.1`; not a runtime dep; `deploy`/`deploy:web` script texts unchanged; no wrangler command run by QA |
| installed tool majors | PASS | vite 7.3.8, react 19.3.1, react-dom 19.3.1, react-router-dom 7.18.7, tailwindcss 4.3.5, `@tailwindcss/vite` 4.3.5, `@vitejs/plugin-react` 5.2.0, `@testing-library/react` 16.3.3, jsdom 31.3.0, wrangler 4.173.1, vitest 3.2.7 |
| scope guard | PASS | no `apps/web/public`, `src/pwa` (F05), `src/dev` (F06), `src/api` (F04); built bundle contains no `Load demo profile`, `coach.dev.demoProfileStub`, `/api/health`, `serviceWorker`, `manifest.webmanifest`, `sw.js`, `icons/` |

## Extra Checks
- **security/XSS:** no `dangerouslySetInnerHTML`, `innerHTML`, `outerHTML`, `document.write`, `insertAdjacentHTML`, `eval(`, `new Function(` anywhere in `apps/web/src`; no explicit `any` (AGENTS.md); nav labels are static JSX text; rendered pages contain zero `script`/`iframe`/`object`/`embed`/`img` elements and zero `on*` attributes; a markup payload in the route path (`/<img src=x onerror=alert(1)>`) renders `Not found` as text only with the 4 nav links intact; a 2000-character unknown path renders `Not found` with the nav intact and no console output. Dev's colocated tests contain no `.skip`/`.only`/`.todo`.
- **offline / 375 px:** structural proof only (see AC-F03-7). True 375 px visual check is owner action `OA-02` (DR-07: no browser harness in Phase 1) — `viewport.test.mjs` asserts the owner action is still recorded. Offline/PWA is F05 scope and correctly absent (`dist` has no `sw.js`/`manifest.webmanifest`). Vite dev probe (non-required): `pnpm exec vite --port 5173 --strictPort --host 127.0.0.1` → `VITE v7.3.8 ready in 325 ms`, `Local: http://127.0.0.1:5173/`; `GET /` → HTTP 200 (index.html with `/@vite/client` + `/src/main.tsx`), `GET /src/main.tsx` → HTTP 200 (transformed module); server stopped, `pgrep` shows no leftover process.
- **privacy invariants:** source scan + render-time spies prove no network (`fetch`, XHR, WebSocket, EventSource, sendBeacon), no web storage (`localStorage`/`sessionStorage`), no `document.cookie`, no third-party origin in `index.html`, built HTML, built CSS, or `apps/web/src`; built JS contains only library-internal URL strings (`react.dev/errors/`, `reactrouter.com/...`, `w3.org` namespaces, `http://localhost`) that are message/namespace constants and are never requested. Build has no analytics, no PWA, no API code.
- **regression (working tree, F03 present):** `node --test --test-concurrency=1 tests/f02/*.test.mjs` → **38/38 PASS**, exit 0. `node --test --test-concurrency=1 tests/f01/*.test.mjs` → **69/71, exit 1** — 2 failures, both the stale DR-06 allowlist assertions in `tests/f01/workspace-contract.test.mjs` (`apps/web/package.json: @types/react not allowlisted for apps/web`; `lockfile dependency @types/react in apps/web not allowlisted`). Not a production defect: DR-09 (PM record) approved those `apps/web` devDependencies, and F01's hard-coded `DR06_APP_DEPS.web` predates DR-09 (same class as the F02 `tests/f01` adaptation PM confirmed as scoping-only). QA was scoped to `tests/f03/**` this round and did not edit `tests/f01`; see defect `D-01-F03-2`. No other F01/F02 test regressed.
- **fresh-clone re-run (PM request, committed HEAD):** `git clone --no-hardlinks . <scratch>/fresh` → HEAD `ae027752f5ae93b00f8aeff81d6849165c99eb6e` (`phase-01: api worker health [F02]`), clean tree. `pnpm install --frozen-lockfile` exit 0 (`reused 232, downloaded 0`, only the known `Ignored build scripts: esbuild, workerd` notice, `Done in 2.8s`). `pnpm lint` exit 0; `pnpm typecheck` exit 0 with **7** `Done` lines (6 `packages/*` + `apps/api` — correct at F02 HEAD, `apps/web` is not in the commit); `pnpm test` exit 0 (`Test Files 10 passed (10)` / `Tests 29 passed (29)`); `pnpm format:check` exit 0 (`All matched files use Prettier code style!`); `pnpm build` exit 0 (`Scope: 7 of 8 workspace projects`, no build script at F02 HEAD — not build evidence). `node --test --test-concurrency=1 tests/f01/*.test.mjs` → **71/71 PASS**; `node --test --test-concurrency=1 tests/f02/*.test.mjs` → **38/38 PASS**. F02's post-commit re-verification obligation is satisfied; F03's build evidence comes from the working tree (`pnpm build` above) and will move to the clone once the orchestrator commits `apps/web` + `tests/f03` + `vitest.config.ts` + `pnpm-lock.yaml`.
- **failure-first / mutation evidence:** the card was already fully implemented when QA started (round 1 + DR-09 round 2), so there was no stub state to fail against; no production mutation was performed because QA must not edit `apps/web`. The suite did catch real behavior: `D-01-F03-1` fails deterministically (3/3 runs) on `/plan/extra`, and two harness/contract mismatches found while writing tests were fixed in QA's own tests only (lockfile peer-suffix parsing, `src/routes` path prefix) without touching production.

## Defects
| Id | Severity | Spec ref | Repro | Expected vs actual |
|---|---|---|---|---|
| D-01-F03-1 | minor | AC-F03-1, REQ-F03-6 (`aria-current="page"` marks the active link) | Render `<MemoryRouter initialEntries={['/plan/extra']}><AppRoutes /></MemoryRouter>` (any nested path under a known route). Evidence: `tests/f03/routes.test.mjs` → `AC-F03-1 boundary: a nested unknown path that renders Not found marks no nav link current` fails 3/3: `error: /plan/extra renders Not found but marks Plan as aria-current="page"`. Cause: `AppShell.tsx` sets `end={item.to === '/'}` only on `/`, so `NavLink to="/plan"` prefix-matches `/plan/extra`. | Expected: when the tree renders `Not found`, no nav link claims `aria-current="page"` (a screen-reader user is told the Plan page is current while the body says the page does not exist). Actual: page renders `h1 "Not found"` and the `Plan` link has `aria-current="page"`. Not in AC-F03-2 evidence for `/nope` (that passes); only nested paths below a known route. Fix candidate for a later card: `end` on all four `NavLink`s. No production code changed by QA. |
| D-01-F03-2 | minor (test-scope / process; not a developer defect) | DR-09, F01 regression (`tests/f01/workspace-contract.test.mjs` DR-06 allowlist) | Run `node --test --test-concurrency=1 tests/f01/*.test.mjs` in the F03 working tree. Evidence: 69/71, exit 1; `error: apps/web/package.json: @types/react not allowlisted for apps/web` and `error: lockfile dependency @types/react in apps/web not allowlisted`. | Expected: F01 DR-06 allowlist tests reflect the DR-06 allowlist **as amended by DR-09** for `apps/web`. Actual: `DR06_APP_DEPS.web` in `tests/f01/lib.mjs` still lists the pre-DR-09 allowlist (it lacks `@types/react`, `@types/react-dom`, `wrangler` and still lists `typescript`, which DR-09 forbids in `apps/web`). The two failing assertions are QA-owned; the deps they flag are explicitly approved by `docs/reports/decisions.md` DR-09. Requested action: PM confirms scoping-only adaptation of `tests/f01` (allowlist + lockfile importer guard) exactly as done for F02; QA then applies it. Until then the F01 suite is red in the F03 working tree (it is green 71/71 at committed HEAD and will be updated before the F03 gate/phase regression is declared green). |

### Notes / observations (no defect filed)
- `AC-F03-7`: the manual 375 px browser check is still `pending` as owner action `OA-02` (DR-07). Structural side is PASS. Phase gate cannot claim "375 px usable" fully until the owner records `OA-02`.
- `D-01-F03-1` does not fail the AC table: the card's AC-F03-1 row is evidenced for the four contract routes, and the nested-path boundary requirement ("must not crash; renders either the page or Not found") is satisfied (`/plan/extra` → `Not found`, single heading, `<main>`, 4 links). It is filed as a minor a11y inconsistency.
- `/PLAN` renders the `Plan` page (react-router matching is case-insensitive) and `/plan/`, `/settings/` render their pages with the correct active link — accepted as permissive boundary behaviour per the card.
- Built JS contains library-internal URL strings (`react.dev/errors/`, `reactrouter.com/...`, `w3.org` XML namespaces, `http://localhost`) from React/React Router error and namespace constants. AC-F03-6 covers `index.html`, built HTML and built CSS, which are clean; nothing in `apps/web/src` issues a request.
- `apps/web/tsconfig.json` uses `types: ["vite/client"]` (no `@types/node`), `typescript` is not declared in `apps/web` (DR-09) and `tsc` resolves from the root `.bin`; `pnpm --filter @coach/web typecheck` therefore only works through the root `pnpm typecheck` contract, which is the plan's contract.
- Pre-existing observations unchanged from F01/F02: `Ignored build scripts: esbuild, workerd` (`B-01-03`), unmet peer `vitest@"^4.1.0 || ^5.0.0"` from `@cloudflare/workers-utils` (`B-01-05`). `apps/web/dist/` exists locally from the build and is ignored by `.gitignore:2:dist/`.
- F03 is uncommitted (`apps/web/` untracked; `vitest.config.ts`, `pnpm-lock.yaml` modified; `tests/f03/` untracked); the fresh-clone evidence in this report therefore covers committed HEAD (F02) only. After the orchestrator commits F03, QA should re-run `node --test tests/f03/*.test.mjs` and `pnpm build` from a fresh clone.

## Verdict
**PASS WITH NOTES**

- 10/10 acceptance criteria evidenced (AC-F03-7 structural PASS with the manual 375 px check
  tracked as owner action `OA-02`); `pnpm lint`, `pnpm typecheck` (8 `Done` lines),
  `pnpm test` (14 files / 64 tests), `pnpm format:check`, `pnpm build`, and
  `pnpm install --frozen-lockfile` all exit 0 from the repo root; DR-09 dependency contract
  verified in `package.json` and `pnpm-lock.yaml`; fresh clone at `ae02775` installs and
  passes all root commands plus `tests/f01` (71/71) and `tests/f02` (38/38).
- Defects: **0 blocker, 0 major, 2 minor** (`D-01-F03-1` nested-path `aria-current`, needs a
  one-line future fix; `D-01-F03-2` QA-owned `tests/f01` DR-06 allowlist drift caused by the
  PM-approved DR-09 additions — needs a PM scoping confirmation and a QA allowlist
  adaptation before the F03 gate/phase regression is declared green).
- QA suite `tests/f03`: 72 tests, 71 pass, 1 deterministic fail (D-01-F03-1), stable 3/3;
  no flaky, skipped, or focused tests. No production, config, or PM/developer file touched.

Evidence commands:
```sh
node --test --test-concurrency=1 tests/f03/*.test.mjs   # 72 tests / 71 pass / 1 fail, 3x identical
node --test --test-concurrency=1 tests/f01/*.test.mjs   # working tree: 69/71 (D-01-F03-2); fresh clone: 71/71
node --test --test-concurrency=1 tests/f02/*.test.mjs   # 38/38 (working tree and fresh clone)
pnpm lint && pnpm typecheck && pnpm test && pnpm format:check && pnpm build
pnpm install --frozen-lockfile
NODE_ENV=production pnpm test                           # 14 files / 64 tests pass
# fresh clone: git clone --no-hardlinks . <dir> && cd <dir> && pnpm install --frozen-lockfile \
#   && pnpm lint && pnpm typecheck && pnpm test && pnpm format:check && pnpm build \
#   && node --test --test-concurrency=1 tests/f01/*.test.mjs && node --test --test-concurrency=1 tests/f02/*.test.mjs
```
