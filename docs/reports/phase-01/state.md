# Phase 01 State

- Phase: 01
- Title: scaffold
- Status: in_progress
- Current feature: F04
- Feature order: F01, F02, F03, F04, F05, F06, F07
- Rework loop: 0
- Blocked: no
- Next: F04 — web calls `/api/health` (zod client, dev proxy, Home status). PM has amended the
  F04 card with the `D-01-F03-1` carry-over (`REQ-F04-10` / `AC-F04-12`, `AppShell.tsx` added
  to allowed files). Orchestrator commits F03 (`phase-01: web app shell [F03]`), then delegates
  F04 to developer. QA verifies F04 and, in the same pass, closes `B-01-06` and `B-01-07`.

## Feature Tracking
| Feature | Slug | Card | Dev report | Test report | Gate | Status |
|---|---|---|---|---|---|---|
| F01 | workspace-root-tooling | `features/F01-workspace-root-tooling.md` | `features/F01-workspace-root-tooling-dev-report.md` | `features/F01-workspace-root-tooling-test-report.md` | `features/F01-workspace-root-tooling-gate.md` | accepted (ACCEPT, rework loop 0) |
| F02 | api-worker-health | `features/F02-api-worker-health.md` | `features/F02-api-worker-health-dev-report.md` | `features/F02-api-worker-health-test-report.md` | `features/F02-api-worker-health-gate.md` | accepted (ACCEPT, rework loop 0) |
| F03 | web-app-shell | `features/F03-web-app-shell.md` | `features/F03-web-app-shell-dev-report.md` (round 1 BLOCKED on AC-F03-9 -> DR-09; round 2 READY) | `features/F03-web-app-shell-test-report.md` (PASS WITH NOTES) | `features/F03-web-app-shell-gate.md` | **accepted (ACCEPT, rework loop 0)** |
| F04 | web-health-integration | `features/F04-web-health-integration.md` (carries PM addendum: `B-01-06` nav active-state fix = `REQ-F04-10` / `AC-F04-12`) | pending | pending | pending | **in progress (current; rework loop 0)** |
| F05 | web-pwa | `features/F05-web-pwa.md` | pending | pending | pending | planned |
| F06 | web-demo-profile-stub | `features/F06-web-demo-profile-stub.md` | pending | pending | pending | planned |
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

## Orchestrator Actions Outstanding
- Commit F03: `phase-01: web app shell [F03]` — `apps/web/**` (including `apps/web/dist` is
  gitignored, do not add it), root `vitest.config.ts`, `pnpm-lock.yaml`, `tests/f03/**`, and
  the F03 dev/test/gate + backlog/state/status/memory-bank updates. The F04 card addendum is
  PM-owned and may ride the same commit.
- Post-commit: QA re-runs from a fresh `git clone` at the F03 commit
  (`pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm typecheck` 8 `Done`, `pnpm test` 14
  files / 64 tests, `pnpm format:check`, `pnpm build`, `node --test tests/f03/*.test.mjs`),
  folded into F04 verification. If any fails, F03 reopens.
- Delegate F04 to developer once the F04 card addendum is read (`REQ-F04-10` / `AC-F04-12`).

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
- Approved dependencies and Phase 1 defaults are recorded in `docs/reports/decisions.md`
  as DR-06, DR-07, DR-08, DR-09. Any dependency outside that allowlist needs a PM record
  first.
- `wrangler deploy --dry-run` is the only wrangler subcommand agents may run; the guard hook
  denies a real deploy, `wrangler secret`, and remote D1 commands. F03 ran **no** wrangler
  command at all.
- Standing check from F01 (`B-01-01`): at each feature gate QA confirms `pnpm typecheck`
  prints one `Done` line per workspace package that defines `typecheck` (7 after F02,
  8 after F03, 8 after F04 expected).
- Build evidence now exists: `pnpm build` runs `vite build` for `apps/web` and emits
  `dist/index.html` + JS + CSS. `pnpm test:e2e` is still the F01 placeholder until F07.
- Open owner action for F03/F04: `OA-02` (manual 375 px check at devtools device toolbar) is
  pending; `OA-01` (health visible in the browser) becomes actionable after F04. Both are due
  before the Phase 1 owner review (`docs/reports/owner-actions.md`).
