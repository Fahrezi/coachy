# Active Context

- Stage: Phase 1 (roadmap phase 1 of 23) in implementation.
- Current phase: 01 — scaffold, status `in_progress`, branch `phase-01-scaffold`.
- Current feature: **none — all seven Phase 01 features ACCEPTED** (F07 — `test:e2e`
  placeholder + README setup commands — gated **ACCEPT at rework loop 0**, QA verdict PASS WITH
  NOTES, 0 blocker, 0 major, 0 minor). Phase 01 is now in **completion**: orchestrator commits
  F07, QA runs the full phase regression at the F07 commit, PM writes `phase-report.md` +
  `phase-gate.md`.
- Accepted: F01 — workspace and root tooling (gate ACCEPT, rework loop 0); F02 — API worker
  health (`apps/api`, Hono + `GET /api/health` + D1 binding config; gate ACCEPT, rework loop
  0); F03 — web app shell (`apps/web`, Vite + React + Tailwind + react-router nav shell; gate
  ACCEPT, rework loop 0); F04 — web calls `/api/health` (zod client in
  `apps/web/src/api/health.ts`, Vite `/api` dev proxy, Home status states, plus the
  `REQ-F04-10` nav active-state fix; gate ACCEPT, rework loop 0; QA PASS WITH NOTES, 0
  blocker, 0 major, 1 minor `D-01-F04-1` accepted as a test-scope scoping adaptation);
  F05 — PWA: manifest, 192/512 icons, generated service worker, offline app shell
  (`vite-plugin-pwa ^2.0.0` dev-only, `apps/web/src/pwa/pwaConfig.ts`, `/api/` `NetworkOnly`,
  `navigateFallback '/index.html'` + `/^\/api\//` denylist, `devOptions.enabled: false`;
  gate ACCEPT, rework loop 0; QA PASS WITH NOTES, 0 blocker, 0 major, 0 minor, 7 notes
  triaged in the gate report; `OA-03` outstanding as an owner action);
  **F06 — dev-only "Load demo profile" stub (DR-01): `apps/web/src/dev/LoadDemoProfileStub.tsx`
  + `{import.meta.env.DEV ? <LoadDemoProfileStub /> : null}` mount in `SettingsPage.tsx`,
  `localStorage.setItem('coach.dev.demoProfileStub', '1')` only, no fetch/console, fully
  eliminated from `dist/**`, `source-scan.test.ts` DR-10 one-file scoping; gate ACCEPT at
  **rework loop 1** — QA round 0 FAIL on `D-01-F06-1` (env-dependent F03 `pages.test.tsx`
  buttons guard) closed in rework 1, QA round 1 **PASS**, 0 open defects; the fix made
  `apps/web/src/routes/pages.test.tsx` DEV-aware and env-independent (5 pages × 2 DEV branches
  = 10 cases, buttons pinned DEV-aware) and QA added `tests/f06/node-env-invariance.test.mjs`**;
  **F07 — `test:e2e` placeholder + README setup commands (`scripts/test-e2e-placeholder.mjs`
  dependency-free, one-line Phase 9 notice, exit 0, no test results; root `README.md` with
  prerequisites, install, dev servers 5173/8787, checks, the placeholder warning, the sanctioned
  `wrangler deploy --dry-run`, owner-only `deploy:api`/`deploy:web`, the 11-key root script
  inventory, workspace layout and what exists / does not exist yet; root `package.json`
  unchanged since F01; gate ACCEPT, rework loop 0, QA PASS WITH NOTES, 0 defects, `tests/f07`
  56/56; QA's `tests/f01` scope-boundary adaptation confirmed in writing per DR-10 → DR-13 A)**.
- Feature order: F01, F02, F03, F04, F05, F06, F07.
- Next action: **orchestrator commits F07** (`phase-01: test:e2e placeholder and README setup
  commands [F07]` — `README.md`, `scripts/test-e2e-placeholder.mjs`,
  `tests/f01/scope-boundary.test.mjs` (DR-13 A), `tests/f07/**`, the F07 reports and the PM doc
  updates; **exclude** unrelated `.commandcode/taste/taste.md` and `.openidea/`), **then QA runs
  the full phase regression at the F07 commit** from a fresh `git clone` (`B-01-17`, must close
  before the phase-01 gate) — expect `pnpm test:e2e` 0 with the one-line notice, `pnpm install
  --frozen-lockfile` 0, `pnpm lint` 0, `pnpm typecheck` **8** `Done`, `pnpm test` **21 files /
  202 tests** with `NODE_ENV` unset, `development`, `test` and `production`, `pnpm format:check`
  0, `pnpm build` 0 (PWA artifacts, precache 7 entries / 347.71 KiB), dry-run 0, and `tests/f01`
  71/71, `tests/f02` 38/38, `tests/f03` 76/76, `tests/f04` 120/120, `tests/f05` 89/89,
  `tests/f06` 56/56, `tests/f07` **56/56** (506 tests). **Then PM writes**
  `docs/reports/phase-01/phase-report.md` + `phase-gate.md`; the orchestrator sets `state.md`
  to `awaiting_owner` and **stops for owner review**.
- Blocker: none.
- Open backlog (minor, non-blocking): `B-01-01` (`pnpm typecheck` silently skips a package
  with no `typecheck` script — later PM script-contract decision), `B-01-03` (pnpm ignored
  build scripts `esbuild`/`workerd`, observation), `B-01-05` (pnpm unmet peer
  `vitest@^4.1.0 || ^5.0.0` from `@cloudflare/workers-utils`, observation — no Phase 1 action
  per DR-08), `B-01-09` (health client does not check `content-type`; later API card),
  `B-01-10` (`apps/web` bundle 348.14 kB minified, CSS 7.22 kB, now the bulk of the 347.71 KiB
  PWA precache; later size review), `B-01-13` (F05 icon generator script not committed;
  candidate later card with `apps/web/scripts/**`), `B-01-15` (Vitest resolves
  `import.meta.env.DEV` from the ambient shell `NODE_ENV` — standing gate check widened to the
  four-environment matrix; F06 fix landed in rework 1, guard test in place), **`B-01-17`** (F07
  uncommitted — commit **authorized** at the F07 ACCEPT gate; QA fresh-clone re-check at the F07
  commit; must close before the phase-01 gate).
  Closed: `B-01-02`, `B-01-04`, `B-01-06` (nav active state, `tests/f03` 75/75), `B-01-07`
  (`tests/f01` 71/71), `B-01-08` (`D-01-F04-1` accepted as scoping adaptation, DR-10),
  `B-01-11` (F04 fresh-clone re-check at `123b0b4` matched every number), `B-01-12` (F05
  fresh-clone re-check at `25db9e9` matched every number — F05 does not reopen), `B-01-14`
  (F05 nuances accepted as-is), **`B-01-16`** (F06 fresh-clone re-check at the F06 commit
  `a663a76` matched every number — F06 does not reopen).
- Owner action needed: `OA-01` (health visible in the browser) and **`OA-03` (offline app
  shell — `AC-F05-11`, the only F05 criterion not automated) are actionable now**; `OA-02`
  (manual 375 px browser check) still pending; `OA-04` (web hosting target / D1 id) at Phase 1
  review — see `docs/reports/owner-actions.md`. All owner-only and non-blocking; due before the
  Phase 1 owner review.
- Phase 1 files: `docs/reports/phase-01/plan.md`, `state.md`, `features/F01-*.md` …
  `features/F07-*.md`, gates `features/F01-…-gate.md` … `features/F07-readme-e2e-placeholder-gate.md`
  (**F06 ACCEPT at rework loop 1**, round-0 SEND BACK kept in its `## Gate History`;
  **F07 ACCEPT at rework loop 0**) plus `F06-web-demo-profile-stub-rework-1.md`; backlog
  `docs/reports/backlog.md`. Phase completion files (`phase-report.md`, `phase-gate.md`) are
  still to be written.
- Decisions: DR-06 (Phase 1 dependency allowlist), DR-07 (Phase 1 defaults), DR-08 (`hono` 4.x
  line, `wrangler` 4.173.1 / `@cloudflare/workers-types` 5.20261208.1 pins, vitest peer
  warning observation), DR-09 (`apps/web` dev allowlist additions `@types/react ^19.3.4`,
  `@types/react-dom ^19.3.0`, `wrangler ^4.173.1`), DR-10 (colocated web source-scan scoping
  rule, added at the F04 gate), DR-11 (A: `vite-plugin-pwa ^2.0.0` dependency record; B: PM
  written confirmation of the three `tests/f03` DR-10 adaptations for F05), DR-12 (A: PM
  written confirmation of the three F06 QA carryover adaptations — `tests/f03/package-contract`,
  `tests/f03/source-guards`, `tests/f04/source-guards`; B: the F03 colocated page contract
  `apps/web/src/routes/pages.test.tsx` must be authorized in the card whenever a feature makes a
  route page render a forbidden element, and updated DEV-aware — never DEV-false-only — with
  explicit `vi.stubEnv('DEV', …)` stubs and no global `DEV` pin in the root
  `vitest.config.ts`; **rule 5 addendum at the F06 ACCEPT gate: the standing gate check is the
  four-environment matrix** — `NODE_ENV` unset, `development`, `test`, `production` — with
  `tests/f06/node-env-invariance.test.mjs` as the machine guard), **DR-13** (A: PM written
  confirmation of the F07 QA adaptation of `tests/f01/scope-boundary.test.mjs` — "no `scripts/`
  exists yet" became positive pinning, scoping-only and stricter; B: the `.env` rule for docs —
  AC-F07-7 bans `.env` instructions/assignments/files while a required negated "no `.env`
  needed" sentence is compliant; C: real browser e2e starts in **Phase 9**, confirmed by
  playbook Step 7 / v2 Phase 9). `zod ^4.6.7` needed no new DR
  — it was already in the DR-06 allowlist.
- Build evidence now exists and is gate-accepted (F03, updated at F04, F05 and F06): `pnpm build`
  -> `apps/web` `vite build` -> `dist/index.html` 0.40 kB + CSS **7.22 kB** + JS **348.14 kB**
  (gzip 108.18 kB), plus since F05 `dist/manifest.webmanifest` (0.43 kB),
  `dist/registerSW.js` (0.13 kB), `dist/sw.js` (1312 B), `dist/workbox-*.js` and
  `dist/icons/icon-{192,512}.png` (precache 7 entries / **347.71 KiB**, no `/api/` URL); the
  F06 dev stub is fully eliminated from `dist/**`. Since F07 `pnpm test:e2e` runs the honest
  placeholder (exit 0, one-line Phase 9 notice, no test results) and `dist/**` is unchanged.
  `wrangler deploy --dry-run` remains the only
  wrangler command agents may run; F05 ran no wrangler command.
- Regression: **all seven QA suites green** — `tests/f01` 71/71 (F07 DR-13 A adaptation),
  `tests/f02` 38/38, `tests/f03`
  **76/76**, `tests/f04` **120/120**, `tests/f05` 89/89, **`tests/f06` 56/56** (52 + the QA
  `node-env-invariance` guard; ×3), **`tests/f07` 56/56** (×3) — 506 tests; `pnpm lint` /
  `typecheck` (8 `Done`) / `format:check` /
  `build` / `test:e2e` / dry-run all exit 0. Root `pnpm test`: **21 files / 202 tests in all
  four `NODE_ENV`
  environments** (`NODE_ENV` unset, `development`, `test`, `production`), zero
  skipped/focused/todo — `D-01-F06-1` **closed** in rework 1. Standing gate check from F06:
  always run `pnpm test` across the four-environment matrix (`B-01-15`).
- Rule reminder: no `OWNER_APPROVED.md` exists for Phase 01; only explicit owner approval at
  the phase gate creates it. Phase 01 stays `in_progress` until then.
