# F02 Developer Report

## Task
F02 — API Worker: Hono, `GET /api/health`, D1 binding config (`apps/api`, package `@coach/api`).

## Files Changed
New files (all inside the card's Allowed Files):
- `apps/api/package.json` — `@coach/api`, private, `type: module`, scripts `dev` (`wrangler dev --port 8787`), `deploy` (`wrangler deploy`), `typecheck` (`tsc --noEmit`); deps `hono`; devDeps `wrangler`, `@cloudflare/workers-types`, `vitest` (DR-06 only).
- `apps/api/tsconfig.json` — extends `../../tsconfig.base.json`, `lib: ["ES2022"]`, `types: ["@cloudflare/workers-types"]`, `noEmit`, `include: ["src"]`.
- `apps/api/wrangler.toml` — `name = "coach-app-api"`, `main = "src/index.ts"`, `compatibility_date = "2026-12-15"`, one `[[d1_databases]]` binding `DB` / `coach-app-db` / placeholder `database_id` with an inline owner-replacement comment. No `account_id`, routes, `[vars]`, secrets, assets, observability/logpush.
- `apps/api/src/env.ts` — `export type Env = { DB: D1Database };`.
- `apps/api/src/routes/health.ts` — exports `HEALTH_PATH` and `healthRoutes` (`Hono<{ Bindings: Env }>` sub-app) with the single `GET /api/health` handler.
- `apps/api/src/app.ts` — `export const app: Hono<{ Bindings: Env }>` mounting `healthRoutes` via `app.route('/', healthRoutes)`.
- `apps/api/src/index.ts` — `export default app;`.
- `apps/api/src/vite-raw.d.ts` — ambient type for Vite `*?raw` imports (used by the `wrangler.toml` test).
- `apps/api/src/env.test.ts`, `apps/api/src/app.test.ts`, `apps/api/src/routes/health.test.ts`, `apps/api/src/wrangler-config.test.ts` — colocated unit tests.
- `pnpm-lock.yaml` — updated by `pnpm install` with the `apps/api` importer only.

Not changed (see Assumptions 1 and 2):
- `vitest.config.ts` (root) — unchanged; F01's dynamic `apps/*` collection already registers `apps/api` as a Vitest project with `environment: 'node'`.
- root `package.json` — unchanged; `dev:api`, `deploy:api`, `build`, `typecheck` wiring already exists from F01.

No other files were touched. `docs/reports/` was only written for this report.

## How To Run
```sh
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm format:check
pnpm --filter @coach/api exec wrangler deploy --dry-run   # the only wrangler command agents may run
# local probe (optional, owner/local dev):
pnpm --filter @coach/api exec wrangler dev --port 8787
curl -i http://127.0.0.1:8787/api/health
```

## Tests Added
`apps/api/src/routes/health.test.ts` (15 tests):
- Happy path: `GET /api/health` via `app.request('/api/health')` → 200 and body exactly `{"status":"ok","service":"coach-api"}` (AC-F02-1).
- Content-type exactly `application/json; charset=UTF-8` (AC-F02-2).
- Boundaries: only `status` and `service` keys (no timestamp/extra fields); repeated requests return identical bodies.
- Invalid input: `GET /api/nope`, `GET /nope`, `GET /`, `GET /api/health/extra`, `POST|PUT|DELETE|PATCH /api/health` all 404 and `< 500` (AC-F02-3, AC-F02-4).
- POST with a body: 404 and the body is never echoed back.
- Privacy/security: request headers (`x-coach-secret`, `origin`) are not echoed; no `access-control-allow-origin` header (no CORS).
- Failure modes: `console.log|info|warn|error|debug` spies are never called across 200, 404, and POST-404 paths (AC-F02-5).

`apps/api/src/app.test.ts` (3 tests):
- Route table is exactly `['GET /api/health']` (REQ-F02-4, REQ-F02-10, AC-F02-9).
- `index.ts` default-exports the same `app` and serves the contract body.
- Adversarial: `app.request('/api/health', undefined, env)` with a `DB` getter that throws still returns 200 — proves the health route never reads the `DB` binding (REQ-F02-6).

`apps/api/src/wrangler-config.test.ts` (4 tests):
- `name`, `main`, `compatibility_date` present (AC-F02-7).
- Exactly one `[[d1_databases]]`, `binding = "DB"`, `database_name = "coach-app-db"`, placeholder `database_id = "00000000-0000-0000-0000-000000000000"`.
- The `database_id` line carries a `# ... placeholder ... owner ...` comment.
- Negative: no `account_id`, `routes`, `vars`, `observability`, `logpush`, `secret`, `assets`, `[env.`, `zone`, `token`, `password`, `api_key`.

`apps/api/src/env.test.ts` (1 test):
- `expectTypeOf<Env['DB']>().toEqualTypeOf<D1Database>()` (compile-time contract check).

## Commands Run
| Command | Result | Last output lines |
|---|---|---|
| `pnpm install` | PASS (exit 0) | `Packages: +81 -4` … `Done in 1m 10.5s using pnpm v10.18.0` (warnings: `Ignored build scripts: workerd`, unmet peer vitest for `@cloudflare/workers-utils`) |
| `pnpm install --frozen-lockfile` | PASS (exit 0) | `Lockfile is up to date, resolution step is skipped` / `Already up to date` / `Done in 393ms using pnpm v10.18.0` |
| `pnpm lint` | PASS (exit 0) | `> eslint .` — no findings |
| `pnpm typecheck` | PASS (exit 0) | `Scope: 7 of 8 workspace projects`; `Done` lines for `apps/api`, `packages/agent`, `packages/coach-engine`, `packages/fitness`, `packages/planner`, `packages/shared`, `packages/storage` (7 total; satisfies the F01 `B-01-01` standing check) |
| `pnpm test` | PASS (exit 0) | `Test Files  10 passed (10)` / `Tests  29 passed (29)`; API projects: `\|apps/api\| src/routes/health.test.ts (15 tests)`, `\|apps/api\| src/app.test.ts (3 tests)`, `\|apps/api\| src/env.test.ts (1 test)`, `\|apps/api\| src/wrangler-config.test.ts (4 tests)` |
| `pnpm build` | exit 0, NOT build evidence | `> pnpm -r --if-present run build` / `Scope: 7 of 8 workspace projects` — no package defines `build` yet (F03 adds `vite build`); see Known Gaps 3 |
| `pnpm format:check` | PASS (exit 0) | `All matched files use Prettier code style!` |
| `pnpm --filter @coach/api exec wrangler deploy --dry-run` | PASS (exit 0) | `Total Upload: 63.35 KiB / gzip: 16.08 KiB` / `Your Worker has access to the following bindings:` / `env.DB (coach-app-db)      D1 Database` / `--dry-run: exiting now.` |
| Manual local probe (not a required check) | PASS | `wrangler dev --port 8787 --ip 127.0.0.1` then `curl -i http://127.0.0.1:8787/api/health`: `HTTP/1.1 200 OK`, `Content-Length: 37`, `Content-Type: application/json; charset=UTF-8`, body `{"status":"ok","service":"coach-api"}`; `GET /api/nope` → `404`; `POST /api/health` → `404`. Server stopped afterwards. |
| Static grep `console\.\|logger\(\|\bany\b` in `apps/api/src` | PASS | `No matches found` |

## Requirement Traceability
| Req | Where |
|---|---|
| REQ-F02-1 | `apps/api/package.json`, `apps/api/tsconfig.json` |
| REQ-F02-2 | `src/env.ts`, `src/app.ts`, `src/routes/health.ts`, `src/index.ts` |
| REQ-F02-3 | `src/routes/health.ts` (`c.body(HEALTH_BODY, 200, { 'content-type': 'application/json; charset=UTF-8' })`), `health.test.ts` |
| REQ-F02-4 | `health.test.ts` routing fallthrough cases; `app.test.ts` route table |
| REQ-F02-5 | `apps/api/wrangler.toml`, `wrangler-config.test.ts`, dry-run output lists `env.DB` |
| REQ-F02-6 | `app.test.ts` throwing-`DB`-getter test |
| REQ-F02-7 | no middleware in `app.ts`; console spy test; grep for `console.`/`logger(` is empty |
| REQ-F02-8 | root `vitest.config.ts` (unchanged) dynamically registers `apps/api` with `environment: 'node'`; `pnpm test` runs 4 `\|apps/api\|` test files |
| REQ-F02-9 | deps in `apps/api/package.json` are exactly `hono` (runtime); `wrangler`, `@cloudflare/workers-types`, `vitest` (dev) — all DR-06 |
| REQ-F02-10 | no assets/CORS/auth/other routes; route table test; no `access-control-allow-origin` assertion |

## Assumptions
1. **Root `vitest.config.ts` not edited.** F01's config already collects every `apps/*` directory as a Vitest project with `environment: 'node'`, so `apps/api` is registered automatically (evidence: `\|apps/api\|` project lines in `pnpm test`, 23 tests). Adding a second explicit project entry would duplicate the project. If PM wants a literal explicit entry in the root file, say so and I will make the minimal change.
2. **Hono major version: `hono@^4.13.27` (resolved 4.13.27).** The registry `latest` is a five-day-old `5.0.3` major; `latest-4` is `4.13.27`. DR-06 only names `hono`, so I picked the maintained 4.x line. Behavior is verified by tests; flag to PM if a specific major is required.
3. **`@cloudflare/workers-types` pinned to `5.20261208.1`**, the exact version `wrangler@4.173.1` depends on (per the card's "keep the version aligned with wrangler" note). `vitest@^3.2.7` matches the root tooling from F01.
4. **`compatibility_date = "2026-12-15"`** (current date on this machine when the card was built). No `compatibility_flags`.
5. **Explicit content-type.** Hono 4.13's `c.json()` emits `application/json` without a charset, so the route sets the contract header explicitly with `c.body(...)`. The body is `JSON.stringify({ status: 'ok', service: 'coach-api' })` so key order is fixed and the bytes match the contract.
6. **Route mounting.** `healthRoutes` is a Hono sub-app mounted with `app.route('/', healthRoutes)`; the route table test pins the resulting single entry `GET /api/health`.
7. **`wrangler.toml` test reads the file with a Vite `?raw` import** (`src/vite-raw.d.ts` declares the module). This avoids `@types/node` (not in DR-06) and keeps the Worker tsconfig Node-free (`lib: ES2022`, `types: ["@cloudflare/workers-types"]`).
8. **`apps/api` has no `build` script** — the card and `plan.md` §Root scripts define only `dev`, `deploy`, `typecheck` for `apps/api`; bundling is exercised by `wrangler deploy --dry-run`.
9. Full unchanged file contents of allowed files were only created/edited as listed above; no `tests/**`, `e2e/**`, PM docs, memory-bank, `.openidea/`, `.commandcode/`, specs, or `.env` were touched. No dependency outside DR-06 was added and no config/CI change was made.

## Known Gaps
1. **Peer warning (non-fatal):** `pnpm install` reports `apps/api └─┬ wrangler 4.173.1 └─┬ @cloudflare/workers-utils 0.64.0 └── ✕ unmet peer vitest@"^4.1.0 || ^5.0.0": found 3.2.7`. `lint`, `typecheck`, `test`, and `wrangler deploy --dry-run` all pass. Fixing it means bumping the root `vitest` from F01's tooling, which is outside F02's allowed files and DR-06 scope — PM decision, suggested as an observation/backlog item.
2. **`Ignored build scripts: workerd`** (pnpm 10 default build-script policy, same class as `B-01-03` for esbuild). Verified the runtime still works: `wrangler dev --port 8787` served the contract response through the real workerd runtime (platform binary comes from a workerd optional dependency). No action taken; approving build scripts would be a dependency-build-config change needing PM approval.
3. **`pnpm build` exit 0 is not build evidence** (F01 gate note 3): no workspace package defines `build` yet; F03 adds `vite build` for `apps/web`.
4. **Wrangler telemetry notice:** `wrangler dev`/`deploy --dry-run` print "Cloudflare collects anonymous telemetry about your usage of Wrangler". That is the wrangler CLI's own behavior (not request logging, and `wrangler.toml` has no observability/logpush config); `wrangler deploy --dry-run` is one of the phase's required commands. Flagging for owner awareness only (the CLI can be silenced with `WRANGLER_SEND_METRICS=false` if the owner wants).
5. `.wrangler/` cache files were created locally by wrangler; already covered by `.gitignore` (not committed).
6. `pnpm dev:api` was probed manually (see Commands Run) but is not part of the required evidence; no long-running process was left behind (`pgrep -f 'wrangler dev|workerd'` → 0).

## Safety-Critical Code To Review
- **Privacy boundary (flagged for QA):** `GET /api/health` must expose only `status` and `service`. Tests assert exact bytes, exact keys, no timestamp, no echo of request headers/body, and no CORS header. `wrangler-config.test.ts` asserts the static config contains no `account_id`, routes, vars, secrets, assets, or observability settings.
- **No logging on request paths (flagged for QA):** no middleware is registered; the console spies assert silence across 200 and 404 paths; grep for `console.` / `logger(` in `apps/api/src` is empty.
- **Binding isolation:** an adversarial test passes an `Env` whose `DB` getter throws and confirms the health route still returns 200, i.e. the route cannot touch D1.
- No external input is parsed in F02 (no body/query/header reads), so no zod validation is needed yet (REQ-F02-9); that changes in later phases.
- No secrets, no deploy, no `wrangler secret`, no remote D1 command was run; only `wrangler deploy --dry-run` and a local `wrangler dev` probe.
