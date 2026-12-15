# Status

- Workflow setup: complete.
- Current phase: 01 — scaffold (in_progress, branch `phase-01-scaffold`).
- Current feature: F06 — dev-only "Load demo profile" stub (in progress, rework loop 0).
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
  **F05 — PWA: manifest, 192/512 icons, generated service worker, offline app shell
  (`vite-plugin-pwa ^2.0.0` dev-only, `src/pwa/pwaConfig.ts`, `/api/` `NetworkOnly`,
  `navigateFallback '/index.html'` + `/^\/api\//` denylist, `devOptions.enabled: false`;
  gate ACCEPT, rework loop 0; QA verdict PASS WITH NOTES, 0 blocker, 0 major, **0 minor**,
  7 notes triaged in the gate report)**.
- Open backlog: `B-01-01` (`pnpm typecheck` silently skips a package with no `typecheck`
  script; needs a later PM script-contract decision), `B-01-03` (pnpm ignored build script
  `esbuild`/`workerd`; observation), `B-01-05` (pnpm unmet peer `vitest@^4.1.0 || ^5.0.0`
  from `@cloudflare/workers-utils`; observation, no Phase 1 action per DR-08), `B-01-09`
  (health client does not check `content-type`; observation, later API card), `B-01-10`
  (`apps/web` bundle 348.13 kB minified and now the bulk of the 347.43 KiB PWA precache;
  observation, later size review), **`B-01-12`** (F05 uncommitted — orchestrator commit, then
  QA fresh-clone re-check folded into F06 verification; close before the phase-01 gate),
  **`B-01-13`** (F05 icon generator script not committed; candidate later card with
  `apps/web/scripts/**`), **`B-01-14`** (F05 nuances accepted as-is: unanchored runtime
  `urlPattern` vs anchored navigation denylist, additive manifest `lang: 'en'`, separate
  same-origin Workbox chunk — closed, no action). Closed: `B-01-02`, `B-01-04`, `B-01-06`
  (nav active state — fixed by REQ-F04-10, `tests/f03` 75/75), `B-01-07` (`tests/f01` 71/71
  with DR-06 as amended by DR-09), `B-01-08` (`D-01-F04-1` accepted as a test-scope scoping
  adaptation, rule recorded as DR-10), **`B-01-11`** (fresh `git clone` at the F04 commit
  `123b0b4` matched every expected number — F04 does not reopen).
- Next step: orchestrator commits F05 (`phase-01: PWA manifest, icons, service worker,
  offline shell [F05]`, excluding gitignored `apps/web/dist`) -> developer builds F06 from
  `features/F06-web-demo-profile-stub.md` (card unchanged; the DR-10 pre-authorization for
  `apps/web/src/source-scan.test.ts` is already in the card) -> QA verifies F06 and re-runs
  all five suites from a fresh `git clone` at the F05 commit (expect `tests/f01` 71/71,
  `tests/f02` 38/38, `tests/f03` 75/75, `tests/f04` 119/119, `tests/f05` 89/89, `pnpm test`
  19 files / 177 tests, `pnpm build` emitting the PWA artifacts — `B-01-12`) -> PM gate.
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
  adaptations for F05).
- Build evidence: **gate-accepted at F03, updated at F04 and F05** — `pnpm build` runs
  `apps/web` `vite build` and emits `dist/index.html` (0.40 kB) +
  `dist/assets/index-*.css` (6.91 kB) + `dist/assets/index-*.js` (348.13 kB │ gzip 108.18 kB;
  was 263.85 kB / 83.73 kB before `zod`, `B-01-10`); since F05 it also emits
  `dist/manifest.webmanifest` (0.43 kB, contract fields + valid hex colors),
  `dist/registerSW.js` (0.13 kB), `dist/sw.js` (1312 B), `dist/workbox-*.js` and
  `dist/icons/icon-{192,512}.png` (byte-identical to `public/icons`); precache 7 entries /
  347.43 KiB with **no `/api/` URL**; built HTML/CSS/manifest carry no external origin.
- Regression state in the working tree: **`tests/f01` 71/71, `tests/f02` 38/38, `tests/f03`
  75/75, `tests/f04` 119/119, `tests/f05` 89/89 — all five QA suites green** (f05 ×3 runs);
  root `pnpm test` 19 files / 177 tests. `B-01-12` remains: F05 is uncommitted, so a
  fresh-clone re-check at the F05 commit is still owed before the Phase 1 gate.
