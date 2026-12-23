# Running Coach

Running Coach is a single-user training app for one runner, laid out as one workspace: a
React + Vite + Tailwind PWA in `apps/web`, a Cloudflare Worker API in `apps/api`, six domain
packages under `packages/*`, and `db/migrations` for the D1 schema notes. The web shell still
routes Home, Plan, Reviews and Settings, the Home page calls `GET /api/health`, and the
Worker serves only that health route. After Phase 2, `packages/shared` holds the zod schemas,
the units and date helpers, and the versioned review enums with their English translation
file, while `packages/storage` defines the `StorageAdapter` interface and `mergeRecords`.
Phases 3 and 4 turned two more packages into real code: `packages/fitness` is the pure
fitness model (VDOT from a race result, baseline selection and smoothing, equivalent times,
training paces, goal feasibility, volume readiness), and `packages/planner` is the pure
template engine and plan generator (`parseTemplate`, `generatePlan` with its four warnings,
`diffPlans`, `rebaselinePlan`) with the built-in `templates/` marathon template.
`packages/coach-engine` is now the pure rule-engine package: frozen `ENGINE_CONFIG`, the
adjustment pipeline (`proposeAdjustment`, `validateAdjustment`, `applyAdjustment` with diff
and undo) and its guardrails. One package (`agent`) is still a placeholder, and no UI flow,
local database, activity import, rule engine evaluation or AI ships yet.

## Prerequisites

- Node.js 20 or newer (the root `package.json` declares `engines.node` as `>=20`).
- Package manager: corepack-managed pnpm (`pnpm@10.18.0`, pinned as `packageManager` in the
  root `package.json`).
- No secrets and no `.env` files are needed in Phase 1.

## Install

```sh
pnpm install
```

## Run both dev servers

```sh
pnpm dev
```

This runs every workspace `dev` script in parallel: the web app on port **5173**
(`http://localhost:5173`) and the API Worker on port **8787**
(`http://localhost:8787`, health route `GET http://localhost:8787/api/health`). In dev the
web app proxies `/api` requests to the Worker, so the Home page shows the health result on
`http://localhost:5173`.

## Run one app in dev

```sh
pnpm dev:web
pnpm dev:api
```

- `pnpm dev:web` — Vite dev server for `@coach/web` on port 5173.
- `pnpm dev:api` — local Worker for `@coach/api` on port 8787.

## Checks

Run these from the repository root; all of them must exit 0 on a clean clone.

```sh
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm format:check
```

- `pnpm lint` — lints the workspace with ESLint.
- `pnpm typecheck` — runs TypeScript type-checking for every workspace package.
- `pnpm test` — runs the Vitest unit and component tests for `apps/*` and `packages/*`.
- `pnpm build` — builds `@coach/web` with Vite into `apps/web/dist` (HTML, JS, CSS, PWA
  manifest, service worker and icons).
- `pnpm format:check` — checks formatting with Prettier.

### Manual browser checks (owner)

Phase 1 ships no browser automation, so these checks are manual owner actions after `pnpm dev`:

- **Health visible:** open `http://localhost:5173/`; the Home page shows `API: ok` and the
  service name returned by `GET /api/health`.
- **375 px:** in the browser devtools device toolbar, set the viewport to 375 px; the shell
  stays usable with no horizontal scrolling.
- **Offline shell:** after a production build (`pnpm build`) is served, the installed PWA
  opens offline with the app shell.

## End-to-end tests

```sh
pnpm test:e2e
```

**Placeholder warning:** `pnpm test:e2e` runs no tests in Phase 1. It prints a one-line
notice starting with `test:e2e placeholder:` and exits 0, so the exit code is **not**
evidence that the app works — use the checks above. Real browser end-to-end coverage
(Playwright) arrives in Phase 9 (onboarding and dashboard UI).

## Worker dry-run

```sh
pnpm --filter @coach/api exec wrangler deploy --dry-run
```

Bundles and validates the Worker and `apps/api/wrangler.toml` without deploying and without
signing in. The D1 `database_id` in `apps/api/wrangler.toml` is a placeholder that is valid
for this dry-run only; the owner replaces it when the D1 database is created (Phase 12).

## Deploy (owner only)

These scripts are documented only. **Agents never run them**; the owner runs them manually.

```sh
pnpm deploy:api
pnpm deploy:web
```

- `pnpm deploy:api` — deploys the API Worker (`@coach/api` `deploy` script).
- `pnpm deploy:web` — deploys the built web app (`@coach/web` `deploy` script, Cloudflare
  Pages with the placeholder project `coach-app-web`).

Deployment and release steps arrive in Phase 17; this section only names the owner-only
scripts.

## Root scripts

Every script in the root `package.json`:

| Script | Purpose |
|---|---|
| `pnpm dev` | Run all workspace dev servers in parallel (web 5173, api 8787). |
| `pnpm dev:web` | Run the web dev server (`@coach/web`). |
| `pnpm dev:api` | Run the API Worker dev server (`@coach/api`). |
| `pnpm build` | Run every workspace package that defines `build` (`@coach/web`). |
| `pnpm test` | Run the Vitest suite. |
| `pnpm lint` | Lint the workspace with ESLint. |
| `pnpm typecheck` | Type-check every workspace package. |
| `pnpm format:check` | Check formatting with Prettier. |
| `pnpm deploy:api` | Owner only: deploy the API Worker. |
| `pnpm deploy:web` | Owner only: deploy the built web app. |
| `pnpm test:e2e` | Placeholder (Phase 1): prints a notice and runs no tests. |

## Workspace layout

```text
apps/
  web/                      @coach/web — React + Vite + Tailwind PWA shell (routes /, /plan, /reviews, /settings)
  api/                      @coach/api — Cloudflare Worker (Hono), serves only GET /api/health
packages/
  shared/                   @coach/shared — zod schemas, units/date helpers, review enums + English translation
  fitness/                  @coach/fitness — fitness model: VDOT, equivalent times, paces, feasibility, volume readiness
  planner/                  @coach/planner — template parser, plan generator, diff + re-baseline, built-in templates
  storage/                  @coach/storage — StorageAdapter interface and mergeRecords
  coach-engine/             @coach/coach-engine — rule engine: frozen config, adjustment pipeline + guardrails (Phase 8)
  agent/                    @coach/agent — placeholder stub, pure (Phases 18 and later)
templates/
  marathon-2day-v1.*        built-in marathon template: marathon-2day-v1.json + marathon-2day-v1.csv
db/
  migrations/               Phase 1 README only — no SQL migrations yet
scripts/
  test-e2e-placeholder.mjs  the pnpm test:e2e placeholder notice
docs/
  reports/                  phase plans, feature cards, dev/test/gate reports
  workflow/                 multi-agent workflow and report templates
tests/                      QA acceptance suites
```

Root tooling files: `package.json`, `pnpm-workspace.yaml`, `tsconfig.base.json`,
`eslint.config.js`, `.prettierrc.json`, `.prettierignore`, `vitest.config.ts`.

## What exists after Phase 4 — and what does not exist yet

**Exists now:**

- The workspace itself: `apps/web`, `apps/api`, the domain packages under `packages/*` (five
  with real code — shared, fitness, planner, storage, coach-engine — and one still
  placeholder: agent), `db/migrations`.
- Root tooling: ESLint, Prettier, TypeScript strict mode, Vitest.
- Shared package: `packages/shared` — the zod schemas for the profile, goal, template, plan,
  activity, strength, advice, adjustment, agent and review records, the units and date
  helpers, and the versioned review enums with their English translation file (pure,
  unit-tested, no I/O or clock).
- Storage contract: `packages/storage` — the `StorageAdapter` interface with its collection
  names, the pure `mergeRecords` last-writer-wins merge with tombstones, and a Dexie/IndexedDB
  `LocalAdapter` over the fourteen collections (CRUD, list filters, soft delete, change events,
  the v1→v2 migration registry) with `FileExport` (`exportAll`/`importAll`: `schemaVersion` plus
  a `sha256:` checksum, validated import with a dry-run summary and all-or-nothing apply),
  unit-tested against fake-indexeddb, not yet wired into the app.
- Fitness model: `packages/fitness` — the Daniels-Gilbert VDOT from a race result, baseline
  selection and smoothing with a measured/stale confidence, equivalent race times, the six
  training paces, the goal-feasibility classification with its B-goal table, and volume and
  long-run readiness (pure, unit-tested, no I/O, clock or randomness).
- Rule engine foundation: `packages/coach-engine` — the frozen engine configuration and the
  pure adjustment pipeline (`proposeAdjustment`, `validateAdjustment`, `applyAdjustment`,
  `undoAdjustment`) with its build-plan and Addendum 11C guardrails (no rules or `evaluate`
  yet; Phases 8 F02–F04).
- Template engine and plan generator: `packages/planner` — `parseTemplate` (strict zod
  validation of JSON or CSV templates through `@coach/shared`, with the regex pace-token and
  named-function expression grammars), `generatePlan` (phases, recovery weeks, taper, the
  +10 % volume rule, strength days, tests and the four warnings), `rebaselinePlan` and
  `diffPlans`, plus the built-in `templates/marathon-2day-v1.json` and
  `templates/marathon-2day-v1.csv` template (pure, no I/O, clock or randomness; `now` and the
  seeds are passed in).
- API Worker: `GET /api/health` only, returning `{"status":"ok","service":"coach-api"}`. No
  other route, no logging, no database tables.
- Web shell: routes `/`, `/plan`, `/reviews`, `/settings` plus a not-found page, the nav
  shell, PWA manifest and service worker with icons, the Home page health status, and the
  development-only "Load demo profile" stub (never present in the production build).
- The `pnpm test:e2e` placeholder notice.
- Privacy and hosting: **no paid or third-party hosted service is used** — no analytics, no
  hosted backend, no paid plan; the only deploy targets are the owner's free-tier Cloudflare
  Worker and Pages project, reached only through the owner-only scripts. **M1 stores training
  data only on the device**: no training data is sent to the Worker or to any other server.
  The Worker currently serves only `GET /api/health`, which carries no user data.

**Does not exist yet (later phases):**

- Training features: activity import, check-ins and the review screens, the rule engine and its
  adjustments, onboarding, dashboard and future-paces screens, the demo-data generator
  (Phases 5–11).
- Accounts and cloud: Google login, D1 tables and migrations, Drive sync, Calendar sync,
  Strava import, security and privacy hardening, deployment and CI (Phases 12–17).
- AI coach: no AI code, settings, or gateway URL (Phases 18–23).
- A real browser end-to-end suite (Playwright) — Phase 9; until then `pnpm test:e2e` is a
  placeholder.
