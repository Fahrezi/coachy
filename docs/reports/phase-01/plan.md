# Phase 01 Plan — Scaffold + minimal app shell

## Goal
Stand up the whole repository skeleton so every later phase has a place to live: a pnpm
workspace with `apps/web`, `apps/api`, `packages/shared|fitness|planner|coach-engine|agent|storage`
and `db/migrations`, root tooling (eslint, prettier, vitest, scripts), a Cloudflare Worker
(Hono) that answers `GET /api/health` with a placeholder D1 binding, a React + Vite +
Tailwind PWA shell with routes Home/Plan/Reviews/Settings that shows the health result and
a development-only "Load demo profile" stub, plus a README with setup commands. No paid or
third-party hosted service is introduced.

## Spec Sources
- `COACH_APP_BUILD_PLAN_V2.md` Section "Phase 0: Scaffold" (workspace layout, tooling,
  scripts, `GET /api/health`, web page calling it, README, "no paid or third-party hosted
  service"; acceptance: install, test, lint, typecheck pass, `wrangler deploy --dry-run`
  succeeds, health result visible in browser).
- `COACH_APP_ROADMAP.md` Phase 1 row: "Scaffold — v2 Phase 0 — Keep the Worker minimal
  (health only) for now".
- `COACH_APP_BUILD_PLAN_V2.md` Section 2 "Repo layout (pnpm workspace)" and "What the
  owner's database stores (and nothing else)".
- `docs/reports/decisions.md` DR-01: Phase 1 adds routing and navigation (Home, Plan,
  Reviews, Settings) and a development-only "Load demo profile" stub.
- `COACH_APP_CLINE_PLAYBOOK.md` Section 7.2 "Step 1: Scaffold and app shell (#1)":
  branch `phase-01-scaffold`, Worker has only `GET /api/health`, add a `test:e2e` script
  placeholder; tester: clean clone, install, lint, typecheck, test, build; health route;
  shell routes render.
- `docs/workflow/TIMELINE.md` Phase 1 row.
- Precedence used: Roadmap > Review spec > Build Plan V2 > Addendum > Playbook. No
  contradiction found between these sources for Phase 1.
- Dependency rule source: `AGENTS.md` ("No new dependency without PM record in
  `docs/reports/decisions.md`"). Recorded as DR-06 (allowlist) and DR-07 (Phase 1 defaults).

## Scope In
- Root pnpm workspace, root `package.json` scripts, `tsconfig.base.json`, eslint flat
  config, prettier config + ignore, root vitest config, `.gitignore`.
- Placeholder workspace packages `packages/shared`, `packages/fitness`, `packages/planner`,
  `packages/coach-engine`, `packages/agent`, `packages/storage` (typed stub + one test each;
  real code arrives in later phases).
- `db/migrations` directory with a constraints README (no SQL migrations in Phase 1).
- `apps/api`: Cloudflare Worker with Hono, TypeScript strict, `GET /api/health`, D1 binding
  config with placeholder `database_id`, `wrangler.toml`, `wrangler deploy --dry-run` green.
- `apps/web`: React + Vite + TypeScript strict + Tailwind, PWA manifest + service worker +
  icons, router with `/`, `/plan`, `/reviews`, `/settings` + not-found, nav shell, Home page
  that calls `/api/health` and renders its result, dev-only "Load demo profile" stub in
  Settings, usable at 375 px.
- Root scripts: `dev`, `dev:web`, `dev:api`, `build`, `test`, `lint`, `typecheck`,
  `format:check`, `deploy:api`, `deploy:web`, `test:e2e` (placeholder).
- `README.md` with setup commands.

## Scope Out
- Any real training logic, schemas, storage, plan generation, rule engine, activity import,
  review UI, onboarding, dashboard, calendar, demo-data generator (Phases 2-11).
- Google login, D1 tables/migrations, Drive, Calendar, Strava, deployment, CSP, privacy
  page, CI files (Phases 12-17).
- Any AI code, settings, or gateway URL (Phases 18-23; roadmap AI-readiness checklist keeps
  them out of M1/M2).
- Database migrations or SQL (no tables exist in Phase 1).
- Playwright installation and real e2e suite (`test:e2e` is a placeholder in Phase 1).
- TanStack Query, Dexie, or other runtime libraries not needed by the shell.
- CORS headers on the Worker (dev uses a Vite proxy; production is same-origin).
- `.env` / `.env.example` and any secrets (Phase 1 needs none).

## Feature List
| Id | Feature | Allowed files | Depends on |
|---|---|---|---|
| F01 | Workspace + root tooling + placeholder packages | root `package.json`, `pnpm-workspace.yaml`, `tsconfig.base.json`, `eslint.config.js`, `.prettierrc.json`, `.prettierignore`, `.editorconfig`, `vitest.config.ts`, `.gitignore`, `packages/*/{package.json,tsconfig.json,src/index.ts,src/index.test.ts}`, `db/migrations/README.md`, `pnpm-lock.yaml` | none |
| F02 | API Worker: Hono + `GET /api/health` + D1 binding config | `apps/api/**`, root `vitest.config.ts`, root `package.json`, `pnpm-lock.yaml` | F01 |
| F03 | Web app baseline: Vite + React + Tailwind + router + nav shell | `apps/web/**`, root `vitest.config.ts`, root `package.json`, `pnpm-lock.yaml` | F01 |
| F04 | Web calls `/api/health`: zod-validated client, dev proxy, Home status | `apps/web/src/api/**`, `apps/web/src/routes/HomePage.tsx`, `apps/web/vite.config.ts`, `apps/web/package.json`, `pnpm-lock.yaml` | F02, F03 |
| F05 | PWA: manifest, icons, service worker, offline shell | `apps/web/public/**`, `apps/web/src/pwa/**`, `apps/web/vite.config.ts`, `apps/web/index.html`, `apps/web/package.json`, `pnpm-lock.yaml` | F03, F04 |
| F06 | Dev-only "Load demo profile" stub (DR-01) | `apps/web/src/dev/**`, `apps/web/src/routes/SettingsPage.tsx` | F03 |
| F07 | `test:e2e` placeholder + README setup commands | `README.md`, `scripts/test-e2e-placeholder.mjs`, root `package.json` | F01-F06 |

Ordering notes:
- F02 and F03 are independent of each other; F02 is scheduled first because F04 needs the
  API contract to exist before the client is written.
- One feature at a time, in id order, unless the orchestrator says otherwise.

## Interface Contracts

### Workspace packages
| Path | Package name | Notes |
|---|---|---|
| `apps/web` | `@coach/web` | React + Vite + Tailwind PWA |
| `apps/api` | `@coach/api` | Cloudflare Worker (Hono) |
| `packages/shared` | `@coach/shared` | Phase 2+ |
| `packages/fitness` | `@coach/fitness` | Phase 3+ (pure) |
| `packages/planner` | `@coach/planner` | Phase 4+ (pure) |
| `packages/coach-engine` | `@coach/coach-engine` | Phase 8+ (pure) |
| `packages/agent` | `@coach/agent` | Phase 18+ (pure) |
| `packages/storage` | `@coach/storage` | Phase 5+ |

Every package in Phase 1: `"private": true`, `"type": "module"`, `tsconfig.json` extending
`../../tsconfig.base.json` with `"noEmit": true`, a `typecheck` script (`tsc --noEmit`),
and `src/index.ts` exporting `export const PACKAGE_NAME = '<@coach/name>'` (placeholder,
replaced by real code in later phases). `apps/web` and `apps/api` also define `dev` and
`build`/`deploy` where the card requires it.

### Root scripts (exact names)
| Script | Command |
|---|---|
| `dev` | `pnpm -r --parallel --if-present run dev` (web 5173 + api 8787) |
| `dev:web` | `pnpm --filter @coach/web dev` |
| `dev:api` | `pnpm --filter @coach/api dev` |
| `build` | `pnpm -r --if-present run build` |
| `test` | `vitest run` (root vitest projects cover `apps/*` and `packages/*`) |
| `lint` | `eslint .` |
| `typecheck` | `pnpm -r run typecheck` |
| `format:check` | `prettier --check .` |
| `deploy:api` | `pnpm --filter @coach/api deploy` (owner-only; never run by agents) |
| `deploy:web` | `pnpm --filter @coach/web deploy` (owner-only; never run by agents) |
| `test:e2e` | `node scripts/test-e2e-placeholder.mjs` |

`apps/api` scripts: `dev` = `wrangler dev --port 8787`, `deploy` = `wrangler deploy`,
`typecheck` = `tsc --noEmit`.
`apps/web` scripts: `dev` = `vite`, `build` = `vite build`, `preview` = `vite preview`,
`deploy` = `wrangler pages deploy dist` (owner-only), `typecheck` = `tsc --noEmit`.

`prettier` ignores `docs/`, `memory-bank/`, `.commandcode/`, `*.md`, `pnpm-lock.yaml`,
`dist/`, `.wrangler/`, `coverage/`.

### API contract
- `GET /api/health` → `200`, `content-type: application/json; charset=UTF-8`, body exactly
  `{"status":"ok","service":"coach-api"}` (no timestamp, no user or request data).
- `apps/api/src/app.ts` exports `const app` (Hono instance with `Env` generic bound to the
  D1 binding `DB: D1Database`); `apps/api/src/routes/health.ts` exports the health route;
  `apps/api/src/index.ts` default-exports `app`. Tests call `app.request('/api/health')`.
- Unmatched routes and non-GET methods on `/api/health` use Hono's default `404`; they must
  never return `5xx`.
- No logging middleware, no `console.*` in request paths, no body/header logging.
- `apps/api/wrangler.toml`: `name = "coach-app-api"`, `main = "src/index.ts"`,
  `compatibility_date`, one binding
  `d1_databases = [{ binding = "DB", database_name = "coach-app-db", database_id = "00000000-0000-0000-0000-000000000000" }]`
  with an inline comment that the owner replaces the placeholder id. No `account_id`, no
  routes/zone, no secrets, no observability/cost flags.
- Agents may only run `wrangler deploy --dry-run` (project guard hook denies a real deploy).

### Web contract
- Routes: `/` → `HomePage`, `/plan` → `PlanPage`, `/reviews` → `ReviewsPage`,
  `/settings` → `SettingsPage`, `*` → `NotFoundPage`.
  Files: `apps/web/src/routes/{HomePage,PlanPage,ReviewsPage,SettingsPage,NotFoundPage}.tsx`.
- `apps/web/src/App.tsx` exports `AppRoutes` (the route tree, testable inside
  `MemoryRouter`) and default-exports `App` (`BrowserRouter` + `AppRoutes`).
- `apps/web/src/components/AppShell.tsx` exports `AppShell({ children })`: renders the
  heading, a `<nav>` with exactly four links — labels `Home`, `Plan`, `Reviews`, `Settings`
  to `/`, `/plan`, `/reviews`, `/settings` — marks the active link with
  `aria-current="page"`, and wraps page content in `<main>`.
- Each page renders one `<h1>` with its title (Home, Plan, Reviews, Settings, Not found) and
  honest placeholder text that the feature arrives in a later phase.
- 375 px: fluid layout only, no fixed width above 320 px, no horizontal scrolling, nav tap
  targets ≥ 44 px.
- `apps/web/index.html`: `<html lang="en">`, viewport meta, title `Running Coach`, no
  external `<script>`/`<link>`/font/CDN references.
- Router: `react-router-dom`, `BrowserRouter` in the app entry only (tests use
  `MemoryRouter`).

### Health client contract (F04)
`apps/web/src/api/health.ts` exports:
```ts
export const HEALTH_ENDPOINT = '/api/health';          // relative, same-origin
export const healthResponseSchema: z.ZodType<{ status: 'ok'; service: string }>;
export type HealthResult =
  | { state: 'ok'; service: string }
  | { state: 'error'; reason: 'timeout' | 'network' | 'bad-status' | 'invalid-response' };
export function fetchHealth(options?: { signal?: AbortSignal }): Promise<HealthResult>;
```
- Never throws; 5000 ms timeout via `AbortController`; non-2xx → `bad-status`; rejected
  fetch → `network`; non-JSON or schema mismatch → `invalid-response`; abort due to timeout
  → `timeout`; caller abort propagates without unhandled rejection.
- No `console.*` output; response body never logged.
- Vite dev proxy: `server.proxy['/api'] = { target: 'http://127.0.0.1:8787', changeOrigin: false }`.
- Home page states: loading `Checking API…`; ok `API: ok` + `service` rendered as text;
  error `API: unreachable (<reason>)`.

### PWA contract (F05)
- Options module `apps/web/src/pwa/pwaConfig.ts` exports `pwaManifest` and
  `runtimeCaching`; `apps/web/vite.config.ts` passes them to `vite-plugin-pwa`
  (`registerType: 'autoUpdate'`, `injectRegister` auto, `devOptions.enabled: false`).
- Manifest: `name` `Running Coach`, `short_name` `Coach`, `start_url` `/`, `scope` `/`,
  `display` `standalone`, `theme_color` and `background_color` valid 6-digit hex,
  `icons` 192×192 and 512×512 PNG at `apps/web/public/icons/icon-192.png` and
  `icon-512.png`, `type` `image/png`, `purpose` `any`.
- Workbox: precache the app shell; `navigateFallback: '/index.html'` with
  `navigateFallbackDenylist: [/^\/api\//]`; `runtimeCaching` contains a `NetworkOnly` rule
  whose `urlPattern` matches same-origin `/api/*`.
- Production build emits `dist/manifest.webmanifest`, `dist/sw.js`, `dist/icons/*`.
- No service worker in dev; no external origins requested at runtime.

### Dev-only demo stub contract (F06)
- `apps/web/src/dev/LoadDemoProfileStub.tsx` default-exports the component.
- Button label exactly `Load demo profile`; click writes
  `localStorage['coach.dev.demoProfileStub'] = '1'` and renders the text
  `Demo profile stub loaded — placeholder only, no training data`.
- Mounted in `SettingsPage.tsx` only inside an `import.meta.env.DEV` guard, so production
  build assets contain neither `Load demo profile` nor `coach.dev.demoProfileStub`.
- No network calls, no `console.*`, no fake training data, no health-data fields.

## Acceptance-to-Test Map
| Phase acceptance criterion | Feature | Test or command |
|---|---|---|
| clean clone → `pnpm install` succeeds | F01 | QA clean-clone install with committed lockfile |
| `pnpm lint` passes | F01 (+ every feature) | `pnpm lint` |
| `pnpm typecheck` passes | F01-F06 | `pnpm typecheck` (negative check: `any`/type error fails) |
| `pnpm test` passes | F01-F06 | `pnpm test` |
| `pnpm build` succeeds (playbook Step 1 tester) | F03-F06 | `pnpm build` |
| `wrangler deploy --dry-run` succeeds | F02 | `pnpm --filter @coach/api exec wrangler deploy --dry-run` (must include `--dry-run`) |
| `GET /api/health` returns the contract JSON | F02 | Vitest `app.request('/api/health')` + content-type/body assertions |
| health result visible in the browser | F04 | Home page test with mocked fetch + owner manual `pnpm dev` check |
| shell routes render (Home, Plan, Reviews, Settings) | F03 | `MemoryRouter` route tests for all four routes + not-found + nav |
| dev-only "Load demo profile" stub (DR-01) | F06 | jsdom test in dev, guard test, production-build string absence |
| `test:e2e` script placeholder | F07 | `pnpm test:e2e` exits 0 with placeholder notice |
| README setup commands | F07 | QA executes every documented command |
| PWA manifest + service worker present | F05 | `pnpm build` then assert `dist/manifest.webmanifest`, `dist/sw.js`, icons, precache contents |
| 375 px usable | F03 (+ F04-F06) | structural jsdom/static checks + owner manual browser check (documented) |
| D1 binding config with placeholder | F02 | `wrangler.toml` assertions + dry-run output lists binding `DB` |
| no paid or third-party hosted service | all | DR-06 dependency allowlist check; no external origins in web source/index.html/dist CSS |
| Worker minimal: health only, no logging | F02 | route table review + zero-console spy test |

## Risks
- `pnpm install` needs registry network access. If the machine is offline the phase blocks;
  that is an owner action, not something agents can work around.
- Toolchain versions: Tailwind v4 (`@tailwindcss/vite`) and `vite-plugin-pwa` require a
  current Node (≥ 20) and pnpm. If install/version conflicts appear, the developer stops and
  reports instead of silently downgrading to another library.
- `wrangler deploy --dry-run` is normally offline and auth-free, but some wrangler versions
  may ask for a login. The guard hook denies a real deploy. If dry-run demands auth, record
  it as an owner action and keep the rest of the phase moving.
- `wrangler.toml` uses a placeholder `database_id`; it is only valid for dry-run. The owner
  replaces it when D1 is created in Phase 12.
- Production elimination of the dev-only demo stub depends on bundler dead-code removal of
  `import.meta.env.DEV`; the card names the dynamic-import pattern if the static form leaks
  the string into `dist`.
- 375 px and offline checks have no automated browser in Phase 1 (`test:e2e` is a
  placeholder). Evidence is structural tests plus a documented owner manual check; real
  Playwright coverage arrives with the review/onboarding phases.
- `pnpm -r --if-present run build` produces no output before F02/F03 exist; that is not a
  build failure and must not be reported as passing evidence for the build.
- Placeholder packages start as near-empty stubs; Phase 2+ replaces `src/index.ts`, so no
  Phase 1 worker/web code may import them yet.

## Owner Decisions Needed
Not blocking; PM proceeds with the recommended defaults below and states them in DR-06/DR-07.
- **Web hosting target for `deploy:web`**: spec names the script but not the host.
  Recommended default: Cloudflare Pages via `wrangler pages deploy dist` with placeholder
  project `coach-app-web` (free tier, no paid service). Agents never run it.
- **Owner manual checks (optional, recorded in `docs/reports/owner-actions.md`)**: after
  `pnpm dev`, confirm the health result is visible in a browser; confirm the shell is usable
  at 375 px (devtools device toolbar); confirm the installed PWA opens while offline.
- **Prerequisites on the owner machine**: Node ≥ 20 and pnpm enabled through corepack. No
  secrets or `.env` are needed in Phase 1.
- Nothing in Phase 1 is a behavior-changing spec contradiction, so the phase is not blocked.
