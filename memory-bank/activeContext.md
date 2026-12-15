# Active Context

- Stage: Phase 1 (roadmap phase 1 of 23) in implementation.
- Current phase: 01 — scaffold, status `in_progress`, branch `phase-01-scaffold`.
- Current feature: **F06 — dev-only "Load demo profile" stub** (in progress, rework loop 0).
- Accepted: F01 — workspace and root tooling (gate ACCEPT, rework loop 0); F02 — API worker
  health (`apps/api`, Hono + `GET /api/health` + D1 binding config; gate ACCEPT, rework loop
  0); F03 — web app shell (`apps/web`, Vite + React + Tailwind + react-router nav shell; gate
  ACCEPT, rework loop 0); F04 — web calls `/api/health` (zod client in
  `apps/web/src/api/health.ts`, Vite `/api` dev proxy, Home status states, plus the
  `REQ-F04-10` nav active-state fix; gate ACCEPT, rework loop 0; QA PASS WITH NOTES, 0
  blocker, 0 major, 1 minor `D-01-F04-1` accepted as a test-scope scoping adaptation);
  **F05 — PWA: manifest, 192/512 icons, generated service worker, offline app shell
  (`vite-plugin-pwa ^2.0.0` dev-only, `apps/web/src/pwa/pwaConfig.ts`, `/api/` `NetworkOnly`,
  `navigateFallback '/index.html'` + `/^\/api\//` denylist, `devOptions.enabled: false`;
  gate ACCEPT, rework loop 0; QA PASS WITH NOTES, 0 blocker, 0 major, 0 minor, 7 notes
  triaged in the gate report; `OA-03` outstanding as an owner action)**.
- Feature order: F01, F02, F03, F04, F05, F06, F07.
- Next action: orchestrator commits F05 (`phase-01: PWA manifest, icons, service worker,
  offline shell [F05]` — `apps/web/{index.html,package.json,vite.config.ts}`,
  `apps/web/public/icons/**`, `apps/web/src/pwa/**`, `pnpm-lock.yaml`, `tests/f05/**`, the two
  adapted `tests/f03` files, F05 reports + PM doc updates; `apps/web/dist` is gitignored);
  then developer builds F06 from `features/F06-web-demo-profile-stub.md` (card unchanged — the
  DR-10 pre-authorization for `apps/web/src/source-scan.test.ts` is already in it). QA verifies
  F06 and re-runs all five suites from a fresh `git clone` at the F05 commit (expect `tests/f01`
  71/71, `tests/f02` 38/38, `tests/f03` 75/75, `tests/f04` 119/119, `tests/f05` 89/89, root
  `pnpm test` 19 files / 177 tests, `pnpm build` 0 with the PWA artifacts — `B-01-12`).
- Blocker: none.
- Open backlog (minor, non-blocking): `B-01-01` (`pnpm typecheck` silently skips a package
  with no `typecheck` script — later PM script-contract decision), `B-01-03` (pnpm ignored
  build scripts `esbuild`/`workerd`, observation), `B-01-05` (pnpm unmet peer
  `vitest@^4.1.0 || ^5.0.0` from `@cloudflare/workers-utils`, observation — no Phase 1 action
  per DR-08), `B-01-09` (health client does not check `content-type`; later API card),
  `B-01-10` (`apps/web` bundle 348.13 kB minified, now the bulk of the 347.43 KiB PWA
  precache; later size review), `B-01-12` (F05 uncommitted — commit + fresh-clone re-check,
  close before the phase-01 gate), `B-01-13` (F05 icon generator script not committed;
  candidate later card with `apps/web/scripts/**`). Closed: `B-01-02`, `B-01-04`, `B-01-06`
  (nav active state, `tests/f03` 75/75), `B-01-07` (`tests/f01` 71/71), `B-01-08`
  (`D-01-F04-1` accepted as scoping adaptation, DR-10), `B-01-11` (F04 fresh-clone re-check at
  `123b0b4` matched every number), `B-01-14` (F05 nuances accepted as-is).
- Owner action needed: `OA-01` (health visible in the browser) and **`OA-03` (offline app
  shell — `AC-F05-11`, the only F05 criterion not automated) are actionable now**; `OA-02`
  (manual 375 px browser check) still pending; `OA-04` (web hosting target / D1 id) at Phase 1
  review — see `docs/reports/owner-actions.md`. All owner-only and non-blocking; due before the
  Phase 1 owner review.
- Phase 1 files: `docs/reports/phase-01/plan.md`, `state.md`, `features/F01-*.md` …
  `features/F07-*.md`, gates `features/F01-…-gate.md` … **`F05-web-pwa-gate.md`**; backlog
  `docs/reports/backlog.md`.
- Decisions: DR-06 (Phase 1 dependency allowlist), DR-07 (Phase 1 defaults), DR-08 (`hono` 4.x
  line, `wrangler` 4.173.1 / `@cloudflare/workers-types` 5.20261208.1 pins, vitest peer
  warning observation), DR-09 (`apps/web` dev allowlist additions `@types/react ^19.3.4`,
  `@types/react-dom ^19.3.0`, `wrangler ^4.173.1`), DR-10 (colocated web source-scan scoping
  rule, added at the F04 gate), **DR-11 (A: `vite-plugin-pwa ^2.0.0` dependency record —
  already DR-06-allowlisted, dev-only Workbox 7.4.1 tree, no direct `workbox-*` declaration,
  bump/re-verification rule; B: PM written confirmation of the three `tests/f03` DR-10
  adaptations for F05)**. `zod ^4.6.7` needed no new DR — it was already in the DR-06
  allowlist.
- Build evidence now exists and is gate-accepted (F03, updated at F04 and F05): `pnpm build` ->
  `apps/web` `vite build` -> `dist/index.html` 0.40 kB + CSS 6.91 kB + JS 348.13 kB
  (gzip 108.18 kB), plus since F05 `dist/manifest.webmanifest` (0.43 kB), `dist/registerSW.js`
  (0.13 kB), `dist/sw.js` (1312 B), `dist/workbox-*.js` and `dist/icons/icon-{192,512}.png`
  (precache 7 entries / 347.43 KiB, no `/api/` URL). `wrangler deploy --dry-run` remains the
  only wrangler command agents may run; F05 ran no wrangler command.
- Regression: **all five QA suites green** — `tests/f01` 71/71, `tests/f02` 38/38, `tests/f03`
  75/75, `tests/f04` 119/119, `tests/f05` 89/89 (f05 ×3); root `pnpm test` 19 files / 177
  tests; `pnpm lint` / `typecheck` (8 `Done`) / `format:check` / `build` all exit 0.
- Rule reminder: no `OWNER_APPROVED.md` exists for Phase 01; only explicit owner approval at
  the phase gate creates it. Phase 01 stays `in_progress` until then.
