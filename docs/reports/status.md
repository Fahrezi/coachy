# Status

- Workflow setup: complete.
- Current phase: 01 — scaffold — **complete, pending owner approval** (`awaiting_owner`, branch
  `phase-01-scaffold`, commit `dcc44045f2109d619d5d3d17d9bb422a748521b4`).
- Current feature: **none — all seven Phase 01 features ACCEPTED** (F01–F05 rework loop 0,
  F06 rework loop 1, F07 rework loop 0); phase completion is **done** — phase report
  `docs/reports/phase-01/phase-report.md`, phase gate `docs/reports/phase-01/phase-gate.md`,
  QA phase regression `docs/reports/phase-01/phase-regression-report.md` (verdict **PASS**,
  0 defects, fresh clone at `dcc4404`).
- Feature order: F01, F02, F03, F04, F05, F06, F07.
- Features accepted: F01 — workspace and root tooling (gate ACCEPT, rework loop 0;
  QA verdict PASS WITH NOTES, 0 blocker, 0 major, 2 minor);
  F02 — API worker health (`apps/api` Hono + `GET /api/health` + D1 binding config; gate
  ACCEPT, rework loop 0; QA verdict PASS WITH NOTES, 0 blocker, 0 major, 1 minor);
  F03 — web app shell (`apps/web` Vite + React + Tailwind + router + nav; gate ACCEPT,
  rework loop 0; QA verdict PASS WITH NOTES, 0 blocker, 0 major, 2 minor);
  F04 — web calls `/api/health` (zod client + Vite `/api` dev proxy + Home status states,
  plus the REQ-F04-10 nav active-state fix and the `B-01-06`/`B-01-07` carryover closures;
  gate ACCEPT, rework loop 0; QA verdict PASS WITH NOTES, 0 blocker, 0 major, 1 minor —
  `D-01-F04-1` accepted as a scoping adaptation);
  F05 — PWA: manifest, 192/512 icons, generated service worker, offline app shell
  (`vite-plugin-pwa ^2.0.0` dev-only, `src/pwa/pwaConfig.ts`, `/api/` `NetworkOnly`,
  `navigateFallback '/index.html'` + `/^\/api\//` denylist, `devOptions.enabled: false`;
  gate ACCEPT, rework loop 0; QA verdict PASS WITH NOTES, 0 blocker, 0 major, **0 minor**,
  7 notes triaged in the gate report);
  **F06 — dev-only "Load demo profile" stub (`apps/web/src/dev/LoadDemoProfileStub.tsx` +
  guarded Settings mount, no network/console, fully eliminated from `dist/**`; gate ACCEPT at
  **rework loop 1** — a QA round-0 FAIL on `D-01-F06-1` was closed in rework 1; QA round 1
  verdict **PASS**, 0 open defects, 0 blocker, 0 major, 0 minor)**;
  **F07 — `test:e2e` placeholder + README setup commands (`scripts/test-e2e-placeholder.mjs`
  printing the one-line Phase 9 notice and exiting 0, root `README.md` documenting the real
  setup/check commands with the 11-key root script inventory in both directions and the
  owner-only deploy boundary, root `package.json` `test:e2e` unchanged since F01; gate ACCEPT,
  rework loop 0; QA verdict PASS WITH NOTES, 0 blocker, 0 major, 0 minor — 56/56 tests)**.
- Open backlog: `B-01-01` (`pnpm typecheck` silently skips a package with no `typecheck`
  script; needs a later PM script-contract decision), `B-01-03` (pnpm ignored build script
  `esbuild`/`workerd`; observation), `B-01-05` (pnpm unmet peer `vitest@^4.1.0 || ^5.0.0`
  from `@cloudflare/workers-utils`; observation, no Phase 1 action per DR-08), `B-01-09`
  (health client does not check `content-type`; observation, later API card), `B-01-10`
  (`apps/web` bundle 348.14 kB minified, 7.22 kB CSS, and the bulk of the 347.71 KiB PWA
  precache after F06; observation, later size review), `B-01-13` (F05 icon generator script
  not committed; candidate later card with `apps/web/scripts/**`), `B-01-15` (Vitest resolves
  `import.meta.env.DEV` from the ambient shell `NODE_ENV`; observation + standing gate check —
  `pnpm test` with `NODE_ENV` unset, `development`, `test` **and** `NODE_ENV=production`; the
  F06 fix landed in rework 1 and QA added the guard `tests/f06/node-env-invariance.test.mjs`).
  Closed: `B-01-02`,
  `B-01-04`, `B-01-06` (nav active state — fixed by REQ-F04-10, `tests/f03` 75/75), `B-01-07`
  (`tests/f01` 71/71 with DR-06 as amended by DR-09), `B-01-08` (`D-01-F04-1` accepted as a
  test-scope scoping adaptation, rule recorded as DR-10), `B-01-11` (fresh `git clone` at the
  F04 commit `123b0b4` matched every expected number — F04 does not reopen), `B-01-12` (fresh
  `git clone` at the F05 commit `25db9e9` matched every expected number — install/lint/
  typecheck 8/`pnpm test` 19 files 177 tests in both `NODE_ENV` environments/format/build with
  the PWA artifacts, `tests/f01` 71/71, `tests/f02` 38/38, `tests/f03` 75/75, `tests/f04`
  119/119, `tests/f05` 89/89 — F05 does not reopen), `B-01-14` (F05 nuances accepted as-is),
  **`B-01-16`** (fresh `git clone` at the F06 commit `a663a76` matched every expected number —
  install 0, lint 0, typecheck 8, `pnpm test` 21 files / 202 tests ×4 `NODE_ENV`, format 0,
  build 0 with PWA artifacts, `tests/f01` 71/71, `tests/f02` 38/38, `tests/f03` 76/76,
  `tests/f04` 120/120, `tests/f05` 89/89, `tests/f06` 56/56 — F06 does not reopen),
  **`B-01-17`** (F07 committed at `dcc4404`; QA's full phase regression from a fresh `git clone`
  at that commit matched every expected number — install 0, lint 0, typecheck 8 `Done`,
  `pnpm test` 21 files / 202 tests ×4 `NODE_ENV`, format 0, build 0 with the PWA artifacts,
  `test:e2e` 0 with the placeholder notice, dry-run 0, `tests/f01` 71/71, `tests/f02` 38/38,
  `tests/f03` 76/76, `tests/f04` 120/120, `tests/f05` 89/89, `tests/f06` 56/56, `tests/f07`
  56/56 = 506/506 — F07 does not reopen), `B-01-18` (QA regression note `N-R-01`: stale
  `dist/index.html` 0.40 kB figure in PM docs; corrected to 0.57 kB here and in `memory-bank/**`).
- Next step: **owner review — hard stop.** Phase 01 is complete pending owner approval; no
  `OWNER_APPROVED.md` exists and PM never creates one. Owner instructions:
  `docs/reports/owner-actions.md` §"Phase 01 owner review"; gate: `phase-gate.md`. On approval
  the owner writes `docs/reports/phase-01/OWNER_APPROVED.md`; the orchestrator then merges
  `phase-01-scaffold` into `integration` (**no tag** — `m1-ready` is only eligible after
  Phase 11 owner approval) and `/phase 2` becomes allowed. On rejection: notes in
  `docs/reports/owner-feedback.md`, stay on the branch, PM opens a rework loop.
- Owner actions: none blocking; manual browser checks in `docs/reports/owner-actions.md` are
  due **before Phase 01 approval** — `OA-01` (health visible in the browser), `OA-02` (375 px
  usability) and **`OA-03` (offline app shell — `AC-F05-11`, the only F05 criterion not
  automated)** are all actionable now; `OA-04` (hosting target / real D1 id) is the one owner
  clarification pending at this review. Optional: `WRANGLER_SEND_METRICS=false` silences the
  wrangler CLI telemetry notice.
- Phase 1 plan: `docs/reports/phase-01/plan.md`; state: `docs/reports/phase-01/state.md`;
  phase report: `docs/reports/phase-01/phase-report.md`; phase gate:
  `docs/reports/phase-01/phase-gate.md`; QA phase regression:
  `docs/reports/phase-01/phase-regression-report.md`; backlog: `docs/reports/backlog.md`.
- Decisions added: DR-06 (Phase 1 dependency allowlist), DR-07 (Phase 1 defaults),
  DR-08 (`hono` 4.x line, wrangler/workers-types pins, vitest peer warning),
  DR-09 (`apps/web` dev allowlist additions: `@types/react` `^19.3.4`, `@types/react-dom`
  `^19.3.0`, `wrangler` `^4.173.1`; script texts unchanged, deploy still owner-only),
  DR-10 (colocated web source-scan scoping rule: the card decides the exception, one named
  file + one named pattern, a pinning assertion is mandatory, nothing deleted or lowered, QA
  verifies the diff), **DR-11** (A: `vite-plugin-pwa ^2.0.0` dependency record — already
  DR-06-allowlisted, dev-only Workbox 7.4.1 tree, no direct `workbox-*` declaration,
  bump/re-verification rule; B: PM written confirmation of the three `tests/f03` DR-10
  adaptations for F05), **DR-12** (A: PM written confirmation of the three F06 QA carryover
  adaptations — `tests/f03/package-contract.test.mjs`, `tests/f03/source-guards.test.mjs`,
  `tests/f04/source-guards.test.mjs`, each scoping-only with a stricter pin; B: the F03
  colocated page contract `apps/web/src/routes/pages.test.tsx` must be authorized in the card
  and updated **DEV-aware, never DEV-false-only**, with explicit `vi.stubEnv('DEV', …)` stubs
  and no global `DEV` pin in the root `vitest.config.ts`), **DR-13** (A: PM written
  confirmation of the F07 QA adaptation of `tests/f01/scope-boundary.test.mjs` — "no `scripts/`
  exists yet" became positive pinning, scoping-only and stricter; B: the `.env` rule for docs —
  AC-F07-7 bans `.env` instructions/assignments/files, a required negated "no `.env` needed"
  sentence is compliant; C: real browser e2e starts in **Phase 9**, confirmed by playbook
  Step 7 / v2 Phase 9).
- Build evidence: **gate-accepted at F03, updated at F04, F05 and F06, confirmed in the phase
  regression** — `pnpm build` runs `apps/web` `vite build` and emits `dist/index.html`
  (**0.57 kB**; F03 emitted 0.40 kB, F05 added the `theme-color` meta — `B-01-18`) +
  `dist/assets/index-*.css` (7.22 kB after F06) + `dist/assets/index-*.js` (348.14 kB │ gzip
  108.18 kB; was 263.85 kB / 83.73 kB before `zod`, `B-01-10`); since F05 it also emits
  `dist/manifest.webmanifest` (0.43 kB, contract fields + valid hex colors),
  `dist/registerSW.js` (0.13 kB), `dist/sw.js` (1312 B), `dist/workbox-*.js` and
  `dist/icons/icon-{192,512}.png` (byte-identical to `public/icons`); precache 7 entries /
  347.71 KiB with **no `/api/` URL**; built HTML/CSS/manifest carry no external origin; the
  F06 dev stub is fully eliminated from `dist/**` (grep exit 1 over all 9 dist files).
- Regression state at the phase regression (fresh clone at `dcc4404`): **`tests/f01` 71/71
  (F07 DR-13 A adaptation), `tests/f02` 38/38, `tests/f03` 76/76 (F06 QA adaptation + pin),
  `tests/f04` 120/120 (F06 QA adaptation + pin), `tests/f05` 89/89, `tests/f06` 56/56,
  `tests/f07` 56/56 — all seven QA suites green, 506/506**. Root `pnpm test` is
  **21 files / 202 tests in all four `NODE_ENV` environments** (`NODE_ENV` unset, `development`,
  `test`, `production`), zero skipped/focused/todo — `D-01-F06-1` is **closed** (rework 1).
  `pnpm test:e2e` runs the honest F07 placeholder (exit 0, one-line Phase 9 notice, no test
  results). `B-01-11`, `B-01-12`, `B-01-16` and **`B-01-17`** are closed (the F04, F05, F06 and
  F07 fresh-clone re-checks matched every number); clone `git status --porcelain` empty before
  and after all commands.
- Standing gate checks for every future gate: `pnpm typecheck` prints **8** `Done` lines
  (`B-01-01`), and `pnpm test` from the repo root is run with **`NODE_ENV` unset,
  `development`, `test` and `NODE_ENV=production`** (`B-01-15`, DR-12 B rule 5 as widened at
  the F06 ACCEPT gate).
