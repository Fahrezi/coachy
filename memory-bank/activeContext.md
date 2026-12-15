# Active Context

- Stage: Phase 1 (roadmap phase 1 of 23) in implementation.
- Current phase: 01 — scaffold, status `in_progress`, branch `phase-01-scaffold`.
- Current feature: F04 — web calls `/api/health` (in progress, rework loop 0).
- Accepted: F01 — workspace and root tooling (gate ACCEPT, rework loop 0; QA PASS WITH
  NOTES, 0 blocker, 0 major, 2 minor); F02 — API worker health (`apps/api`, Hono +
  `GET /api/health` + D1 binding config; gate ACCEPT, rework loop 0; QA PASS WITH NOTES,
  0 blocker, 0 major, 1 minor); **F03 — web app shell (`apps/web`, Vite + React + Tailwind +
  react-router nav shell; gate ACCEPT, rework loop 0; QA PASS WITH NOTES, 0 blocker, 0 major,
  2 minor)**.
- Feature order: F01, F02, F03, F04, F05, F06, F07.
- Next action: orchestrator commits F03 (`phase-01: web app shell [F03]` — `apps/web/**`,
  root `vitest.config.ts`, `pnpm-lock.yaml`, `tests/f03/**`, plus the F03 gate and status
  updates); then developer builds F04 from `features/F04-web-health-integration.md`, which now
  carries the PM addendum: `REQ-F04-10` / `AC-F04-12` nav active-state fix (`B-01-06`) with
  `apps/web/src/components/AppShell.tsx` in allowed files. QA verifies F04, re-runs
  `tests/f03` (expect **72/72**, no test edit), adapts `tests/f01` to DR-09 (expect
  **71/71**), and re-runs all suites from a fresh `git clone` at the F03/F04 commit.
- Blocker: none.
- Open backlog (minor, non-blocking): `B-01-01` (`pnpm typecheck` silently skips a package
  with no `typecheck` script — later PM script-contract decision), `B-01-03` (pnpm ignored
  build scripts `esbuild`/`workerd`, observation), `B-01-05` (pnpm unmet peer
  `vitest@^4.1.0 || ^5.0.0` from `@cloudflare/workers-utils`, observation — no Phase 1
  action per DR-08), `B-01-06` (F03 nav marks `Plan` current on `/plan/extra` where
  `Not found` renders — fix folded into F04, `tests/f03` must reach 72/72), `B-01-07`
  (`tests/f01` DR-06 allowlist predates DR-09 — QA-only adaptation, `tests/f01` must reach
  71/71). `B-01-06` and `B-01-07` must be closed before the Phase 1 gate. Closed: `B-01-02`
  (real `git clone` at `8fd2dcf`), `B-01-04` (`HEAD /api/health` -> 200 accepted as-is).
- Owner action needed: `OA-02` (manual 375 px browser check) is still pending after F03;
  `OA-01` (health visible in the browser) becomes actionable after F04; `OA-03` after F05;
  `OA-04` (web hosting target / D1 id) at Phase 1 review — see
  `docs/reports/owner-actions.md`. Owner review happens at phase end.
- Phase 1 files: `docs/reports/phase-01/plan.md`, `state.md`,
  `features/F01-*.md` ... `features/F07-*.md`, gates
  `features/F01-workspace-root-tooling-gate.md`, `features/F02-api-worker-health-gate.md`,
  `features/F03-web-app-shell-gate.md`; backlog `docs/reports/backlog.md`.
- New decisions: DR-06 (Phase 1 dependency allowlist), DR-07 (Phase 1 defaults), DR-08
  (`hono` 4.x line, `wrangler` 4.173.1 / `@cloudflare/workers-types` 5.20261208.1 pins,
  vitest peer warning accepted as observation), DR-09 (`apps/web` dev allowlist additions
  `@types/react ^19.3.4`, `@types/react-dom ^19.3.0`, `wrangler ^4.173.1` — same range as
  `apps/api`; `deploy` scripts unchanged and owner-only; `test.env: { NODE_ENV: 'test' }` in
  the root vitest config and single-quoted `@import 'tailwindcss'` confirmed in scope for
  F03). No new DR at the F03 gate.
- Build evidence now exists and is gate-accepted (F03): `pnpm build` -> `apps/web` `vite
  build` -> `dist/index.html` + JS + CSS. `wrangler deploy --dry-run` remains the only
  wrangler command agents may run.
- Rule reminder: no `OWNER_APPROVED.md` exists for Phase 01; only explicit owner approval at
  the phase gate creates it. Phase 01 stays `in_progress` until then.
