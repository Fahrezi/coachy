# Active Context

- Stage: Phase 1 (roadmap phase 1 of 23) in implementation.
- Current phase: 01 — scaffold, status `in_progress`, branch `phase-01-scaffold`.
- Current feature: **F05 — PWA: manifest, icons, service worker, offline shell** (in progress,
  rework loop 0).
- Accepted: F01 — workspace and root tooling (gate ACCEPT, rework loop 0); F02 — API worker
  health (`apps/api`, Hono + `GET /api/health` + D1 binding config; gate ACCEPT, rework loop
  0); F03 — web app shell (`apps/web`, Vite + React + Tailwind + react-router nav shell; gate
  ACCEPT, rework loop 0); **F04 — web calls `/api/health` (zod client in
  `apps/web/src/api/health.ts`, Vite `/api` dev proxy, Home status states, plus the
  `REQ-F04-10` nav active-state fix; gate ACCEPT, rework loop 0; QA PASS WITH NOTES, 0
  blocker, 0 major, 1 minor `D-01-F04-1` accepted as a test-scope scoping adaptation)**.
- Feature order: F01, F02, F03, F04, F05, F06, F07.
- Next action: orchestrator commits F04 (`phase-01: web calls /api/health [F04]` —
  `apps/web/src/api/**`, `HomePage.tsx` + test, `AppShell.tsx` + test, `App.test.tsx`,
  `source-scan.test.ts`, `vite.config.ts`, `apps/web/package.json`, `pnpm-lock.yaml`,
  `tests/f01|f03|f04/**`, F04 reports + PM doc updates; `apps/web/dist` is gitignored); then
  developer builds F05 from `features/F05-web-pwa.md` (PM note added at the F04 gate: DR-10
  applies, `apps/web/src/source-scan.test.ts` is **not** in F05's Allowed Files and no
  exception is expected). QA verifies F05 and re-runs all four suites from a fresh `git clone`
  at the F04 commit (expect `tests/f01` 71/71, `tests/f02` 38/38, `tests/f03` 75/75,
  `tests/f04` 119/119 — `B-01-11`), and records `OA-03`.
- Blocker: none.
- Open backlog (minor, non-blocking): `B-01-01` (`pnpm typecheck` silently skips a package
  with no `typecheck` script — later PM script-contract decision), `B-01-03` (pnpm ignored
  build scripts `esbuild`/`workerd`, observation), `B-01-05` (pnpm unmet peer
  `vitest@^4.1.0 || ^5.0.0` from `@cloudflare/workers-utils`, observation — no Phase 1 action
  per DR-08), `B-01-09` (health client does not check `content-type`; observation, decide in a
  later API card), `B-01-10` (`apps/web` bundle 263.85 kB → 348.13 kB minified after adding
  full `zod`; observation, later size review), `B-01-11` (F04 uncommitted — commit + fresh-clone
  re-check, close before the phase-01 gate). Closed: `B-01-02`, `B-01-04`, **`B-01-06`** (nav
  active state, `tests/f03` 75/75), **`B-01-07`** (`tests/f01` 71/71), **`B-01-08`**
  (`D-01-F04-1` accepted as scoping adaptation, DR-10).
- Owner action needed: `OA-01` (health visible in the browser) is **actionable now** after
  F04; `OA-02` (manual 375 px browser check) still pending; `OA-03` after F05; `OA-04` (web
  hosting target / D1 id) at Phase 1 review — see `docs/reports/owner-actions.md`. All
  owner-only and non-blocking; due before the Phase 1 owner review.
- Phase 1 files: `docs/reports/phase-01/plan.md`, `state.md`, `features/F01-*.md` …
  `features/F07-*.md`, gates `features/F01-…-gate.md`, `F02-…-gate.md`, `F03-…-gate.md`,
  **`F04-web-health-integration-gate.md`**; backlog `docs/reports/backlog.md`.
- Decisions: DR-06 (Phase 1 dependency allowlist), DR-07 (Phase 1 defaults), DR-08 (`hono` 4.x
  line, `wrangler` 4.173.1 / `@cloudflare/workers-types` 5.20261208.1 pins, vitest peer
  warning observation), DR-09 (`apps/web` dev allowlist additions `@types/react ^19.3.4`,
  `@types/react-dom ^19.3.0`, `wrangler ^4.173.1`), **DR-10 (colocated web source-scan
  scoping rule, added at the F04 gate)**. `zod ^4.6.7` needed no new DR — it was already in
  the DR-06 allowlist.
- Build evidence now exists and is gate-accepted (F03, updated at F04): `pnpm build` ->
  `apps/web` `vite build` -> `dist/index.html` 0.40 kB + CSS 6.91 kB + JS 348.13 kB
  (gzip 108.18 kB). `wrangler deploy --dry-run` remains the only wrangler command agents may
  run; F04 ran only a local `wrangler dev` probe for the proxy check and stopped it.
- Regression: **all four QA suites green** in the working tree for the first time —
  `tests/f01` 71/71, `tests/f02` 38/38, `tests/f03` 75/75, `tests/f04` 119/119 (×3 each);
  root `pnpm test` 17 files / 156 tests; `pnpm lint` / `typecheck` (8 `Done`) /
  `format:check` / `build` all exit 0.
- Rule reminder: no `OWNER_APPROVED.md` exists for Phase 01; only explicit owner approval at
  the phase gate creates it. Phase 01 stays `in_progress` until then.
