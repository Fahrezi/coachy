# Status

- Workflow setup: complete.
- Current phase: 01 — scaffold (in_progress, branch `phase-01-scaffold`).
- Current feature: **F07** — `test:e2e` placeholder + README setup commands (**in progress**,
  card `features/F07-readme-e2e-placeholder.md` as written; not yet started by the developer).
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
  verdict **PASS**, 0 open defects, 0 blocker, 0 major, 0 minor)**.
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
  F06 fix landed in rework 1 and QA added the guard `tests/f06/node-env-invariance.test.mjs`),
  **`B-01-16`** (F06 uncommitted — commit **authorized** at the F06 ACCEPT gate; fresh-clone
  re-check afterwards, close before the phase-01 gate). Closed: `B-01-02`, `B-01-04`,
  `B-01-06` (nav active state — fixed by REQ-F04-10, `tests/f03` 75/75), `B-01-07` (`tests/f01`
  71/71 with DR-06 as amended by DR-09), `B-01-08` (`D-01-F04-1` accepted as a test-scope
  scoping adaptation, rule recorded as DR-10), `B-01-11` (fresh `git clone` at the F04 commit
  `123b0b4` matched every expected number — F04 does not reopen), `B-01-12` (fresh `git clone`
  at the F05 commit `25db9e9` matched every expected number — install/lint/typecheck 8/
  `pnpm test` 19 files 177 tests in both `NODE_ENV` environments/format/build with the PWA
  artifacts, `tests/f01` 71/71, `tests/f02` 38/38, `tests/f03` 75/75, `tests/f04` 119/119,
  `tests/f05` 89/89 — F05 does not reopen), `B-01-14` (F05 nuances accepted as-is).
- Next step: **F07 to the developer** from the approved card
  `features/F07-readme-e2e-placeholder.md` as written — `README.md`,
  `scripts/test-e2e-placeholder.mjs`, root `package.json` `test:e2e` entry; `REQ-F07-1..7`,
  `AC-F07-1..8`; no other file, no new dependency. Then QA verifies F07 (`pnpm test:e2e` exit
  code + wording, README ↔ root-script inventory in both directions, every documented command
  runnable from a clean clone except the owner-only deploy scripts, no secrets/`.env`/health
  data, `pnpm test` in all four `NODE_ENV` environments, full regression) and PM gates F07 —
  F07 is the last Phase 01 feature, so a gate ACCEPT moves the phase to completion (QA full
  regression, `phase-report.md`, `phase-gate.md`, stop for owner review).
  **F06 is ACCEPTED** (gate
  `features/F06-web-demo-profile-stub-gate.md`, rework loop 1, `D-01-F06-1` closed, 0 open
  defects); the orchestrator is authorized to commit it now and QA then re-runs from a fresh
  `git clone` (`B-01-16`, may be folded into F07 QA).
- Owner actions: none blocking; manual browser checks in `docs/reports/owner-actions.md` are
  due before the Phase 1 owner review — `OA-01` (health visible in the browser) and now
  **`OA-03` (offline app shell — `AC-F05-11`, the only F05 criterion not automated)** are
  **actionable**, `OA-02` (375 px usability) still pending, `OA-04` (hosting target / real D1
  id) at the Phase 1 review. Optional: `WRANGLER_SEND_METRICS=false` silences the wrangler
  CLI telemetry notice.
- Phase 1 plan: `docs/reports/phase-01/plan.md`; state: `docs/reports/phase-01/state.md`;
  backlog: `docs/reports/backlog.md`.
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
  and no global `DEV` pin in the root `vitest.config.ts`).
- Build evidence: **gate-accepted at F03, updated at F04, F05 and F06** — `pnpm build` runs
  `apps/web` `vite build` and emits `dist/index.html` (0.40 kB) +
  `dist/assets/index-*.css` (7.22 kB after F06) + `dist/assets/index-*.js` (348.14 kB │ gzip
  108.18 kB; was 263.85 kB / 83.73 kB before `zod`, `B-01-10`); since F05 it also emits
  `dist/manifest.webmanifest` (0.43 kB, contract fields + valid hex colors),
  `dist/registerSW.js` (0.13 kB), `dist/sw.js` (1312 B), `dist/workbox-*.js` and
  `dist/icons/icon-{192,512}.png` (byte-identical to `public/icons`); precache 7 entries /
  347.71 KiB with **no `/api/` URL**; built HTML/CSS/manifest carry no external origin; the
  F06 dev stub is fully eliminated from `dist/**`.
- Regression state in the working tree: **`tests/f01` 71/71, `tests/f02` 38/38, `tests/f03`
  **76/76** (F06 QA adaptation + pin), `tests/f04` **120/120** (F06 QA adaptation + pin),
  `tests/f05` 89/89, `tests/f06` **56/56** (52 + the QA `node-env-invariance` guard) — all six
  QA suites green** (f06 ×3 runs). Root `pnpm test` is **21 files / 202 tests in all four
  `NODE_ENV` environments** (`NODE_ENV` unset, `development`, `test`, `production`), zero
  skipped/focused/todo — `D-01-F06-1` is **closed** (rework 1). `B-01-12` is closed (F05
  fresh-clone re-check matched); F06 remains uncommitted until the orchestrator commits it
  (`B-01-16`, now authorized).
- Standing gate checks for every future gate: `pnpm typecheck` prints **8** `Done` lines
  (`B-01-01`), and `pnpm test` from the repo root is run with **`NODE_ENV` unset,
  `development`, `test` and `NODE_ENV=production`** (`B-01-15`, DR-12 B rule 5 as widened at
  the F06 ACCEPT gate).
