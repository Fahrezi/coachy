# Phase 01 State

- Phase: 01
- Title: scaffold
- Status: in_progress
- Current feature: F05
- Feature order: F01, F02, F03, F04, F05, F06, F07
- Rework loop: 0
- Blocked: no
- Next: F05 — PWA: manifest, icons, service worker, offline shell. Orchestrator commits F04
  (`phase-01: web calls /api/health [F04]`) and delegates F05 to developer from
  `features/F05-web-pwa.md` (PM note added at the F04 gate: the colocated
  `apps/web/src/source-scan.test.ts` is **not** in F05's Allowed Files and no exception is
  expected — a conflict means stop and report, per DR-10). QA verifies F05, re-runs all four
  QA suites from a fresh `git clone` at the F04 commit (expected: `tests/f01` 71/71,
  `tests/f02` 38/38, `tests/f03` 75/75, `tests/f04` 119/119 — `B-01-11`), and records `OA-03`.

## Feature Tracking
| Feature | Slug | Card | Dev report | Test report | Gate | Status |
|---|---|---|---|---|---|---|
| F01 | workspace-root-tooling | `features/F01-workspace-root-tooling.md` | `features/F01-workspace-root-tooling-dev-report.md` | `features/F01-workspace-root-tooling-test-report.md` | `features/F01-workspace-root-tooling-gate.md` | accepted (ACCEPT, rework loop 0) |
| F02 | api-worker-health | `features/F02-api-worker-health.md` | `features/F02-api-worker-health-dev-report.md` | `features/F02-api-worker-health-test-report.md` | `features/F02-api-worker-health-gate.md` | accepted (ACCEPT, rework loop 0) |
| F03 | web-app-shell | `features/F03-web-app-shell.md` | `features/F03-web-app-shell-dev-report.md` (round 1 BLOCKED on AC-F03-9 -> DR-09; round 2 READY) | `features/F03-web-app-shell-test-report.md` (PASS WITH NOTES) | `features/F03-web-app-shell-gate.md` | **accepted (ACCEPT, rework loop 0)** |
| F04 | web-health-integration | `features/F04-web-health-integration.md` (PM addendum: `B-01-06` nav active-state fix = `REQ-F04-10` / `AC-F04-12`; post-gate: `apps/web/src/source-scan.test.ts` added to Allowed Files, `D-01-F04-1` accepted) | `features/F04-web-health-integration-dev-report.md` | `features/F04-web-health-integration-test-report.md` (PASS WITH NOTES, 0 blocker, 0 major, 1 minor) | `features/F04-web-health-integration-gate.md` | **accepted (ACCEPT, rework loop 0)** |
| F05 | web-pwa | `features/F05-web-pwa.md` (PM note at F04 gate: DR-10 scan rule, no source-scan exception expected) | pending | pending | pending | **in progress (current; rework loop 0)** |
| F06 | web-demo-profile-stub | `features/F06-web-demo-profile-stub.md` (`apps/web/src/source-scan.test.ts` pre-authorized for the `localStorage` marker scoping, DR-10) | pending | pending | pending | planned |
| F07 | readme-e2e-placeholder | `features/F07-readme-e2e-placeholder.md` | pending | pending | pending | planned |

## Gate Outcomes
- **F01** — ACCEPT (QA: PASS WITH NOTES, 0 blocker, 0 major, 2 minor). Evidence: 9/9 AC pass;
  `pnpm lint` / `pnpm typecheck` / `pnpm test` (6 files, 6 tests) / `pnpm format:check` exit 0
  at repo root and in a clean copy; QA suite 71/71 pass. `pnpm build` exit 0 is NOT build
  evidence (no `build` script exists yet).
  - D-01-F01-1 (minor) -> `B-01-01`: `pnpm typecheck` silently skips a package without a
    `typecheck` script; needs a PM script-contract change in a later card. Not waived.
  - D-01-F01-2 (minor) -> `B-01-02`: F01 uncommitted, clean-copy check not a real `git clone`.
    Now CLOSED at the F02 gate (real `git clone` at `8fd2dcf`, install and checks pass).
  - D-01-F01-3-class observation -> `B-01-03`: pnpm "Ignored build scripts: esbuild"
    (repeats as `workerd`; observation only).
- **F02** — ACCEPT (QA: PASS WITH NOTES, 0 blocker, 0 major, 1 minor; rework loop 0).
  Evidence: 9/9 AC pass; `pnpm lint` 0, `pnpm typecheck` 0 (7 `Done` lines = 6 `packages/*` +
  `apps/api`, satisfying the `B-01-01` standing check), `pnpm test` 0 (10 files / 29 tests,
  `|apps/api|` 4 files / 23 tests), `pnpm format:check` 0,
  `wrangler deploy --dry-run` exit 0 listing `env.DB (coach-app-db) D1 Database`;
  QA suite `tests/f02` 38/38 three times; `tests/f01` 71/71; live local `wrangler dev` probe
  matches the contract and was cleaned up. `pnpm build` still not build evidence (F03 adds
  `vite build`).
  - D-01-F02-1 (minor) -> `B-01-04`: `HEAD /api/health` returns 200 via Hono's default HEAD
    mapping. Decision: ACCEPT AS-IS (RFC 9110 GET=>HEAD, no extra route, empty body, no data
    leak); card clarified post-gate; no code change, not waived against the AC (the tested
    method set `POST/PUT/DELETE/PATCH/OPTIONS` is unchanged).
  - F01 test adaptations (`tests/f01/**`): PM confirmed scoping-only for approved Phase 1
    workspace growth, lockfile DR-06 guard is per-importer and stricter; no weakening.
  - New observation `B-01-05`: pnpm unmet peer `vitest@^4.1.0 || ^5.0.0` from
    `@cloudflare/workers-utils`; disposition recorded in DR-08 (no Phase 1 bump).
  - Decision record added: DR-08 (`hono` 4.x line, `wrangler`/`@cloudflare/workers-types`
    pins, vitest peer warning).
- **F03** — **ACCEPT** (QA: PASS WITH NOTES, 0 blocker, 0 major, 2 minor; rework loop 0).
  Evidence: 10/10 AC evidenced (AC-F03-7 structural PASS; manual 375 px check stays owner
  action `OA-02`); `pnpm lint` 0, `pnpm typecheck` 0 with **8** `Done` lines (6 `packages/*` +
  `apps/api` + `apps/web`, `B-01-01` standing check satisfied), `pnpm test` 0 (14 files / 64
  tests, `|apps/web|` 4 files / 35 tests), `pnpm format:check` 0, `NODE_ENV=production pnpm
  test` 0, `pnpm build` 0 (**first real build evidence in Phase 1**: `dist/index.html` 0.40 kB
  + `index-BRBo_7oC.css` 6.49 kB + `index-597YS5cp.js` 263.85 kB), `pnpm install
  --frozen-lockfile` 0; QA suite `tests/f03` 72 tests / 71 pass / 1 deterministic fail;
  `tests/f02` 38/38; `tests/f01` 69/71 in the working tree and 71/71 from a fresh clone at
  `ae02775`; DR-09 dependency contract verified (3 `apps/web` dev additions, single resolved
  `wrangler@4.173.1`, bundle byte-identical to round 1, no wrangler command run).
  - D-01-F03-1 (minor) -> `B-01-06`: nested path `/plan/extra` renders `Not found` while the
    `Plan` nav link carries `aria-current="page"` (`end` only on `/`). **Fixed now**: folded
    into the F04 card as `REQ-F04-10` / `AC-F04-12` with `AppShell.tsx` in allowed files.
    Closure condition: `tests/f03` 72/72 with no test edit, F03 nav contract unchanged.
  - D-01-F03-2 (minor, test-scope) -> `B-01-07`: `tests/f01` DR-06 allowlist predates DR-09.
    QA-only scoping adaptation confirmed by PM (same class as the F02 adaptation; no
    assertion lowered). Closure condition: `tests/f01` 71/71 in the working tree and from a
    fresh clone.
  - Both `B-01-06` and `B-01-07` **must be closed before the Phase 1 gate**: the phase gate
    cannot claim regression PASS while a QA suite is red.
  - Decision record: none new at this gate (DR-09 was recorded before QA ran and is now
    evidenced).
- **F04** — **ACCEPT** (QA: PASS WITH NOTES, 0 blocker, 0 major, 1 minor; rework loop 0).
  Evidence: 12/12 AC pass (`AC-F04-1..12`), `REQ-F04-1..10` evidenced; `pnpm install
  --frozen-lockfile` 0, `pnpm lint` 0, `pnpm typecheck` 0 with **8** `Done` lines (`B-01-01`
  standing check satisfied), `pnpm test` 0 (**17 files / 156 tests**, was 14/64), `NODE_ENV=
  production pnpm test` 17/156, `pnpm format:check` 0, `pnpm build` 0 (`dist/index.html`
  0.40 kB + `index-*.css` 6.91 kB + `index-*.js` 348.13 kB │ gzip 108.18 kB); QA suites
  `tests/f04` **119/119** (×3), `tests/f03` **75/75** (×3), `tests/f01` **71/71** (×3),
  `tests/f02` **38/38** — **all four QA suites green for the first time in Phase 1**. QA also
  ran a negative mutation set (M1-M8: schema strictness, timeout reason mapping, missing
  `clearTimeout`, nav matching, missing unmount abort, `dangerouslySetInnerHTML`, proxy
  target, deleted client) and every mutation failed the new tests, so the suite is proven to
  fail on broken behaviour. Fresh `git clone` at HEAD `3d9e26a` confirms the F03 baseline
  (F02 38/38 green; `tests/f01` 69/71 = `B-01-07`; `tests/f03` 71/72 = `B-01-06`).
  - **Carryovers closed:** `B-01-06` (REQ-F04-10 nav active state: 16-path matrix green, the
    F03 assertion flipped to PASS **unedited**, `tests/f03` 75/75, F03 nav contract
    unchanged, `App.tsx`/page files untouched) and `B-01-07` (`tests/f01` 71/71 with DR-06 as
    amended by DR-09, membership guard intact). No QA suite is red.
  - `D-01-F04-1` (minor, test-scope) -> `B-01-08` (**closed**): developer edited
    `apps/web/src/source-scan.test.ts` (not in Allowed Files) to re-scope the tree-wide
    `fetch(` scan for the sanctioned `apps/web/src/api/health.ts` and add a pinning assertion
    — nothing deleted, no assertion lowered, disclosed in the dev report. **PM decision:
    accepted as a scoping adaptation, no rework loop**; the card omission was a PM defect.
    Card updated post-gate (file added to F04 Allowed Files), standing rule **DR-10**
    recorded, **F06 pre-authorized** (its `localStorage` marker collides with the scan's
    storage rule), F05 card noted (no exception expected).
  - Observations -> backlog, accepted as-is: `B-01-09` (`content-type` not checked by the
    health client), `B-01-10` (`apps/web` bundle 263.85 kB → 348.13 kB minified after adding
    full `zod`).
  - `OA-01` (health visible in the browser) is now **actionable** — owner-only, non-blocking;
    `OA-02` still pending. Both due before the Phase 1 owner review.
  - Decision record added: **DR-10** (colocated web source-scan scoping rule).

## Orchestrator Actions Outstanding
- Commit F04: `phase-01: web calls /api/health [F04]` — `apps/web/src/api/**`,
  `apps/web/src/routes/HomePage.tsx` (+ colocated test), `apps/web/src/components/AppShell.tsx`
  (+ colocated test), `apps/web/src/App.test.tsx`, `apps/web/src/source-scan.test.ts`,
  `apps/web/vite.config.ts`, `apps/web/package.json`, `pnpm-lock.yaml`, `tests/f01/**`,
  `tests/f03/**`, `tests/f04/**`, plus the F04 dev/test/gate reports and the PM card/backlog/
  decisions/state/status/memory-bank updates. `apps/web/dist` is gitignored — do not add it.
  F04 is uncommitted, so all F04 evidence is working-tree evidence (`B-01-11`).
- F03 is committed at `3d9e26a` (`phase-01: web app shell [F03]`); the F03 post-commit
  fresh-clone re-run was done inside F04 QA and is green for F02 (38/38) with the two then-open
  QA items (`B-01-06`, `B-01-07`) now closed. No F03 action remains.
- Post-commit (folded into F05 QA, `B-01-11`): from a fresh `git clone` at the F04 commit
  expect `pnpm install --frozen-lockfile` 0, `pnpm lint` 0, `pnpm typecheck` 8 `Done`,
  `pnpm test` 17 files / 156 tests, `pnpm format:check` 0, `pnpm build` 0,
  `tests/f01` 71/71, `tests/f02` 38/38, `tests/f03` 75/75, `tests/f04` 119/119. If any number
  differs, F04 reopens.
- Delegate F05 to developer from `features/F05-web-pwa.md` (PM note added at the F04 gate:
  DR-10 applies, `apps/web/src/source-scan.test.ts` is **not** in F05's Allowed Files and no
  exception is expected).

## Escalations
- none (no behavior-changing spec contradiction found; see plan.md "Owner Decisions Needed"
  for non-blocking defaults)

## Notes
- Branch: `phase-01-scaffold` (created from `integration` by the orchestrator).
- F01 accepted: root workspace (`package.json`, `pnpm-workspace.yaml`, `tsconfig.base.json`,
  `eslint.config.js`, prettier configs, `vitest.config.ts`, `.gitignore`, `pnpm-lock.yaml`),
  six placeholder packages (`packages/{shared,fitness,planner,coach-engine,agent,storage}`),
  and `db/migrations/README.md`.
- F02 accepted: `apps/api` (`@coach/api`) with `src/{app,env,index,vite-raw-d}.ts`,
  `src/routes/health.ts`, `wrangler.toml` (placeholder `database_id`, no account_id/routes/
  vars/secrets/assets/observability), `package.json`, `tsconfig.json`, four colocated test
  files. Root `vitest.config.ts` unchanged — its dynamic `apps/*` collection already registers
  `apps/api` with `environment: 'node'`. Root `package.json` unchanged.
- F03 accepted: `apps/web` (`@coach/web`) — `index.html`, `vite.config.ts` (react +
  `@tailwindcss/vite` only; F04 adds the proxy, F05 the PWA), `tsconfig.json`,
  `src/{main.tsx,index.css,App.tsx}`, `src/components/AppShell.tsx` (header + 4-item
  `<nav aria-label="Primary">` + `<main>`), five route pages
  (`HomePage/PlanPage/ReviewsPage/SettingsPage/NotFoundPage`), four colocated test files
  (35 tests), and a source-scan guard test. Root `vitest.config.ts` gained
  `apps/web` -> `environment: 'jsdom'` plus `test.env: { NODE_ENV: 'test' }`. Root
  `package.json` unchanged. `apps/web` devDependencies: DR-06 names plus DR-09's
  `@types/react ^19.3.4`, `@types/react-dom ^19.3.0`, `wrangler ^4.173.1`.
- F04 accepted: `apps/web/src/api/health.ts` (zod strict client: `HEALTH_ENDPOINT`,
  `HEALTH_TIMEOUT_MS = 5000`, `healthResponseSchema`, `HealthResult`, `fetchHealth` —
  never throws, never logs, `AbortController` + cleared timer) + colocated
  `health.test.ts`/`devProxy.test.ts`; `routes/HomePage.tsx` renders `Checking API…` /
  `API: ok` + `service` as untrusted text / `API: unreachable (<reason>)`, aborts on unmount;
  `components/AppShell.tsx` nav active state via `Link` + react-router `matchPath`
  (REQ-F04-10, closes `B-01-06`); `vite.config.ts` dev proxy `/api` →
  `http://127.0.0.1:8787` (`changeOrigin: false`); `apps/web/package.json` adds `zod ^4.6.7`
  (DR-06 allowlist; lockfile delta confined to the `apps/web` importer + `zod@4.6.7`).
  `apps/web` colocated tests 7 files / 127 tests; root `pnpm test` 17 files / 156 tests. No
  new dependency outside DR-06, no server change, no root config change.
- Approved dependencies and Phase 1 defaults are recorded in `docs/reports/decisions.md`
  as DR-06, DR-07, DR-08, DR-09, DR-10. Any dependency outside that allowlist needs a PM
  record first. DR-10 is the colocated web source-scan (`apps/web/src/source-scan.test.ts`)
  scoping rule added at the F04 gate: the card decides the exception, the exemption is one
  named file + one named pattern, a new pinning assertion is mandatory, no assertion may be
  deleted or lowered, and QA verifies the diff.
- `wrangler deploy --dry-run` is the only wrangler subcommand agents may run; the guard hook
  denies a real deploy, `wrangler secret`, and remote D1 commands. F03 ran **no** wrangler
  command; F04 ran only `pnpm --filter @coach/api dev` (`wrangler dev --port 8787`) for a
  local proxy probe and stopped it — no deploy command, no `deploy:web`/`deploy:api`.
- Standing check from F01 (`B-01-01`): at each feature gate QA confirms `pnpm typecheck`
  prints one `Done` line per workspace package that defines `typecheck` (7 after F02,
  **8 after F03 and 8 after F04**, 8 expected for F05-F06).
- Build evidence now exists: `pnpm build` runs `vite build` for `apps/web` and emits
  `dist/index.html` + JS + CSS; after F04 the bundle is `dist/index.html` 0.40 kB +
  `index-*.css` 6.91 kB + `index-*.js` 348.13 kB (gzip 108.18 kB) — the JS/CSS growth from
  `zod` is tracked as `B-01-10`. `pnpm test:e2e` is still the F01 placeholder until F07.
- Open owner actions before the Phase 1 owner review (`docs/reports/owner-actions.md`):
  `OA-01` (health result visible in the browser — **actionable now**, after F04), `OA-02`
  (manual 375 px check) still pending, `OA-03` (offline app shell) after F05, `OA-04`
  (web hosting target / real D1 id) at the Phase 1 review. All owner-only and non-blocking.
