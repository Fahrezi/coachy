# Phase 01 Regression Report — Scaffold + minimal app shell

## Scope
Full Phase 1 regression at committed HEAD `dcc4404` (`phase-01: test:e2e placeholder and
README setup commands [F07]`) on branch `phase-01-scaffold`:
- Clean-clone verification of every Phase 0 acceptance criterion in
  `COACH_APP_BUILD_PLAN_V2.md` (Phase 0: Scaffold) plus DR-01 (app shell routing/nav and the
  development-only "Load demo profile" stub).
- Root toolchain matrix (install, lint, typecheck, four-environment `pnpm test`,
  `format:check`, `build`, `test:e2e`, Worker `wrangler deploy --dry-run`).
- All seven QA acceptance suites `tests/f01` … `tests/f07` (506 tests expected).
- Clean-clone `git status` and exclusion of `.openidea/` and `.commandcode/taste/taste.md`
  changes from the F07 commit (`B-01-17` closure check).

## Environment
- clean clone: **yes** — `git clone --no-hardlinks <repo> <scratchpad>/qa-regression-clone`
- branch/commit: `phase-01-scaffold` / `dcc44045f2109d619d5d3d17d9bb422a748521b4` (HEAD;
  commit subject `phase-01: test:e2e placeholder and README setup commands [F07]`)
- clone `git status --porcelain` before and after all commands: **empty (clean)**
- Node `v22.19.0`; pnpm `10.18.0`; OS `Darwin 25.6.0 arm64`; date `2026-12-15T20:46:18Z`
- No network-dependent tests beyond `pnpm install`; no deploy/secret command run; the only
  wrangler command run was `deploy --dry-run`.
- Note: the clone contains no `.openidea/` directory and no working-tree taste change;
  `git ls-tree -r HEAD | grep -Ei 'openidea|taste'` returns only the previously committed
  `.commandcode/taste/taste.md` (from `72d8295`), unchanged. The working-repo noise
  (`.openidea/` untracked, `.commandcode/taste/taste.md` modified) is **not** in `dcc4404`.

## Commands Run

| Command | Result | Evidence excerpt |
|---|---|---|
| `pnpm install --frozen-lockfile` | PASS (exit 0) | `Packages: +588` … `Done in 4s using pnpm v10.18.0`; expected non-fatal pnpm warnings only: `Ignored build scripts: esbuild, workerd.` (`B-01-03`) |
| `pnpm lint` | PASS (exit 0) | `> eslint .` (no findings) |
| `pnpm typecheck` | PASS (exit 0) | `Scope: 8 of 9 workspace projects`; **8** `Done` lines: `apps/api`, `apps/web`, `packages/{agent,coach-engine,fitness,planner,shared,storage}` (`B-01-01` standing check) |
| `env -u NODE_ENV pnpm test` | PASS (exit 0) | `Test Files 21 passed (21)` / `Tests 202 passed (202)` |
| `NODE_ENV=development pnpm test` | PASS (exit 0) | `Test Files 21 passed (21)` / `Tests 202 passed (202)` |
| `NODE_ENV=test pnpm test` | PASS (exit 0) | `Test Files 21 passed (21)` / `Tests 202 passed (202)` |
| `NODE_ENV=production pnpm test` | PASS (exit 0) | `Test Files 21 passed (21)` / `Tests 202 passed (202)` |
| `pnpm format:check` | PASS (exit 0) | `Checking formatting...` / `All matched files use Prettier code style!` |
| `pnpm build` | PASS (exit 0) | `144 modules transformed`; `dist/registerSW.js 0.13 kB`, `dist/manifest.webmanifest 0.43 kB`, `dist/index.html 0.57 kB`, `dist/assets/index-By-q5NCC.css 7.22 kB`, `dist/assets/index-CT6Zp-1k.js 348.14 kB │ gzip 108.18 kB`; `PWA v2.0.0` / `mode generateSW` / `precache 7 entries (347.71 KiB)` / `files generated: dist/sw.js, dist/workbox-abeb32eb.js` / `Done`. Non-fatal `zod/v4/core` Rollup `@__PURE__` annotation notices only. |
| `pnpm test:e2e` | PASS (exit 0) | One stdout line: `test:e2e placeholder: the end-to-end suite is not implemented in Phase 1. Real browser e2e coverage (Playwright) arrives in Phase 9 (onboarding and dashboard UI). No tests were run and no results are reported.` |
| `pnpm --filter @coach/api exec wrangler deploy --dry-run` | PASS (exit 0) | `⛅️ wrangler 4.173.1` / `Total Upload: 63.35 KiB / gzip: 16.08 KiB` / `Your Worker has access to the following bindings:` / `env.DB (coach-app-db)      D1 Database` / `--dry-run: exiting now.` |
| `node --test --test-concurrency=1 tests/f01/*.test.mjs` | PASS (exit 0) | `# tests 71 / # pass 71 / # fail 0 / # skipped 0` |
| `node --test --test-concurrency=1 tests/f02/*.test.mjs` | PASS (exit 0) | `# tests 38 / # pass 38 / # fail 0 / # skipped 0` |
| `node --test --test-concurrency=1 tests/f03/*.test.mjs` | PASS (exit 0) | `# tests 76 / # pass 76 / # fail 0 / # skipped 0` |
| `node --test --test-concurrency=1 tests/f04/*.test.mjs` | PASS (exit 0) | `# tests 120 / # pass 120 / # fail 0 / # skipped 0` |
| `node --test --test-concurrency=1 tests/f05/*.test.mjs` | PASS (exit 0) | `# tests 89 / # pass 89 / # fail 0 / # skipped 0` |
| `node --test --test-concurrency=1 tests/f06/*.test.mjs` | PASS (exit 0) | `# tests 56 / # pass 56 / # fail 0 / # skipped 0` |
| `node --test --test-concurrency=1 tests/f07/*.test.mjs` | PASS (exit 0) | `# tests 56 / # pass 56 / # fail 0 / # skipped 0` |

## Per-Suite Totals (QA acceptance suites, fresh clone)

| Suite | Expected | Actual | Pass | Fail | Skipped | Cancelled | Exit |
|---|---|---|---|---|---|---|---|
| `tests/f01` | 71 | 71 | 71 | 0 | 0 | 0 | 0 |
| `tests/f02` | 38 | 38 | 38 | 0 | 0 | 0 | 0 |
| `tests/f03` | 76 | 76 | 76 | 0 | 0 | 0 | 0 |
| `tests/f04` | 120 | 120 | 120 | 0 | 0 | 0 | 0 |
| `tests/f05` | 89 | 89 | 89 | 0 | 0 | 0 | 0 |
| `tests/f06` | 56 | 56 | 56 | 0 | 0 | 0 | 0 |
| `tests/f07` | 56 | 56 | 56 | 0 | 0 | 0 | 0 |
| **Total** | **506** | **506** | **506** | **0** | **0** | **0** | 0 |

All seven suites matched the expected totals exactly; zero skipped/todo tests. No flaky
results observed (single deterministic run of each suite; `tests/f06`/`tests/f07` carry the
F06/F07 three-run history in their feature reports).

## Acceptance Evidence (Phase 0 + DR-01)

| Criterion | Test or command | Result | Evidence |
|---|---|---|---|
| Install succeeds from a clean clone (`COACH_APP_BUILD_PLAN_V2.md` Phase 0 acceptance) | `pnpm install --frozen-lockfile` in fresh clone | PASS | exit 0, `Done in 4s`; 588 packages; lockfile frozen |
| `test` passes | `pnpm test` × 4 `NODE_ENV` environments | PASS | 21 files / 202 tests in each of unset, `development`, `test`, `production`; exit 0 |
| `lint` passes | `pnpm lint` | PASS | exit 0, `eslint .` clean |
| `typecheck` passes | `pnpm typecheck` | PASS | exit 0, 8 `Done` lines (`Scope: 8 of 9 workspace projects`) |
| `wrangler deploy --dry-run` succeeds | `pnpm --filter @coach/api exec wrangler deploy --dry-run` | PASS | exit 0; upload 63.35 KiB; binding `env.DB (coach-app-db) D1 Database`; `--dry-run: exiting now.` |
| `GET /api/health` returns the contract JSON | QA `tests/f02` (health route suite) | PASS | `ok 1 - AC-F02-1: GET /api/health returns 200 with byte-exact contract body`; `tests/f02` 38/38 |
| Health result visible route (web proxy + Home states) | QA `tests/f04` (zod client, Vite `/api` proxy, Home loading/ok/error states) | PASS | `tests/f04` 120/120 (e.g. `ok 2 - declares the /api proxy entry and no other proxy path`, `ok 1 - renders "Checking API…" while the request is in flight`, `ok 1 - renders "API: ok" plus the service value from the API reply`) |
| Shell routes render (Home, Plan, Reviews, Settings, not-found, nav shell) | QA `tests/f03` (route tree, `AppShell`, render hygiene, XSS) | PASS | `tests/f03` 76/76 (e.g. `ok 17 - REQ-F03-4: default export App renders the route tree inside a BrowserRouter`, `ok 19 - security/XSS: a markup payload in the route path renders Not found as text only`) |
| Health result visible in the browser (Phase 0 acceptance, manual half) | Owner manual check `OA-01` (documented in `docs/reports/owner-actions.md`; no browser harness in Phase 1 per DR-07) | PENDING (owner-only, non-blocking) | Automation cannot evidence the browser half; `tests/f04` evidences the API + client + states. `OA-01` remains pending before the Phase 1 owner review. |
| PWA build artifacts (manifest, service worker, icons, offline shell) | `pnpm build` + QA `tests/f05` | PASS | `find apps/web/dist -type f`: `index.html`, `manifest.webmanifest`, `registerSW.js`, `sw.js`, `workbox-abeb32eb.js`, `assets/index-*.css`, `assets/index-*.js`, `icons/icon-192.png`, `icons/icon-512.png`; manifest name `Running Coach`, short_name `Coach`, `start_url` `/`, `scope` `/`, `display` `standalone`, theme `#0f172a`, background `#f8fafc`, icons 192/512 `image/png` `any`; `precache 7 entries (347.71 KiB)`; `tests/f05` 89/89 (build-emitted artifacts, precache, `navigateFallback` + `/api/` denylist) |
| Dev-only "Load demo profile" stub absent from production build (DR-01) | `pnpm build` then `grep -rn -E 'Load demo profile|coach\.dev\.demoProfileStub|LoadDemoProfileStub|Demo profile stub loaded' apps/web/dist` | PASS | grep exit 1 (no matches across all 9 dist files); QA `tests/f06` 56/56 (`ok 3 - no built file (HTML/JS/CSS/SW/manifest/etc.) contains a stub string or symbol`) |
| Dev-only stub present in dev only (DR-01) | QA `tests/f06` (component + Settings mount guard) | PASS | `tests/f06` 56/56 (e.g. `ok 1 - direct component default export renders exactly one button labelled "Load demo profile"`) |
| 375 px usable (structural) | QA `tests/f03`/`tests/f04` fluid-layout checks; manual half = `OA-02` | PASS (structural) / PENDING (manual) | `ok 4 - AppShell renders no fixed pixel widths in its markup (fluid layout only)`; `OA-02` remains pending owner manual check |
| Offline app shell (manual half) | `OA-03` owner manual check; structural PWA tests in `tests/f05` | PASS (structural) / PENDING (manual) | `tests/f05` 89/89; `OA-03` remains pending owner manual check |
| `test:e2e` placeholder | `pnpm test:e2e` + QA `tests/f07` | PASS | exit 0, exact one-line Phase 9 notice, no pass/test-count wording; `tests/f07` 56/56 |
| README setup commands | Executed every check documented in `README.md` from the fresh clone (`install`, `lint`, `typecheck`, `test`, `build`, `format:check`, `test:e2e`, dry-run) + QA `tests/f07` | PASS | All documented commands exit 0; `tests/f07` 56/56 (README content, 11-key root script inventory, security, scope boundary) |
| No paid or third-party hosted service | QA `tests/f01` DR-06 dependency allowlist; `tests/f03`/`tests/f04`/`tests/f05` source+XSS/external-origin guards | PASS | `tests/f01` 71/71, `tests/f03` 76/76, `tests/f04` 120/120, `tests/f05` 89/89; no external origin in built HTML/CSS/manifest |

## Extra Checks

- **Security/XSS:** `tests/f03` path-payload rendering test, `tests/f04` untrusted service
  text, `tests/f06` no dynamic HTML, `tests/f07` README security checks — all green in the
  fresh clone.
- **Offline / 375 px:** structural tests green (`tests/f03`, `tests/f04`, `tests/f05`);
  manual browser checks `OA-01`, `OA-02`, `OA-03` remain owner-only pending actions, as
  expected in Phase 1 (no browser harness per DR-07). `OA-04` due at the Phase 1 review.
- **Privacy invariants:** Worker route table limited to health; no logging middleware /
  `console.*` in request paths (`tests/f02` 38/38); built assets carry no dev stub strings
  (`tests/f06` 56/56).
- **Regression:** `tests/f01` 71/71, `tests/f02` 38/38, `tests/f03` 76/76, `tests/f04`
  120/120, `tests/f05` 89/89, `tests/f06` 56/56, `tests/f07` 56/56 — 506/506, zero red.
  Root `pnpm test` 21 files / 202 tests in all four `NODE_ENV` environments.
- **Clean clone / git status:** clone at `dcc4404` has empty `git status --porcelain` before
  and after all commands; `dcc4404` diff contains 20 files, none under `.openidea/` and no
  `.commandcode/taste/taste.md` change.
- **`B-01-17` closeable:** yes — the fresh clone at the F07 commit `dcc4404` matched every
  expected number (install 0, lint 0, typecheck 8 `Done`, `pnpm test` 21/202 × 4 envs,
  format 0, build 0 with PWA artifacts, `test:e2e` 0 with notice, dry-run 0, and all seven QA
  suites at expected totals). F07 does not reopen.

## Defects

| Id | Severity | Spec ref | Repro | Expected vs actual |
|---|---|---|---|---|
| — | — | — | — | None found. |

## Notes / Observations (non-blocking)

- `N-R-01`: `AGENTS.md`/phase docs elsewhere quote `dist/index.html` 0.40 kB (F03 size);
  the actual fresh-clone build emits `dist/index.html` 0.57 kB (F05 added the theme-color
  meta, as recorded in the F05 dev/test reports). Documentation drift only — no product
  defect; `state.md`/`status.md` still carry the older 0.40 kB wording in places.
- `N-R-02`: pnpm prints expected non-fatal warnings on install (`Ignored build scripts:
  esbuild, workerd` — `B-01-03`) and the known `@cloudflare/workers-utils` unmet peer
  `vitest@^4.1.0 || ^5.0.0` observation (`B-01-05`, accepted in DR-08). No action in Phase 1.
- `N-R-03`: the working repository has unrelated noise (`.openidea/` untracked,
  `.commandcode/taste/taste.md` modified) that is not part of commit `dcc4404`; the fresh
  clone is clean and contains neither the `.openidea/` directory nor the taste modification
  (only the pre-existing committed `taste.md` from `72d8295`).
- `N-R-04`: `OA-01` (browser health), `OA-02` (375 px manual), `OA-03` (offline app shell)
  remain owner manual actions due before the Phase 1 owner review; `OA-04` (hosting target /
  D1 id) is due at that review. All are owner-only and non-blocking for this regression.
- `N-R-05`: `pnpm test:e2e` is an honest placeholder (no tests run); the Phase 0 build-plan
  acceptance wording lists install/test/lint/typecheck/dry-run/browser-health only, and the
  playbook Step 1 tester list includes the placeholder — covered by `tests/f07` and the
  command run.

## Verdict
**PASS** — clean clone at `dcc4404`: install, lint, typecheck (8 `Done`), `pnpm test`
(21 files / 202 tests × 4 `NODE_ENV`), `format:check`, `build` (PWA artifacts present, dev
stub absent from `dist/**`), `test:e2e` (placeholder), `wrangler deploy --dry-run`, and all
seven QA acceptance suites (71/38/76/120/89/56/56 = 506/506) exit 0. No defects found.
`B-01-17` is closeable. Owner manual checks `OA-01`/`OA-02`/`OA-03` remain pending.
