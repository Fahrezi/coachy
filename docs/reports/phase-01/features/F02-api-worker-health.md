# F02 — API Worker: Hono, `GET /api/health`, D1 binding config

## Goal
Create `apps/api` as a minimal Cloudflare Worker using Hono with TypeScript strict, one
route `GET /api/health`, a D1 binding declared in `wrangler.toml` with a placeholder id, and
a `wrangler deploy --dry-run` that succeeds. Nothing else: no logging middleware, no CORS,
no extra routes, no secrets.

## Spec References
- `COACH_APP_BUILD_PLAN_V2.md` "Phase 0: Scaffold" prompt (`apps/api` Worker using Hono,
  TypeScript strict, D1 binding DB, `GET /api/health`) and acceptance (`wrangler deploy
  --dry-run` succeeds).
- `COACH_APP_ROADMAP.md` Phase 1 note: "Keep the Worker minimal (health only) for now".
- `COACH_APP_CLINE_PLAYBOOK.md` Section 7.2 Step 1: "The Worker has only `GET /api/health`".
- `AGENTS.md`: TypeScript strict, validate input with zod, never log request bodies/tokens/
  emails/notes/health data.
- `docs/reports/decisions.md` DR-06 (allowlist includes `hono`, `wrangler`,
  `@cloudflare/workers-types`).
- `docs/reports/phase-01/plan.md` §API contract.

## Requirements
- REQ-F02-1: Package `apps/api` named `@coach/api` (`private: true`, `type: module`),
  `tsconfig.json` extending `../../tsconfig.base.json`, types including
  `@cloudflare/workers-types`, `typecheck` script `tsc --noEmit`, `dev` script
  `wrangler dev --port 8787`, `deploy` script `wrangler deploy`.
- REQ-F02-2: `apps/api/src/app.ts` exports `app` (Hono instance typed with the Worker `Env`);
  `apps/api/src/routes/health.ts` exports the health route; `apps/api/src/index.ts`
  default-exports `app`. `apps/api/src/env.ts` (or equivalent) declares
  `type Env = { DB: D1Database }`.
- REQ-F02-3: `GET /api/health` returns HTTP 200 with `content-type: application/json` and
  body exactly `{"status":"ok","service":"coach-api"}`. No timestamp, no request data, no
  environment data.
- REQ-F02-4: All other paths and all non-GET methods on `/api/health` fall through to Hono's
  default 404 and never return a 5xx.
- REQ-F02-5: `apps/api/wrangler.toml`: `name = "coach-app-api"`, `main = "src/index.ts"`,
  `compatibility_date` set to a current date, and
  `[[d1_databases]]` binding `DB`, `database_name = "coach-app-db"`,
  `database_id = "00000000-0000-0000-0000-000000000000"` with an inline comment that this is
  a placeholder the owner replaces. No `account_id`, no `routes`, no `[vars]`, no secrets, no
  observability/logpush/cost flags.
- REQ-F02-6: The health route does not touch the `DB` binding.
- REQ-F02-7: No logging middleware and no `console.*` calls on any request path; no
  `logger()` middleware; request bodies and headers are never read or logged.
- REQ-F02-8: Root `vitest.config.ts` gains an `apps/api` project with `environment: 'node'`
  so `pnpm test` from the root runs the API tests.
- REQ-F02-9: Dependencies limited to DR-06: `hono` (runtime), `wrangler`,
  `@cloudflare/workers-types`, `vitest` (dev). No `zod` needed yet (no input).
- REQ-F02-10: No static asset or `assets` binding, no CORS headers, no auth, no `/api/me`,
  no `/api/templates`, no `/api/strava/*`, no `/coach/token`.

## Scope In
- `apps/api` package, source, `wrangler.toml`, colocated tests, root vitest project entry.

## Scope Out
- Any other route, middleware, auth, D1 queries, or migrations (Phase 12).
- Web-side proxy and UI (F04).
- Deployment (`wrangler deploy` is owner-only; agents run `--dry-run` only).
- `.dev.vars`, secrets, CORS.

## Interface Contract
```ts
// apps/api/src/env.ts
export type Env = { DB: D1Database };

// apps/api/src/app.ts
import type { Env } from './env';
export const app: Hono<{ Bindings: Env }>;      // exact type may be Hono<{ Bindings: Env }>

// apps/api/src/routes/health.ts
// route registered as GET /api/health, mounted from app.ts

// apps/api/src/index.ts
export default app;
```
- Response: `200`, `content-type: application/json; charset=UTF-8`,
  `{"status":"ok","service":"coach-api"}`.
- Dev port: `8787` (`wrangler dev --port 8787`).
- Dry-run command (only allowed wrangler command for agents):
  `pnpm --filter @coach/api exec wrangler deploy --dry-run`.

## Allowed Files
- `apps/api/package.json`
- `apps/api/tsconfig.json`
- `apps/api/wrangler.toml`
- `apps/api/src/**` (including colocated `*.test.ts`)
- `apps/api/vitest.config.ts` (only if the root project wiring needs it)
- `vitest.config.ts` (root, project registration only)
- `package.json` (root, script wiring only)
- `pnpm-lock.yaml`

## Acceptance Criteria
| Id | Criterion | Planned test |
|---|---|---|
| AC-F02-1 | `GET /api/health` returns 200 with body exactly `{"status":"ok","service":"coach-api"}` | Vitest: `await app.request('/api/health')`, assert status and `await res.json()` deep-equals |
| AC-F02-2 | Response `content-type` starts with `application/json` | Vitest header assertion |
| AC-F02-3 | Unknown path `/api/nope` returns 404, not 5xx | Vitest |
| AC-F02-4 | `POST /api/health` does not return 2xx or 5xx (Hono default 404) | Vitest |
| AC-F02-5 | A request produces zero `console.log/info/warn/error` calls | Vitest console spies asserted not called after `app.request` |
| AC-F02-6 | `pnpm --filter @coach/api exec wrangler deploy --dry-run` exits 0 and lists binding `DB` | developer and QA run the command and paste output |
| AC-F02-7 | `wrangler.toml` has the contract name, main, compatibility_date, placeholder `database_id`, and no `account_id`/`routes`/secrets | Vitest reading `wrangler.toml` (or QA file assertion) |
| AC-F02-8 | `pnpm lint`, `pnpm typecheck`, `pnpm test` pass from the root | commands |
| AC-F02-9 | No `any`, no request logging, no extra routes registered | QA reads route table; lint rules; grep for `console.` and `logger(` in `apps/api/src` |

## Required Test Coverage
- happy path: `GET /api/health` → 200 and exact body.
- boundaries: body is byte-exact (no extra fields, no timestamp); repeated requests give
  identical bodies.
- invalid input: non-GET method on `/api/health`; unknown path under `/api/`; unknown path
  outside `/api/` (all 404, none 5xx).
- failure modes: no `console.*` output on success or 404 paths (console spy).
- security: response contains no environment, binding, or request data; no logging
  middleware; QA grep asserts no `console.`/`logger(` in `apps/api/src`.
- offline/375 px: not applicable (no UI).
- privacy invariants: health response body has only `status` and `service`; no request
  headers/body read; `wrangler.toml` contains no secrets, no `account_id`, no routes/zone.

## Post-Gate Clarification (F02 gate, D-01-F02-1)
- REQ-F02-4 / AC-F02-4 "non-GET methods use Hono's default 404" is read as the application
  methods `POST`, `PUT`, `DELETE`, `PATCH`, `OPTIONS` (all verified 404). `HEAD /api/health`
  returns `200` with the contract `content-type` and an empty body via Hono 4.13's automatic
  `HEAD` mapping onto the registered `GET` handler; that is standard HTTP (RFC 9110 GET
  implies HEAD) and acceptable — no extra route is registered, `HEAD /api/nope` -> 404, and
  no request, environment, or binding data is exposed. Accepted as-is, no code change.
  See `features/F02-api-worker-health-gate.md` and backlog `B-01-04`.

## Risks / Notes
- `wrangler deploy --dry-run` bundles locally and normally needs no login. If the installed
  wrangler version demands auth, stop and report it as an owner action instead of running a
  real deploy (the guard hook denies real deploys).
- `wrangler` pulls a large dependency tree; install needs network.
- Types for `D1Database` come from `@cloudflare/workers-types`; keep the version aligned
  with wrangler to avoid `tsc` conflicts, and use `skipLibCheck` from the base config.
- The placeholder `database_id` is dry-run only. Do not create a real D1 database, do not run
  `wrangler d1` with `--remote`, and do not run `wrangler secret`.
- F01 gate note (backlog `B-01-01`): the root `pnpm typecheck` (`pnpm -r run typecheck`)
  exits 0 and silently skips a workspace package that omits its `typecheck` script. AC-F02-8
  therefore requires evidence that `pnpm typecheck` prints one `Done` line for `@coach/api`
  and for all six `packages/*` projects (7 total).
