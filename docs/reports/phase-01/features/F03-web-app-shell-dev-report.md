# F03 Developer Report

## Task
F03 — Web app baseline: Vite + React + Tailwind + router + nav shell (`apps/web`, package
`@coach/web`).

## Status: READY FOR QA (DR-09 applied — blocker cleared, AC-F03-1..AC-F03-10 green except the owner manual 375 px check)

Round 1 stopped on AC-F03-9 (`pnpm typecheck`) because `react@19.3.1` ships no type
declarations and DR-06 did not allowlist `@types/react` / `@types/react-dom` for `apps/web`
(67 `TS7016`/`TS7026` errors). PM resolved it in `docs/reports/decisions.md` **DR-09** and in
the card's "PM Update — DR-09 dependency decision (resume F03)" (F03 stayed the current
feature; no gate, rework loop 0, no acceptance criterion changed).

**Round 2 (this report) applied DR-09 exactly:** three `apps/web` **dev**Dependencies added —
`@types/react ^19.3.4` (resolved 19.3.4), `@types/react-dom ^19.3.0` (resolved 19.3.0),
`wrangler ^4.173.1` (resolved 4.173.1, same range as `apps/api`). **No source file was
changed**; the React type packages are compile-time only and the production bundle is
byte-identical to round 1 (same asset hashes `index-BRBo_7oC.css` / `index-597YS5cp.js`).
`pnpm lint`, `pnpm typecheck` (8 `Done` lines, exit 0), `pnpm test` (14 files / 64 tests),
`pnpm format:check` and `pnpm build` all pass from the repo root — see Commands Run.

No `wrangler` command was run, and the `deploy` / `deploy:web` script texts were not changed.

## Files Changed
New files (all inside the card's Allowed Files):
- `apps/web/package.json` — `@coach/web`, private, `type: module`; scripts `dev` (`vite`),
  `build` (`vite build`), `preview` (`vite preview`), `typecheck` (`tsc --noEmit`), plus
  `deploy` (`wrangler pages deploy dist`, owner-only, per plan §Root scripts / DR-07).
  Runtime deps: `react ^19.3.1`, `react-dom ^19.3.1`, `react-router-dom ^7.18.7`.
  Dev deps: `@tailwindcss/vite ^4.3.5`, `@testing-library/react ^16.3.3`, `@types/react
  ^19.3.4` (added round 2, DR-09 A), `@types/react-dom ^19.3.0` (added round 2, DR-09 A),
  `@vitejs/plugin-react ^5.2.0`, `jsdom ^31.3.0`, `tailwindcss ^4.3.5`, `vite ^7.3.8`,
  `vitest ^3.2.7`, `wrangler ^4.173.1` (added round 2, DR-09 B). Every name is DR-06 or
  DR-09 allowlisted; nothing outside those three additions was installed.
- `apps/web/tsconfig.json` — extends `../../tsconfig.base.json`; `lib: ["ES2022", "DOM",
  "DOM.Iterable"]`, `types: ["vite/client"]`, `jsx: "react-jsx"`, `noEmit`,
  `include: ["src", "vite.config.ts"]`.
- `apps/web/index.html` — `<html lang="en">`, `<meta name="viewport"
  content="width=device-width, initial-scale=1">`, `<title>Running Coach</title>`, single
  `<script type="module" src="/src/main.tsx">`, `#root` div; no external script/link/font/CDN.
- `apps/web/vite.config.ts` — `plugins: [react(), tailwindcss()]` only (Tailwind v4 via
  `@tailwindcss/vite`, no PostCSS, no `tailwind.config.js`). F04 adds the proxy, F05 the PWA.
- `apps/web/src/index.css` — `@import 'tailwindcss';` (see Assumption 4 on quote style).
- `apps/web/src/main.tsx` — mounts `<App />` into `#root` via `createRoot` + `StrictMode`,
  imports `./index.css`; throws (no console output) if `#root` is missing; no service worker,
  no analytics, no console calls.
- `apps/web/src/App.tsx` — `export function AppRoutes()` (pathless layout route
  `<ShellLayout>` rendering `<AppShell><Outlet /></AppShell>` with children `/`, `/plan`,
  `/reviews`, `/settings`, `*`) and `export default function App()` =
  `<BrowserRouter><AppRoutes /></BrowserRouter>`.
- `apps/web/src/components/AppShell.tsx` — `export function AppShell({ children })`: `<header>`
  with the app name `Running Coach` (plain text, no link), `<nav aria-label="Primary">` with
  exactly four `<NavLink>`s (`Home` `/`, `Plan` `/plan`, `Reviews` `/reviews`, `Settings`
  `/settings`, `end` on `/` so Home is not active on nested routes; react-router sets
  `aria-current="page"` on the active link), `<main>` wrapping children. Fluid layout, nav
  links carry `min-h-11` (44 px) tap targets, nav wraps with `flex-wrap`.
- `apps/web/src/routes/{HomePage,PlanPage,ReviewsPage,SettingsPage,NotFoundPage}.tsx` — one
  default-exported component each; exactly one `<h1>` (`Home`, `Plan`, `Reviews`, `Settings`,
  `Not found`), one placeholder paragraph stating the feature arrives in a later phase, no
  links/buttons/images/tables, no data.
- Colocated tests: `apps/web/src/App.test.tsx`, `apps/web/src/components/AppShell.test.tsx`,
  `apps/web/src/routes/pages.test.tsx`, `apps/web/src/source-scan.test.ts`.
- `pnpm-lock.yaml` — updated by `pnpm install`. Round 1 touched only the `apps/web` importer;
  round 2 adds `@types/react 19.3.4`, `@types/react-dom 19.3.0(@types/react@19.3.4)` and
  `wrangler ^4.173.1` to the `apps/web` importer (plus the peer-variant link for
  `react-router-dom`/`@testing-library/react`, which now resolve against the installed
  `@types/react@19.3.4`). `apps/api` importer is unchanged. `wrangler` resolves to a **single
  version, `4.173.1`**, in both importers (two peer-variant snapshots of the same
  `wrangler@4.173.1` — one with `jiti/jsdom/lightningcss`, one without — no second wrangler
  version in the tree; `grep -nE '^  wrangler@' pnpm-lock.yaml` → only `wrangler@4.173.1`).

Modified:
- `vitest.config.ts` (root) — `apps/web` project now gets `environment: 'jsdom'`
  (`jsdomProjects = new Set(['apps/web'])`), and `test.env: { NODE_ENV: 'test' }` (see
  Assumption 3). Project collection, names and the `node` default are unchanged.

Not changed: root `package.json` (no script wiring was needed — `dev:web`, `build`, `test`,
`typecheck`, `deploy:web` already exist from F01), `apps/web/vitest.config.ts` (not needed).
No `tests/**`, `e2e/**`, PM docs, memory-bank, `.openidea/`, `.commandcode/`, specs, `.env`
or QA files were touched; this report is the only file written under `docs/reports/`.

### Round 2 delta (DR-09 resume) — exactly three edits, all in Allowed Files
1. `apps/web/package.json` — three lines added to `devDependencies`, alphabetical position,
   no other key touched: `"@types/react": "^19.3.4"`, `"@types/react-dom": "^19.3.0"`,
   `"wrangler": "^4.173.1"`.
2. `pnpm-lock.yaml` — regenerated by `pnpm install` (see Files Changed note above).
3. `docs/reports/phase-01/features/F03-web-app-shell-dev-report.md` — this report.

**No file under `apps/web/src`, `apps/web/tsconfig.json`, `apps/web/index.html`,
`apps/web/vite.config.ts`, root `vitest.config.ts` or root `package.json` was modified in
round 2.** `apps/web` `deploy` (`wrangler pages deploy dist`) and root `deploy:web`
(`pnpm --filter @coach/web deploy`) are byte-identical to round 1. `git status --short`
after round 2 shows the same file set as before it (only `apps/web/` untracked tree,
`pnpm-lock.yaml` + `vitest.config.ts` modified, plus PM/owner-owned docs I did not touch).

## How To Run
```sh
pnpm install
pnpm lint
pnpm typecheck
pnpm test
pnpm format:check
pnpm build
pnpm dev:web          # http://127.0.0.1:5173 (Vite default port 5173)
# owner-only, never run by agents:
# pnpm deploy:web
```

## Tests Added
**Round 2 added no tests and changed no test**: the DR-09 delta is dependency-only
(`@types/react`, `@types/react-dom`, `wrangler`) and needed no source or test change. The
suite is identical to round 1 — 35 web tests in 4 colocated files, 64 tests / 14 files across
the workspace, all passing (see Commands Run §Round 2).

Round 1: 35 new web tests in 4 colocated files (all passing):
- `apps/web/src/App.test.tsx` (13): each of `/`, `/plan`, `/reviews`, `/settings` renders its
  single `<h1>`, `<main>` present, and only its own nav link has `aria-current="page"`;
  `/nope` renders `Not found` with the 4-item nav and no active link; boundary paths
  `/plan/`, `/reviews/`, `/settings/`, `/plan/extra`, `/plan/deep/nested`, `/nope/deeper`
  render a single heading from the contract set, 4 links, `<main>`, no crash; console spies
  (`log/info/warn/error/debug`) across all 5 routes are never called (AC-F03-10); default
  `App` export renders with the router in place.
- `apps/web/src/components/AppShell.test.tsx` (8): header shows `Running Coach` and contains
  no link; exactly four links in the whole document with labels `Home`/`Plan`/`Reviews`/
  `Settings` and hrefs `/`, `/plan`, `/reviews`, `/settings`; children render inside `<main>`;
  `aria-current="page"` only on the matching route link for all four paths; Home stays
  inactive on `/plan`.
- `apps/web/src/routes/pages.test.tsx` (5): each page component renders exactly one `<h1>`
  with its title, exactly one paragraph mentioning "later phase", and no link/image/table/
  button (honest placeholder content).
- `apps/web/src/source-scan.test.ts` (9): scans every non-test file under `apps/web/src`
  (glob `./**/*.{ts,tsx,css}`, `!./**/*.test.{ts,tsx}`, `?raw`) and asserts: the expected 9
  source files are covered; no `fetch(`/`XMLHttpRequest`/`WebSocket`/`sendBeacon`; no
  `localStorage`/`sessionStorage`/`indexedDB`/`document.cookie`; no `console.`; no
  `dangerouslySetInnerHTML`/`innerHTML`/`insertAdjacentHTML`; no `http://`/`https://`/`//cdn`;
  no fixed pixel width above 320 px (`w-[Npx]` / `width: Npx`); `AppShell.tsx` carries
  `min-h-11`/`min-h-[44px]`/`min-h-[2.75rem]`; nav labels are static JSX text.
  (AC-F03-8, AC-F03-6 source side, AC-F03-7 structural side, XSS surface.)

No test was weakened, skipped, or focused. QA-owned paths were not touched.

## Commands Run

### Round 2 (DR-09 applied) — current evidence, all at repo root
Environment: Node v22.19.0, pnpm 10.18.0, macOS, branch `phase-01-scaffold`.

| Command | Result | Last output lines |
|---|---|---|
| `pnpm install` | PASS (exit 0) | `Scope: all 9 workspace projects` / `Packages: +6 -3` / `Progress: resolved 438, reused 341, downloaded 0, added 6, done` / `Done in 9.7s using pnpm v10.18.0`; warnings unchanged from round 1: deprecated `eslint@9.39.5` + `1 deprecated subdependencies found: node-domexception@1.0.0`, `apps/api └─┬ wrangler 4.173.1 └─┬ @cloudflare/workers-utils 0.64.0 └── ✕ unmet peer vitest@"^4.1.0 \|\| ^5.0.0": found 3.2.7` (`B-01-05`), `Ignored build scripts: workerd` (`B-01-03`) |
| `pnpm install --frozen-lockfile` | PASS (exit 0) | `Lockfile is up to date, resolution step is skipped` / `Already up to date` / `Done in 422ms using pnpm v10.18.0` |
| `pnpm lint` | PASS (exit 0) | `> coach-app@0.0.0 lint …` / `> eslint .` — no findings |
| `pnpm typecheck` | **PASS (exit 0) — 8 `Done` lines** | `Scope: 8 of 9 workspace projects` / `packages/coach-engine typecheck: Done` / `packages/agent typecheck: Done` / `apps/api typecheck: Done` / `apps/web typecheck: Done` / `packages/fitness typecheck: Done` / `packages/planner typecheck: Done` / `packages/shared typecheck: Done` / `packages/storage typecheck: Done` (count = 8: 6 `packages/*` + `apps/api` + `apps/web`, `B-01-01` check) |
| `pnpm test` | PASS (exit 0) | `✓ \|apps/web\| src/source-scan.test.ts (9 tests)` / `✓ \|apps/web\| src/routes/pages.test.tsx (5 tests)` / `✓ \|apps/web\| src/components/AppShell.test.tsx (8 tests)` / `✓ \|apps/web\| src/App.test.tsx (13 tests)` / `Test Files  14 passed (14)` / `Tests  64 passed (64)` / `Duration  2.05s` |
| `pnpm format:check` | PASS (exit 0) | `Checking formatting...` / `All matched files use Prettier code style!` |
| `pnpm build` | PASS (exit 0) | `apps/web build$ vite build` / `vite v7.3.8 building client environment for production...` / `✓ 47 modules transformed.` / `dist/index.html 0.40 kB │ gzip: 0.27 kB` / `dist/assets/index-BRBo_7oC.css 6.49 kB │ gzip: 2.12 kB` / `dist/assets/index-597YS5cp.js 263.85 kB │ gzip: 83.73 kB` / `✓ built in 768ms` / `apps/web build: Done` |

No `wrangler` command was run in either round. `apps/web` `deploy` and root `deploy:web`
scripts are textually unchanged.

Lockfile consistency check (round 2):
```
$ grep -nE "^  wrangler@" pnpm-lock.yaml
2093:  wrangler@4.173.1:
3982:  wrangler@4.173.1(@types/node@26.6.12)(vitest@3.2.7(...)(jsdom@31.3.0)(lightningcss@1.33.0)):
```
Single resolved version `wrangler@4.173.1`; `apps/web` importer carries
`wrangler: specifier ^4.173.1, version 4.173.1(@types/node@26.6.12)(vitest@3.2.7(...))`, the
same range and resolution as `apps/api`. `apps/web/node_modules/.bin/` now contains
`wrangler` (present, never executed).

### Round 1 (kept for history) — evidence before DR-09
| Command | Result | Last output lines |
|---|---|---|
| `pnpm install` | PASS (exit 0) | `Packages: +116 -13` … `Done in 10.9s using pnpm v10.18.0`; warnings: deprecated `eslint@9.39.5`, pre-existing `apps/api … unmet peer vitest@"^4.1.0 \|\| ^5.0.0": found 3.2.7` (`B-01-05`), `Ignored build scripts: workerd` (`B-01-03`) |
| `pnpm install --frozen-lockfile` | PASS (exit 0) | `Lockfile is up to date…` / `Done in 439ms using pnpm v10.18.0` |
| `pnpm lint` | PASS (exit 0) | `> eslint .` — no findings |
| `pnpm test` | PASS (exit 0) | `Test Files  14 passed (14)` / `Tests  64 passed (64)` |
| `pnpm format:check` | PASS (exit 0) | `All matched files use Prettier code style!` |
| `pnpm build` | PASS (exit 0) | `✓ built in 764ms` / `apps/web build: Done` (same asset hashes as round 2) |
| `pnpm typecheck` | **FAIL (exit 2) — was BLOCKED** | 67 `error TS7016`/`TS7026` in `apps/web` (missing `react` / `react/jsx-runtime` declarations); `apps/web typecheck: Failed`; 7 other projects `Done`; `ERR_PNPM_RECURSIVE_RUN_FIRST_FAIL @coach/web@0.0.0 typecheck: \`tsc --noEmit\`` — resolved in round 2 by DR-09 |

### Build artifact checks (AC-F03-5, AC-F03-6) — throwaway Node script, repo untouched
| Check | Observed |
|---|---|
| `dist/index.html` exists | yes (396 B) |
| JS asset | `apps/web/dist/assets/index-597YS5cp.js` (263 852 B) |
| CSS asset | `apps/web/dist/assets/index-BRBo_7oC.css` (6 486 B) |
| CSS contains Tailwind utilities used by the shell | `.flex` true, `.flex-wrap` true, `.min-h-11` true, `.w-full` true |
| built HTML: `<html lang="en">`, viewport meta, `<title>Running Coach</title>` | all true |
| no external origin in built HTML | true (`http(s)://` / `//cdn`: none) |
| no external origin in built CSS | true (`https?://` matches: `[]`) |
| external strings in built JS (not in AC-F03-6 scope) | 7 library-internal constants: `https://react.dev/errors/`, `https://reactrouter.com/en/main/routers/picking-a-router.`, `http://www.w3.org/2000/svg`, `…/1998/Math/MathML`, `…/1999/xlink`, `…/XML/1998/namespace`, `http://localhost` — message/namespace strings only, never requested |
| `apps/web/dist/` is gitignored | `git check-ignore -v apps/web/dist/index.html` → `.gitignore:2:dist/` |

### Dev server probe (`pnpm dev:web` equivalent) — non-required check
`pnpm --filter @coach/web exec vite --port 5173 --strictPort --host 127.0.0.1` →
`VITE v7.3.8  ready in 241 ms`, `Local: http://127.0.0.1:5173/`; `GET /` → `HTTP 200`
(source `index.html` with the Vite client script injected); `GET /src/main.tsx` → `HTTP 200`
(module transform ok). Server stopped afterwards (`pgrep` → no `vite --port 5173` process).

### DR-09 resolution record (round 2 — supersedes the round 1 scratchpad probe)
Round 1 proved the fix in a throwaway copy (`webtypes-probe/`, repo untouched) because DR-06
did not allow the packages. DR-09 approved them, and round 2 applied them **in the repo**:

| Package | Range added | Resolved in lockfile | Scope | License |
|---|---|---|---|---|
| `@types/react` | `^19.3.4` | `19.3.4` | `apps/web` devDependencies | MIT (DefinitelyTyped) |
| `@types/react-dom` | `^19.3.0` | `19.3.0(@types/react@19.3.4)` | `apps/web` devDependencies | MIT (DefinitelyTyped) |
| `wrangler` | `^4.173.1` | `4.173.1` (same as `apps/api`) | `apps/web` devDependencies | MIT |

Both `@types` ranges were served exactly as approved (no fallback to another 19.x needed).
Nothing else was added: no `@types/node`, no `@types/react-router-dom`, no `@types/jsdom`, no
`@testing-library/jest-dom`, no `typescript` declaration in `apps/web`, no root or `packages/*`
dependency, no runtime dependency (`apps/web` runtime deps are unchanged: `react`,
`react-dom`, `react-router-dom`).

Bundle-equivalence evidence (type packages are erased): built assets in round 2 are the same
files as round 1 — `dist/index.html` 396 B, `dist/assets/index-BRBo_7oC.css` 6 486 B,
`dist/assets/index-597YS5cp.js` 263 852 B. Re-checked external origins on the fresh build:
`grep -coE "https?://|//cdn"` → `0` for `dist/index.html` and `0` for the CSS asset.

### Acceptance criteria status
| Id | Criterion | Status | Evidence |
|---|---|---|---|
| AC-F03-1 | four routes render `<h1>` + matching `aria-current="page"` | PASS | `App.test.tsx` (4 route cases), `AppShell.test.tsx` (4 route cases) |
| AC-F03-2 | unknown path renders `Not found`, nav still shown | PASS | `App.test.tsx` `/nope` case |
| AC-F03-3 | nav has exactly four links with contract labels + hrefs | PASS | `App.test.tsx` `getAllByRole('link')`, `AppShell.test.tsx` label/href assertions |
| AC-F03-4 | one `<h1>` per page and `<main>` present | PASS | `App.test.tsx`, `pages.test.tsx`, `AppShell.test.tsx` |
| AC-F03-5 | `pnpm build` emits `dist/index.html` + JS + CSS; CSS has `.flex` | PASS | build output + artifact checks table |
| AC-F03-6 | no external-origin URL in `index.html`, built HTML, built CSS | PASS | `source-scan.test.ts` + artifact checks table (see JS note: library strings only) |
| AC-F03-7 | no fixed width > 320 px, nav tap targets ≥ 44 px, manual 375 px check | PARTIAL (structural PASS; manual check is an owner action) | `source-scan.test.ts`, `AppShell.tsx` `min-h-11`; no browser harness in Phase 1 → owner manual check (devtools device toolbar at 375 px) still open, per DR-07 |
| AC-F03-8 | no `fetch(`/`XMLHttpRequest`/`localStorage` in `apps/web/src` | PASS | `source-scan.test.ts` (network + storage scans) |
| AC-F03-9 | `pnpm lint`, `pnpm typecheck`, `pnpm test` pass from the root | **PASS** | round 2: `pnpm lint` exit 0; `pnpm typecheck` exit 0 with 8 `Done` lines (`apps/web typecheck: Done`); `pnpm test` exit 0 (14 files / 64 tests); `pnpm format:check` exit 0; `pnpm build` exit 0 — see Commands Run §Round 2 |
| AC-F03-10 | rendered shell produces no `console.*` output | PASS | console spies in `App.test.tsx` + `console.` source scan |

## Assumptions
1. **Versions chosen inside DR-06 names (PM information, no new dependency):**
   - `vite ^7.3.8` and `@vitejs/plugin-react ^5.2.0`, **not** the registry `latest`
     (`vite@8.4.4` with `@vitejs/plugin-react@6.3.1`). Reason: the root `vitest@3.2.7`
     fixed by F01/DR-06 depends on `vite ^5 || ^6 || ^7`; picking Vite 8 would put two Vite
     majors in the tree and risk the web project's `vite.config.ts` being loaded by a
     different Vite than the app builds with. `@vitejs/plugin-react@5.2.0` supports
     `vite ^4.2 || ^5 || ^6 || ^7 || ^8`, and `@tailwindcss/vite@4.3.5` supports
     `vite ^5.2 || ^6 || ^7 || ^8`. Same reasoning style as DR-08 (`hono` 4.x over 5.x).
   - `react`/`react-dom ^19.3.1`, `react-router-dom ^7.18.7`, `tailwindcss` /
     `@tailwindcss/vite ^4.3.5`, `@testing-library/react ^16.3.3`, `jsdom ^31.3.0`,
     `vitest ^3.2.7` (same version as root/`apps/api`).
   - `typescript` is **not** declared in `apps/web` (same as `apps/api` and `packages/*`):
     `pnpm -r run typecheck` resolves `tsc` from the root `node_modules/.bin`, which avoids a
     second TypeScript copy. DR-06 allows it either way; say the word if PM wants it explicit.
2. **`deploy` script added per plan §Root scripts** (`"deploy": "wrangler pages deploy dist"`,
   DR-07), even though REQ-F03-1 lists only `dev`/`build`/`preview`/`typecheck`. It satisfies
   the root `deploy:web` contract (`pnpm --filter @coach/web deploy`). DR-09 §B resolved the
   round 1 resolution caveat: `wrangler ^4.173.1` is now an `apps/web` devDependency, so
   `apps/web/node_modules/.bin/wrangler` exists and the script text is unchanged. Owner-only
   and never run by agents — no wrangler command was executed in round 2, and `pnpm deploy:web`
   was not run.
3. **`test.env: { NODE_ENV: 'test' }` added to the root `vitest.config.ts`** (beyond pure
   "project registration"). Reason: this sandbox exports `NODE_ENV=production` in the shell,
   which made Vitest load React's **production** build in tests, so
   `@testing-library/react` crashed with `TypeError: React.act is not a function`
   (`react-dom-test-utils.production.js:20`, 26 failures). With `env: { NODE_ENV: 'test' }`
   all 64 tests pass. It is deterministic for every project and independent of the ambient
   shell. **PM accepted this for F03** (card "PM Update — DR-09", scope clarification 1); QA
   still verifies `pnpm test` with and without an ambient `NODE_ENV=production`.
4. **`index.css` uses single quotes: `@import 'tailwindcss';`.** Prettier (root
   `.prettierrc.json`, `"singleQuote": true`, F01-owned, outside my allowed files) rewrote the
   double-quoted form on format, and `pnpm format:check` requires the single-quoted form. Tailwind
   v4 accepts both (build proves it: CSS emitted with utilities). REQ-F03-3 quotes the
   double-quote spelling literally — flagging so QA's static check matches the semantic
   requirement (`@import` of `tailwindcss`) rather than the quote character. **PM accepted this
   for F03** (card "PM Update — DR-09", scope clarification 2): REQ-F03-3 is semantic, QA
   matches the `@import` of `tailwindcss`, not the quote character.
5. **Layout route + `<Outlet />`**: `AppRoutes` wraps children in a pathless
   `<Route element={<ShellLayout />}>` whose `ShellLayout` renders `<AppShell><Outlet /></AppShell>`.
   This keeps `AppShell`'s contract exactly `AppShell({ children })` while satisfying
   "route tree renders pages inside `AppShell` (layout route or wrapper)".
6. **`aria-current="page"` comes from `NavLink`'s documented default** (react-router 7 sets
   it on the active link); `end` is set on `/` so Home is not active on `/plan` etc. Verified
   by tests for all four routes.
7. **No `max-w-*` on `<main>`.** `<main className="w-full flex-1 px-4 py-6">` — deliberately
   fluid with no width cap so no static "fixed width" check can flag it. On wide screens the
   content column spans the viewport; a capped column can be added later behind an explicit
   card requirement.
8. **`NotFoundPage` text mentions "later phase" too**, so a literal reading of REQ-F03-7
   (placeholder text on every page) holds for all five pages.
9. **jsdom does not apply CSS**; 375 px is a structural proof only (see AC-F03-7/DR-07).
10. **Trailing-slash behaviour is asserted permissively** (`/plan/` renders one of the contract
    headings, no crash) exactly as the card's boundary requirement allows, rather than pinning
    react-router's normalisation.
11. Root `package.json` needed no change: `dev:web`, `build`, `test`, `typecheck`,
    `format:check`, `deploy:web` already match the plan contract from F01.

## Known Gaps
1. **CLOSED (round 2, DR-09 A)** — AC-F03-9 typecheck: `@types/react ^19.3.4` and
   `@types/react-dom ^19.3.0` are now `apps/web` devDependencies; `pnpm typecheck` exits 0
   with 8 `Done` lines (`apps/web typecheck: Done`). No source change was needed — the 67
   `TS7016`/`TS7026` errors disappeared with the type packages alone, as the round 1 probe
   predicted.
2. **CLOSED (round 2, DR-09 B)** — `pnpm deploy:web` wrangler resolution: `wrangler ^4.173.1`
   is now an `apps/web` devDependency at the same range as `apps/api`;
   `apps/web/node_modules/.bin/wrangler` exists and `pnpm-lock.yaml` resolves a single
   `wrangler@4.173.1`. The `deploy` and `deploy:web` script texts are unchanged. Owner-only:
   the script was **not** executed (no wrangler command in either round).
3. **375 px manual browser check not performed** (no browser harness in Phase 1, DR-07);
   owner action `OA-02` to confirm at 375 px in devtools device toolbar after `pnpm dev:web`.
   AC-F03-7 structural side is PASS.
4. **ACCEPTED per PM note (DR-09 scope clarification 2)** — `index.css` uses single quotes
   (`@import 'tailwindcss';`); REQ-F03-3 is read semantically (see Assumption 4).
5. **ACCEPTED per PM note (DR-09 scope clarification 1)** — `test.env: { NODE_ENV: 'test' }`
   stays in the root `vitest.config.ts` (see Assumption 3); QA re-checks `pnpm test` with and
   without an ambient `NODE_ENV=production`.
6. JS bundle contains library-internal URL strings (React error-doc links, XML namespace
   URIs, React Router warning text). AC-F03-6 scopes the check to `index.html`, built HTML
   and built CSS, which are clean; nothing in `apps/web/src` performs a network request.
7. Pre-existing observations unchanged: `Ignored build scripts: workerd` (`B-01-03`), unmet
   peer `vitest` from `@cloudflare/workers-utils` (`B-01-05`), deprecated `eslint@9.39.5`
   notice printed by pnpm. Non-fatal notice in round 2's install output: `1 deprecated
   subdependencies found: node-domexception@1.0.0` — a pre-existing transitive of
   `formdata-node@4.4.1` (wrangler's form-data stack) that is already in the committed
   lockfile from F02 (`git show HEAD:pnpm-lock.yaml | grep -c node-domexception` → 3), so it
   is **not** introduced by this round's three additions; observation only.
8. `apps/web/dist/` is present locally from the build (gitignored, already covered by
   `.gitignore:2:dist/`).
9. `pnpm install` pruned/added packages (`+6 -3`) because the three devDependencies add one
   type package pair and re-link wrangler into the `apps/web` importer; no other importer
   entry changed (`apps/api` importer byte-identical to round 1).

## Safety-Critical Code To Review
- **Privacy boundary (flagged for QA):** no network, storage, or third-party origin in
  `apps/web/src` — `source-scan.test.ts` asserts absence of `fetch(`/`XMLHttpRequest`/
  `WebSocket`/`sendBeacon`, `localStorage`/`sessionStorage`/`indexedDB`/`document.cookie`,
  `console.`, and `http(s)://`/`//cdn`; the built HTML/CSS contain no external origin.
- **XSS surface (flagged for QA):** `source-scan.test.ts` asserts no
  `dangerouslySetInnerHTML`/`innerHTML`/`outerHTML`/`insertAdjacentHTML`; every nav label and
  page string is static JSX text (no dynamic/data-driven content in this feature).
- **Route-boundary robustness:** unknown, trailing-slash and nested paths render a single
  contract heading with the nav intact (no error boundary needed, no crash, no 5xx-equivalent).
- **Test-only environment pin:** `test.env: { NODE_ENV: 'test' }` in the root
  `vitest.config.ts` is the difference between passing and failing web tests in any shell that
  exports `NODE_ENV=production`; QA should re-run `pnpm test` with and without an ambient
  `NODE_ENV=production` to confirm.
- **Dependency boundary (flagged for QA, round 2):** the only dependency delta is three
  `apps/web` devDependencies approved by DR-09 (`@types/react ^19.3.4`, `@types/react-dom
  ^19.3.0`, `wrangler ^4.173.1`). Both `@types` packages are compile-time only — the built
  bundle is byte-identical to round 1 (`index-597YS5cp.js` 263 852 B, `index-BRBo_7oC.css`
  6 486 B). `wrangler` is present for the owner-only `deploy` script and is still never
  invoked by agents: **no wrangler command (including `--dry-run`) was run in round 2**, and
  `pnpm deploy:web` / `pnpm deploy:api` were not run.
- No parsers, pain rules, adjustment validation, guardrails, or AI code exist in F03. No
  `.env`, secret, deploy, or remote command was touched. Only `pnpm install`, the local check
  scripts (`lint`, `typecheck`, `test`, `format:check`, `build`) and, in round 1, local `vite`
  dev/build plus scratchpad probes were run.
