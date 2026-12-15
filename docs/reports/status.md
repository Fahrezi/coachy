# Status

- Workflow setup: complete.
- Current phase: 01 — scaffold (in_progress, branch `phase-01-scaffold`).
- Current feature: F04 — web calls `/api/health` (in progress, rework loop 0; card carries the
  PM addendum for the F03 carry-over `B-01-06` = `REQ-F04-10` / `AC-F04-12`).
- Feature order: F01, F02, F03, F04, F05, F06, F07.
- Features accepted: F01 — workspace and root tooling (gate ACCEPT, rework loop 0;
  QA verdict PASS WITH NOTES, 0 blocker, 0 major, 2 minor);
  F02 — API worker health (`apps/api` Hono + `GET /api/health` + D1 binding config; gate
  ACCEPT, rework loop 0; QA verdict PASS WITH NOTES, 0 blocker, 0 major, 1 minor);
  **F03 — web app shell (`apps/web` Vite + React + Tailwind + router + nav; gate ACCEPT,
  rework loop 0; QA verdict PASS WITH NOTES, 0 blocker, 0 major, 2 minor)**.
- Open backlog: `B-01-01` (`pnpm typecheck` silently skips a package with no `typecheck`
  script; needs a later PM script-contract decision), `B-01-03` (pnpm ignored build script
  `esbuild`/`workerd`; observation), `B-01-05` (pnpm unmet peer `vitest@^4.1.0 || ^5.0.0`
  from `@cloudflare/workers-utils`; observation, no Phase 1 action per DR-08),
  **`B-01-06`** (F03 nav active state on nested paths — fix scheduled in F04, close before the
  phase-01 gate), **`B-01-07`** (`tests/f01` DR-06 allowlist predates DR-09 — QA-only
  adaptation in the next QA pass, close before the phase-01 gate).
  Closed: `B-01-02` (real `git clone` at `8fd2dcf`), `B-01-04` (`HEAD /api/health` -> 200
  accepted as-is).
- Next step: orchestrator commits F03 (`phase-01: web app shell [F03]`) -> developer builds F04
  (`apps/web/src/api/health.ts` zod client + Vite `/api` proxy + Home status states **and** the
  `REQ-F04-10` nav active-state fix) -> QA verifies F04, re-runs `tests/f03` (expect 72/72),
  adapts `tests/f01` to DR-09 (expect 71/71), and re-runs all suites from a fresh clone at the
  F03/F04 commit -> PM gate.
- Owner actions: none blocking; manual browser checks in `docs/reports/owner-actions.md` are
  due before the Phase 1 owner review — `OA-02` (375 px usability) is still pending after F03,
  `OA-01` (health visible in the browser) becomes actionable after F04. Optional:
  `WRANGLER_SEND_METRICS=false` silences the wrangler CLI telemetry notice.
- Phase 1 plan: `docs/reports/phase-01/plan.md`; state: `docs/reports/phase-01/state.md`;
  backlog: `docs/reports/backlog.md`.
- Decisions added: DR-06 (Phase 1 dependency allowlist), DR-07 (Phase 1 defaults),
  DR-08 (`hono` 4.x line, wrangler/workers-types pins, vitest peer warning),
  DR-09 (`apps/web` dev allowlist additions: `@types/react` `^19.3.4`, `@types/react-dom`
  `^19.3.0`, `wrangler` `^4.173.1`; script texts unchanged, deploy still owner-only).
- Build evidence: **gate-accepted at F03** — `pnpm build` runs `apps/web` `vite build` and
  emits `dist/index.html` (0.40 kB) + `dist/assets/index-BRBo_7oC.css` (6.49 kB) +
  `dist/assets/index-597YS5cp.js` (263.85 kB); built CSS carries the shell's Tailwind
  utilities (`.flex`, `.flex-wrap`, `.min-h-11`, `.w-full`) and built HTML/CSS carry no
  external origin.
- Regression state in the working tree: `tests/f02` 38/38 green, `tests/f03` 71/72 (one
  deterministic failure = `B-01-06`, being fixed in F04), `tests/f01` 69/71 (`B-01-07`,
  QA-only allowlist adaptation). Both must be green before the Phase 1 gate.
