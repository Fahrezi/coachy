# Active Context

- Stage: Phase 1 (roadmap phase 1 of 23) — **complete, pending owner approval**.
- Current phase: 01 — scaffold, status **`awaiting_owner`**, branch `phase-01-scaffold`,
  commit `dcc44045f2109d619d5d3d17d9bb422a748521b4` (`phase-01: test:e2e placeholder and README
  setup commands [F07]`). Not merged into `integration`/`main`; **no tag** (`m1-ready` is only
  eligible after Phase 11 owner approval).
- Current feature: **none — all seven Phase 01 features ACCEPTED** (F01–F05 rework loop 0,
  **F06 rework loop 1**, F07 rework loop 0). No open defect anywhere: 0 blocker, 0 major,
  0 minor across the features and the phase regression.
- Next action: **owner review — hard stop** (`docs/workflow/WORKFLOW.md` §3-4). Owner reads
  `docs/reports/phase-01/phase-report.md` + `phase-gate.md`, runs the manual checks `OA-01`
  (health visible in the browser), `OA-02` (375 px usability) and `OA-03` (offline app shell —
  `AC-F05-11`, the only F05 criterion not automated), answers `OA-04` (hosting target / real D1
  id), records results in `docs/reports/owner-feedback.md`, and then writes
  `docs/reports/phase-01/OWNER_APPROVED.md` to approve (or notes to reject). Instructions:
  `docs/reports/owner-actions.md` §"Phase 01 owner review". After approval the orchestrator
  merges `phase-01-scaffold` → `integration` and `/phase 2` becomes allowed. **PM never writes
  `OWNER_APPROVED.md`; no Phase 02 work may start until it exists.**
- Blocker: **none.** The only owner clarification pending is `OA-04` (non-blocking).

## Phase 01 Acceptance Record

- Feature gates: **all 7 ACCEPT** — F01 workspace + root tooling (loop 0), F02 API worker health
  (loop 0), F03 web app shell (loop 0), F04 web calls `/api/health` (loop 0), F05 PWA (loop 0),
  **F06 dev-only demo stub (rework loop 1** — round-0 QA FAIL on 1 major `D-01-F06-1`, closed
  in rework 1 with no product/config change), F07 `test:e2e` placeholder + README (loop 0).
- Phase regression (QA, `docs/reports/phase-01/phase-regression-report.md`, verdict **PASS**,
  0 defects) from a **fresh `git clone`** at `dcc4404`, clone `git status --porcelain` empty
  before and after:
  - QA suites **f01 71/71 · f02 38/38 · f03 76/76 · f04 120/120 · f05 89/89 · f06 56/56 ·
    f07 56/56 = 506/506**, zero failed/skipped/cancelled.
  - Root commands: `pnpm install --frozen-lockfile` 0 (`Packages: +588` … `Done in 4s`),
    `pnpm lint` 0, `pnpm typecheck` 0 (**8** `Done` lines), `pnpm test` **21 files / 202 tests**
    with `NODE_ENV` unset, `development`, `test` **and** `production`, `pnpm format:check` 0,
    `pnpm build` 0, `pnpm test:e2e` 0 (one-line Phase 9 notice), `pnpm --filter @coach/api exec
    wrangler deploy --dry-run` 0 (`Total Upload: 63.35 KiB / gzip: 16.08 KiB`, `env.DB
    (coach-app-db)      D1 Database`, `--dry-run: exiting now.`).
  - Build (PWA build evidence): `dist/index.html` **0.57 kB**, `dist/assets/index-*.css`
    7.22 kB, `dist/assets/index-*.js` 348.14 kB │ gzip 108.18 kB, `dist/manifest.webmanifest`
    0.43 kB, `dist/registerSW.js` 0.13 kB, `dist/sw.js` (1312 B), `dist/workbox-abeb32eb.js`,
    `dist/icons/icon-{192,512}.png`; `PWA v2.0.0`, `precache 7 entries (347.71 KiB)` with no
    `/api/` URL.
  - Dev-only stub absent from production: grep for `Load demo profile` /
    `coach.dev.demoProfileStub` / `LoadDemoProfileStub` / `Demo profile stub loaded` over all 9
    `dist` files → exit 1 (no match).
  - No deploy, secret, production-credential, or real-deploy command was ever run; the only
    wrangler subcommand used was `deploy --dry-run`. No paid/third-party hosted service, no
    `.env` file, no secret, no training or health data.

## What Exists (Phase 01 delivered)

- Root pnpm workspace: root `package.json` (11 contracted scripts: `dev`, `dev:web`, `dev:api`,
  `build`, `test`, `lint`, `typecheck`, `format:check`, `deploy:api`, `deploy:web`,
  `test:e2e`), `pnpm-workspace.yaml`, `tsconfig.base.json`, `eslint.config.js`, prettier config
  + ignore, root `vitest.config.ts` (`apps/*` + `packages/*` projects, `apps/web` → jsdom with
  `test.env.NODE_ENV = 'test'`), `.gitignore`, `pnpm-lock.yaml`.
- `packages/{shared,fitness,planner,coach-engine,agent,storage}` placeholder packages (typed
  stub + one test each) and `db/migrations/README.md` (three-table rule, no SQL migrations).
- `apps/api` (`@coach/api`): Hono 4.x Worker, route table exactly `['GET /api/health']` → 200
  `content-type: application/json; charset=UTF-8`, body byte-exact
  `{"status":"ok","service":"coach-api"}`; default 404 for other paths/methods (`HEAD` → 200 by
  RFC 9110 GET⇒HEAD, `B-01-04`); no logging, no CORS, no auth, no assets, health never touches
  the D1 binding; `wrangler.toml` with placeholder `database_id` and the single `env.DB`
  (`coach-app-db`) binding.
- `apps/web` (`@coach/web`): Vite + React 19 + Tailwind v4 + react-router 7; routes `/`,
  `/plan`, `/reviews`, `/settings`, `*`; `AppShell` (header, `<nav aria-label="Primary">` with 4
  links, `<main>`); fluid 375 px layout, no external origin; colocated component/route tests plus
  `src/source-scan.test.ts` guards (DR-10 scoping); zod health client
  (`apps/web/src/api/health.ts`: `HEALTH_ENDPOINT '/api/health'`, 5000 ms `AbortController`,
  four reason codes, never throws, never logs) behind the Vite `/api` → `127.0.0.1:8787` dev
  proxy; Home states `Checking API…` / `API: ok` / `API: unreachable (<reason>)`; PWA
  (`src/pwa/pwaConfig.ts`, manifest, 192/512 icons, `devOptions.enabled: false`,
  `navigateFallback '/index.html'` + `/^\/api\//` denylist, `/api/` `NetworkOnly`);
  `src/dev/LoadDemoProfileStub.tsx` mounted in `SettingsPage.tsx` behind
  `import.meta.env.DEV`.
- `scripts/test-e2e-placeholder.mjs` (dependency-free, one-line Phase 9 notice, exit 0) and root
  `README.md` (prerequisites, install, `pnpm dev` 5173/8787, checks, the placeholder warning, the
  sanctioned dry-run, owner-only `deploy:api`/`deploy:web`, the 11-key script inventory,
  workspace layout, what does not exist yet).

## Open Backlog (all minor / observation — none blocks the phase)

`B-01-01` (`pnpm typecheck` silently skips a package with no `typecheck` script; needs a **Phase 2
tooling card** — F07 landed without it), `B-01-03` (pnpm `Ignored build scripts: esbuild,
workerd`), `B-01-05` (unmet peer `vitest@^4.1.0 || ^5.0.0` from `@cloudflare/workers-utils`; no
Phase 1 action per DR-08), `B-01-09` (health client does not check `content-type`; decide when an
API route returns another content type), `B-01-10` (bundle 348.14 kB JS / 7.22 kB CSS, the bulk
of the 347.71 KiB precache — later size review, e.g. narrower `zod` import or `zod/mini`), `B-01-13`
(F05 icon generator is a throwaway script outside the repo — candidate later card with
`apps/web/scripts/**`), `B-01-15` (Vitest resolves `import.meta.env.DEV` from the ambient shell
`NODE_ENV` — observation + standing four-environment gate check; F06 fix landed in rework 1 and
`tests/f06/node-env-invariance.test.mjs` guards it).

Closed: `B-01-02`, `B-01-04`, `B-01-06` (nav active state, `tests/f03` 75/75), `B-01-07`
(`tests/f01` 71/71 with DR-06 as amended by DR-09), `B-01-08` (`D-01-F04-1` scoping adaptation,
DR-10), `B-01-11`, `B-01-12`, `B-01-14`, `B-01-16`, **`B-01-17`** (F07 committed at `dcc4404`;
fresh-clone regression matched every number — closed at the Phase 01 gate), **`B-01-18`** (QA
`N-R-01` stale `dist/index.html` size in PM docs — corrected here, in `status.md` and
`progress.md`).

## Phase 01 Files

`docs/reports/phase-01/plan.md`, `state.md` (`awaiting_owner`), `phase-report.md`,
`phase-gate.md`, `phase-regression-report.md`, `features/F01-…` … `features/F07-…` cards, dev
reports, test reports and gates (F06: SEND BACK round 0 kept in `## Gate History`, ACCEPT at
rework loop 1, plus `F06-web-demo-profile-stub-rework-1.md`); `docs/reports/status.md`,
`backlog.md`, `decisions.md`, `owner-actions.md`, `owner-feedback.md`.

## Decisions in Force (docs/reports/decisions.md)

DR-06 (Phase 1 dependency allowlist, amended by DR-09), DR-07 (Phase 1 defaults),
DR-08 (`hono` 4.x line, `wrangler` 4.173.1 / `@cloudflare/workers-types` 5.20261208.1 pins,
vitest peer disposition), DR-09 (`apps/web` dev allowlist: `@types/react ^19.3.4`,
`@types/react-dom ^19.3.0`, `wrangler ^4.173.1`), DR-10 (card-decides source-scan scoping rule),
DR-11 (A: `vite-plugin-pwa ^2.0.0` record; B: F03 QA adaptation confirmation), DR-12 (A: F06 QA
adaptation confirmation; B: DEV-aware page-contract rule + four-environment gate check), DR-13
(A: F07 QA adaptation confirmation; B: `.env` documentation ruling; C: real browser e2e arrives
in Phase 9).

## Rules to Carry Forward (Phase 2 onward)

- Standing gate checks: `pnpm typecheck` must print **8** `Done` lines (`B-01-01`), and
  `pnpm test` from the repo root must pass with **`NODE_ENV` unset, `development`, `test` and
  `NODE_ENV=production`** (`B-01-15`, DR-12 B rule 5).
- Dependency rule: nothing outside the DR-06/DR-09 allowlist without a new PM record. Playwright
  arrives in Phase 9 (DR-13 C); `vite-plugin-pwa` bump rules in DR-11 A.
- Feature cards must list every earlier-owned guard they invalidate (`apps/web/src/source-scan.test.ts`
  per DR-10; `apps/web/src/routes/pages.test.tsx` per DR-12 B) — a missing file in Allowed Files
  was the root cause of `D-01-F06-1`.
- README drift is a later-card duty: the README documents the Phase 1 state only, so Phase 2
  cards must update the workspace layout, script table and "what exists" lists.
- Agents never deploy and never run `deploy:api`/`deploy:web`; the only wrangler subcommand
  allowed is `wrangler deploy --dry-run`. No `OWNER_APPROVED.md` exists for Phase 01 — only
  explicit owner approval creates it.
