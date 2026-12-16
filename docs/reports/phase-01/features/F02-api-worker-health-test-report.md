# F02 Test Report

## Scope
F02 — API Worker: Hono, `GET /api/health`, D1 binding config (`apps/api`, package `@coach/api`).
Card: `docs/reports/phase-01/features/F02-api-worker-health.md`; contracts:
`docs/reports/phase-01/plan.md` §Interface Contracts (API contract, root scripts).

QA acceptance tests were written first under `tests/f02/` from the card/ACs and plan contract
before reading `apps/api/src/**`, `wrangler.toml`, `package.json`, `tsconfig.json`, and the
developer's colocated tests. They were then run against the F01-only commit to confirm they
fail before the implementation exists:

```
$ (clone at 8fd2dcf, tests/f02 copied in) node --test tests/f02/*.test.mjs
# tests 36 / # pass 8 / # fail 14   (exit 1; health/app imports fail: Cannot find module
  '.../apps/api/src/app.ts', wrangler.toml missing; the 8 passes are negative greps over
  an empty file set, which are vacuous before F02 exists)
```

Implementation was read afterwards only to look for coverage gaps (route table, health
handler, `Env`, `wrangler.toml`, dev tests).

## Environment
- clean clone: yes — for the B-01-02 recheck (`git clone` at `8fd2dcf`, the F01 commit).
  F02 itself is uncommitted in the working tree (expected: orchestrator commits after gate),
  so the working tree was the subject for F02 checks.
- branch/commit: `phase-01-scaffold` / `8fd2dcf421afe1e6422f58d4ccbaffd605dd1199`
  (`phase-01: workspace and root tooling [F01]`); F02 changes uncommitted.
- Node v22.19.0, pnpm 10.18.0, wrangler 4.173.1, hono 4.13.27.
- System date checked: `Tue Dec 15 16:19:55 UTC 2026` matches
  `compatibility_date = "2026-12-15"`.
- QA tests: `tests/f02/{helpers,health-api,wrangler-config,package-contract,source-guards}`
  (5 files, run with `node --test tests/f02/*.test.mjs`, no new dependencies, Node built-in
  type stripping + a tiny extensionless-import resolve hook to load `apps/api/src/app.ts`).

## Acceptance Evidence
| Criterion | Test or command | Result | Evidence |
|---|---|---|---|
| AC-F02-1: `GET /api/health` 200, body exactly `{"status":"ok","service":"coach-api"}` | `tests/f02/health-api.test.mjs` "AC-F02-1" (`app.request('/api/health')`, `res.text()` byte-exact, 37 bytes, JSON deep-equal) | PASS | `ok 1 - AC-F02-1: GET /api/health returns 200 with byte-exact contract body`; live probe: `HTTP/1.1 200 OK`, `Content-Length: 37`, body `{"status":"ok","service":"coach-api"}` |
| AC-F02-2: `content-type` starts with `application/json` (contract: exact `application/json; charset=UTF-8`) | `tests/f02/health-api.test.mjs` "AC-F02-2" (exact header equality + startsWith) | PASS | `ok 2 - AC-F02-2: content-type is exactly application/json; charset=UTF-8`; live probe header `Content-Type: application/json; charset=UTF-8` |
| AC-F02-3: unknown `/api/nope` → 404, not 5xx | `tests/f02/health-api.test.mjs` "AC-F02-3" (also `/api/health/extra`, `/nope`, `/`, `/api`, `/coach/token`, `/api/me`, `/api/templates`, `/api/strava/callback`) | PASS | `ok 6 - AC-F02-3: unknown paths return 404 and never 5xx`; live probe `GET /api/nope` → `HTTP/1.1 404 Not Found` |
| AC-F02-4: non-GET on `/api/health` not 2xx/5xx (Hono default 404) | `tests/f02/health-api.test.mjs` "AC-F02-4" (POST, PUT, DELETE, PATCH, OPTIONS all 404) + probe for HEAD (see D-01-F02-1) | PASS (with note D-01-F02-1) | `ok 7 - AC-F02-4: non-GET methods on /api/health return 404 (not 2xx/5xx)`; live `POST /api/health` → `404 Not Found`; probe: `HEAD /api/health -> 200` empty body |
| AC-F02-5: request produces zero `console.log/info/warn/error` calls | `tests/f02/health-api.test.mjs` "AC-F02-5" (console methods replaced with recorders across 200, 404, POST paths; zero calls) + static no-`console.` scan | PASS | `ok 9 - AC-F02-5: request paths produce zero console calls`; `ok 2 - no console.* calls anywhere under apps/api/src`; dev colocated test also passes (`health.test.ts` console spies) |
| AC-F02-6: `wrangler deploy --dry-run` exits 0 and lists binding `DB` | `pnpm --filter @coach/api exec wrangler deploy --dry-run` (QA run) | PASS | exit 0: `Total Upload: 63.35 KiB / gzip: 16.08 KiB` … `env.DB (coach-app-db)      D1 Database` … `--dry-run: exiting now.` |
| AC-F02-7: `wrangler.toml` name/main/compatibility_date/placeholder `database_id`, no `account_id`/routes/secrets | `tests/f02/wrangler-config.test.mjs` (5 tests: name/main/date; single `[[d1_databases]]` with `binding="DB"`, `database_name="coach-app-db"`, all-zero UUID; inline placeholder+owner+replace comment on the `database_id` line; forbidden key/table scan after stripping comments) | PASS | `ok 4 - F02 wrangler.toml contract (AC-F02-7)` (5/5); no `account_id`, `routes`, `vars`, `env.`, `observability`, `logpush`, `secret`, `assets`, `zone`, `token`, `password`, `api_key` in non-comment content |
| AC-F02-8: `pnpm lint`, `pnpm typecheck`, `pnpm test` pass from root | QA ran all from repo root | PASS | `pnpm lint` exit 0; `pnpm typecheck` exit 0 with `7` `typecheck: Done` lines (6 `packages/*` + `apps/api` typecheck Done, satisfying B-01-01 standing check); `pnpm test` exit 0: `Test Files 10 passed (10) / Tests 29 passed (29)` incl. `\|apps/api\|` 4 files (23 tests); `pnpm format:check` exit 0 (`All matched files use Prettier code style!`) |
| AC-F02-9: no `any`, no request logging, no extra routes | `tests/f02/source-guards.test.mjs` (10 tests) + `tests/f02/health-api.test.mjs` route-table tests + static grep | PASS | `ok 12 - registered route table is exactly GET /api/health`; `ok 13 - no forbidden routes exist in the route table`; `ok 3 - no logger() middleware or logging imports in production source`; `ok 4 - no any type usage in production source`; `ok 6 - request bodies and headers are never read in production source` |
| REQ-F02-1: `@coach/api` package/tsconfig/scripts | `tests/f02/package-contract.test.mjs` (name/private/type; `dev`=`wrangler dev --port 8787`, `deploy`=`wrangler deploy`, `typecheck`=`tsc --noEmit`; tsconfig extends base, workers-types, noEmit; strict not disabled) | PASS | `ok 2 - F02 package, tsconfig and root script contract` (7/7) |
| REQ-F02-2: `app.ts`, `routes/health.ts`, `index.ts`, `env.ts` contract | `tests/f02/health-api.test.mjs` index default-export test + `tests/f02/source-guards.test.mjs` env/health registration tests | PASS | `ok 14 - REQ-F02-2: index.ts default-exports the app` (strict identity with `app`); `ok 9 - env.ts declares Env with DB: D1Database`; `ok 10 - health route registers only GET /api/health` (only `.get` calls) |
| REQ-F02-3: body has no timestamp/request/env data | `tests/f02/health-api.test.mjs` boundary + privacy tests (keys exactly `service`,`status`; repeated identical; query string/headers/body not echoed; no CORS headers) | PASS | `ok 3`, `ok 4`, `ok 5`, `ok 15` (query/case boundary); `GET /api/health?token=secret-value&note=...` → exact body; `GET /API/HEALTH` and `/api/health/` → 404 |
| REQ-F02-4: other paths/methods fall through to Hono default, no 5xx | `tests/f02/health-api.test.mjs` AC-3/AC-4/route-table tests | PASS (with note D-01-F02-1) | `ok 6`, `ok 7`, `ok 12`, `ok 13` |
| REQ-F02-5: `wrangler.toml` contract | `tests/f02/wrangler-config.test.mjs` | PASS | `ok 4 - F02 wrangler.toml contract (AC-F02-7)` 5/5 |
| REQ-F02-6: health never touches `DB` binding | `tests/f02/health-api.test.mjs` throwing-`DB`-getter env test + `Proxy` env test recording every `get`/`has` | PASS | `ok 10 - health route never touches the DB binding`; `ok 11 - any Env property access is absent during health request` (`touched=[]`) |
| REQ-F02-7: no logging middleware/`console.*`; no body/header reads | `tests/f02/source-guards.test.mjs` static scans (only production `.ts` for body/header reads and logger; all `.ts` for `console.`) | PASS | `ok 2`, `ok 3`, `ok 6`; grep `console.`/`logger(` in `apps/api/src` empty |
| REQ-F02-8: root vitest config registers `apps/api` with `environment: 'node'` | `tests/f02/package-contract.test.mjs` imports root `vitest.config.ts` and inspects evaluated projects; plus root `pnpm test` output | PASS | `ok 6 - root vitest config registers an apps/api project with environment node`; root `pnpm test` shows `\|apps/api\|` projects |
| REQ-F02-9: deps limited to DR-06 (`hono`; `wrangler`, `@cloudflare/workers-types`, `vitest`) | `tests/f02/package-contract.test.mjs` "dependencies are limited to DR-06" | PASS | `ok 2 - dependencies are limited to DR-06` (runtime exactly `hono`; dev exactly the 3 allowlisted) |
| REQ-F02-10: no assets, CORS, auth, `/api/me`, `/api/templates`, `/api/strava/*`, `/coach/token` | `tests/f02/source-guards.test.mjs` + route-table/404 tests | PASS | `ok 13 - no forbidden routes exist in the route table`; `ok 5 - no CORS headers or middleware in production source`; `ok 8 - no auth or token handling and no static assets binding in production source`; all forbidden paths 404 |

QA suite totals: `node --test tests/f02/*.test.mjs` → `# tests 38 / # pass 38 / # fail 0`
(exit 0). Run 3 times consecutively: exit 0 every time (no flakiness, no skipped/focused
tests). Root `pnpm test` → 10 files / 29 tests passed.

## Local health probe (independent)
Started `pnpm --filter @coach/api exec wrangler dev --port 8787 --ip 127.0.0.1` with
`WRANGLER_SEND_METRICS=false`, probed, then stopped it:

```
GET  /api/health -> HTTP/1.1 200 OK, Content-Length: 37,
                    Content-Type: application/json; charset=UTF-8
                    {"status":"ok","service":"coach-api"}
GET  /api/nope   -> HTTP/1.1 404 Not Found (text/plain, "404 Not Found")
POST /api/health (json body with <script>alert(1)</script>) -> HTTP/1.1 404 Not Found
```
Wrangler log showed `env.DB (coach-app-db) D1 Database local` and `Ready on
http://127.0.0.1:8787`. Cleanup verified: `pgrep -fl "wrangler dev|workerd"` → none;
`lsof -iTCP:8787 -sTCP:LISTEN` → free. (Wrangler's own `[wrangler:info]` dev-server request
lines are CLI output, not application `console.*`.)

## Extra Checks
- security/XSS: script-payload POST body (`<script>alert("xss")</script>`) → 404, never
  echoed; oversized (~262 KB) POST body → 404, never echoed; hostile request headers
  (`x-coach-secret`, `authorization`, `origin`) never echoed; query-string secret/HTML never
  echoed; static checks: no `console.`, no `logger(`, no CORS/`access-control`, no
  auth/`authorization`, no `ASSETS`, no `fetch(`, no `any`, no body/header reads in
  `apps/api/src` non-test source. Scope review: `apps/api` files are only
  `package.json`, `tsconfig.json`, `wrangler.toml`, `src/{app,env,index,vite-raw.d,*.test}.ts`,
  `src/routes/{health,health.test}.ts`; no `.env`/`.dev.vars` present; `.wrangler/` and
  `.dev.vars` are covered by `.gitignore` (`git check-ignore -v` verified); secret-like
  assignment grep in `apps/api` → none.
- offline/375 px: not applicable (no UI in F02).
- privacy invariants: health body keys exactly `status`,`service`; no timestamp; no request
  or environment data; `wrangler.toml` has no `account_id`, routes/zone, vars, secrets,
  assets, or observability/logpush; health route makes zero accesses to `env` (`Proxy` test).
- failure modes: root `pnpm build` exits 0 with `Scope: 7 of 8 workspace projects` and no
  package defines `build` yet → **not** build evidence (as F01 gate noted); F03 adds
  `apps/web` build. Root `pnpm test:e2e` currently fails (`scripts/test-e2e-placeholder.mjs`
  arrives in F07) — pre-existing F01 root-script placeholder, not an F02 defect.
- reproduction of developer commands: `pnpm install --frozen-lockfile` exit 0 (`Done in 390ms`),
  `pnpm lint` 0, `pnpm typecheck` 0 (7 Done lines), `pnpm test` 0 (10 files/29 tests),
  `pnpm format:check` 0, `pnpm build` 0 (not build evidence), `wrangler deploy --dry-run` 0.
  Known non-fatal notes reproduced/confirmed: pnpm peer warning
  `@cloudflare/workers-utils` unmet peer `vitest@^4.1.0 || ^5.0.0` (root vitest 3.2.7), and
  `Ignored build scripts: workerd` (same class as `B-01-03`). Neither breaks lint, typecheck,
  tests, dry-run, or the local workerd probe.
- regression: `node --test tests/f01/*.test.mjs` → 71/71 PASS in the working tree and 71/71
  PASS in the fresh clone at `8fd2dcf`. F01's point-in-time tests (QA-owned) were updated
  for the sanctioned F02 workspace growth, without lowering coverage: `apps/` boundary now
  asserts only contracted app dirs (`api`, `web`); typecheck/test file counts are computed
  from the workspace instead of hard-coded to 6; the `apps/*` vitest probe no longer deletes
  the real `apps/` tree (only its own probe dir) and the zero-project boundary test hides all
  project dirs; the lockfile DR-06 allowlist check now parses per-importer blocks and allows
  DR-06 app deps (`hono`, `wrangler`, `@cloudflare/workers-types`, `vitest`) only in
  `apps/api`, keeping `packages/*` importers required to be empty.
- B-01-02 closure check (F01 clean-clone evidence from a real `git clone`):
  - `git clone .` at commit `8fd2dcf421afe1e6422f58d4ccbaffd605dd1199`
    (`phase-01: workspace and root tooling [F01]`, branch `phase-01-scaffold`); clone
    `git status --short` clean before and after install.
  - `pnpm install --frozen-lockfile` → exit 0, `Done in 758ms using pnpm v10.18.0`
    (only the expected `Ignored build scripts: esbuild` notice).
  - `pnpm lint` exit 0; `pnpm typecheck` exit 0 (6 `Done` lines: 6 `packages/*`, F01 state);
    `pnpm test` exit 0 (`Test Files 6 passed (6) / Tests 6 passed (6)`); `pnpm format:check`
    exit 0 (`All matched files use Prettier code style!`); `pnpm build` exit 0
    (`Scope: 6 of 7 workspace projects`, no `build` script yet — not build evidence).
  - `git check-ignore -v` in the clone: `.env` → `.gitignore:5:.env`; `.env.local` →
    `.gitignore:8:*.local`; `.dev.vars` and `apps/api/.dev.vars` → `.gitignore:7:.dev.vars`;
    `dist/index.html` and `apps/web/dist/a.js` → `.gitignore:2:dist/`; `coverage/x` →
    `.gitignore:3:coverage/`; `.wrangler/tmp` → `.gitignore:4:.wrangler/`; `node_modules/x`
    → `.gitignore:1:node_modules/`. All ignored as required.
  - `node --test tests/f01/*.test.mjs` in the clone → `# tests 71 / # pass 71 / # fail 0`.
  - **Result: B-01-02 is closable.** AC-F01-1 (install from frozen lockfile) and the
    `.gitignore` `git check-ignore` check are now evidenced from a real `git clone` of the
    committed F01 tree. Note: F02 files are still uncommitted; the same clone check should be
    repeated for the F02 tree after the orchestrator commit (normal feature-commit flow).

## Defects
| Id | Severity | Spec ref | Repro | Expected vs actual |
|---|---|---|---|---|
| D-01-F02-1 | minor | REQ-F02-4 / AC-F02-4; plan §API contract "non-GET methods on `/api/health` use Hono's default 404" | `app.request('/api/health', { method: 'HEAD' })` (or `curl -I http://127.0.0.1:8787/api/health`) | Expected (literal card wording): any non-GET method → Hono default 404. Actual: Hono 4.13 maps `HEAD` onto the `GET` handler → `200` with contract `content-type` and empty body (RFC 9110 GET⇒HEAD). No extra route is registered (`app.routes` = only `GET /api/health`), no data is leaked, and `HEAD /api/nope` → 404. PM triage: either clarify the card to exclude `HEAD` (recommended, standard HTTP behavior) or explicitly require a 404 for `HEAD`. Not a safety or privacy issue; minor → backlog. |

No blocker or major defects found in F02.

## Verdict
PASS WITH NOTES
(0 blocker, 0 major, 1 minor — D-01-F02-1; all 9 acceptance criteria verified with
automated tests and/or reproduced commands; QA suite 38/38, root checks green, dry-run
exit 0 with `env.DB`, live local probe matches contract, B-01-02 verified closable from a
real `git clone` at `8fd2dcf`.)
