# Status

- Workflow setup: complete.
- Current phase: 01 — scaffold (in_progress, branch `phase-01-scaffold`).
- Current feature: F05 — PWA: manifest, icons, service worker, offline shell (in progress,
  rework loop 0).
- Feature order: F01, F02, F03, F04, F05, F06, F07.
- Features accepted: F01 — workspace and root tooling (gate ACCEPT, rework loop 0;
  QA verdict PASS WITH NOTES, 0 blocker, 0 major, 2 minor);
  F02 — API worker health (`apps/api` Hono + `GET /api/health` + D1 binding config; gate
  ACCEPT, rework loop 0; QA verdict PASS WITH NOTES, 0 blocker, 0 major, 1 minor);
  F03 — web app shell (`apps/web` Vite + React + Tailwind + router + nav; gate ACCEPT,
  rework loop 0; QA verdict PASS WITH NOTES, 0 blocker, 0 major, 2 minor);
  **F04 — web calls `/api/health` (zod client + Vite `/api` dev proxy + Home status states,
  plus the REQ-F04-10 nav active-state fix and the `B-01-06`/`B-01-07` carryover closures;
  gate ACCEPT, rework loop 0; QA verdict PASS WITH NOTES, 0 blocker, 0 major, 1 minor —
  `D-01-F04-1` accepted as a scoping adaptation)**.
- Open backlog: `B-01-01` (`pnpm typecheck` silently skips a package with no `typecheck`
  script; needs a later PM script-contract decision), `B-01-03` (pnpm ignored build script
  `esbuild`/`workerd`; observation), `B-01-05` (pnpm unmet peer `vitest@^4.1.0 || ^5.0.0`
  from `@cloudflare/workers-utils`; observation, no Phase 1 action per DR-08), `B-01-09`
  (health client does not check `content-type`; observation, decide in a later API card),
  `B-01-10` (`apps/web` bundle 263.85 kB → 348.13 kB minified after adding full `zod`;
  observation, later size review), **`B-01-11`** (F04 uncommitted — orchestrator commit then
  QA fresh-clone re-check folded into F05 verification; close before the phase-01 gate).
  Closed: `B-01-02` (real `git clone` at `8fd2dcf`), `B-01-04` (`HEAD /api/health` -> 200
  accepted as-is), **`B-01-06`** (nav active state — fixed by REQ-F04-10, `tests/f03` 75/75,
  the F03 assertion flipped PASS unedited), **`B-01-07`** (`tests/f01` 71/71 with DR-06 as
  amended by DR-09, no assertion lowered), **`B-01-08`** (`D-01-F04-1` — accepted as a
  test-scope scoping adaptation, rule recorded as DR-10).
- Next step: orchestrator commits F04 (`phase-01: web calls /api/health [F04]`, excluding
  gitignored `apps/web/dist`) -> developer builds F05 from `features/F05-web-pwa.md` (PM note:
  DR-10 applies, `apps/web/src/source-scan.test.ts` is not in F05's Allowed Files and no
  exception is expected) -> QA verifies F05, re-runs all four suites from a fresh `git clone`
  at the F04 commit (expect `tests/f01` 71/71, `tests/f02` 38/38, `tests/f03` 75/75,
  `tests/f04` 119/119) -> PM gate.
- Owner actions: none blocking; manual browser checks in `docs/reports/owner-actions.md` are
  due before the Phase 1 owner review — `OA-01` (health visible in the browser) is
  **actionable now** after F04, `OA-02` (375 px usability) still pending, `OA-03` (offline app
  shell) after F05, `OA-04` (hosting target / real D1 id) at the Phase 1 review. Optional:
  `WRANGLER_SEND_METRICS=false` silences the wrangler CLI telemetry notice.
- Phase 1 plan: `docs/reports/phase-01/plan.md`; state: `docs/reports/phase-01/state.md`;
  backlog: `docs/reports/backlog.md`.
- Decisions added: DR-06 (Phase 1 dependency allowlist), DR-07 (Phase 1 defaults),
  DR-08 (`hono` 4.x line, wrangler/workers-types pins, vitest peer warning),
  DR-09 (`apps/web` dev allowlist additions: `@types/react` `^19.3.4`, `@types/react-dom`
  `^19.3.0`, `wrangler` `^4.173.1`; script texts unchanged, deploy still owner-only),
  **DR-10** (colocated web source-scan scoping rule: the card decides the exception, one
  named file + one named pattern, a pinning assertion is mandatory, nothing deleted or
  lowered, QA verifies the diff).
- Build evidence: **gate-accepted at F03, updated at F04** — `pnpm build` runs `apps/web`
  `vite build` and emits `dist/index.html` (0.40 kB) + `dist/assets/index-*.css` (6.91 kB) +
  `dist/assets/index-*.js` (348.13 kB │ gzip 108.18 kB; was 263.85 kB / 83.73 kB before
  `zod`, `B-01-10`); built CSS carries the shell's Tailwind utilities (`.flex`, `.flex-wrap`,
  `.min-h-11`, `.w-full`); built HTML/CSS carry no external origin; `/api/health` appears
  exactly once in the bundle with no sibling endpoint.
- Regression state in the working tree: **`tests/f01` 71/71, `tests/f02` 38/38, `tests/f03`
  75/75, `tests/f04` 119/119 — all four QA suites green for the first time in Phase 1**
  (each ×3 runs); root `pnpm test` 17 files / 156 tests. `B-01-11` remains: F04 is
  uncommitted, so a fresh-clone re-check at the F04 commit is still owed before the Phase 1
  gate.
