# Phase 01 State

- Phase: 01
- Title: scaffold
- Status: in_progress
- Current feature: F06
- Feature order: F01, F02, F03, F04, F05, F06, F07
- Rework loop: 0
- Blocked: no
- Next: F06 — dev-only "Load demo profile" stub. Orchestrator commits F05
  (`phase-01: PWA manifest, icons, service worker, offline shell [F05]`) and delegates F06 to
  the developer from `features/F06-web-demo-profile-stub.md` (no card change needed: the card
  already carries the DR-10 pre-authorization for `apps/web/src/source-scan.test.ts` —
  `localStorage` scoping, `setItem` only, single key `coach.dev.demoProfileStub`, pinning
  assertion, nothing deleted or lowered). QA verifies F06 AND re-runs all five QA suites from
  a fresh `git clone` at the F05 commit (expected: `pnpm install --frozen-lockfile` 0, `lint`
  0, `typecheck` 8 `Done`, `test` 19 files / 177 tests, `format:check` 0, `build` 0 with
  `dist/manifest.webmanifest` + `dist/sw.js` + `dist/registerSW.js` + `dist/icons/icon-{192,512}.png`,
  `tests/f01` 71/71, `tests/f02` 38/38, `tests/f03` 75/75, `tests/f04` 119/119, `tests/f05`
  89/89 — `B-01-12`).

## Feature Tracking
| Feature | Slug | Card | Dev report | Test report | Gate | Status |
|---|---|---|---|---|---|---|
| F01 | workspace-root-tooling | `features/F01-workspace-root-tooling.md` | `features/F01-workspace-root-tooling-dev-report.md` | `features/F01-workspace-root-tooling-test-report.md` | `features/F01-workspace-root-tooling-gate.md` | accepted (ACCEPT, rework loop 0) |
| F02 | api-worker-health | `features/F02-api-worker-health.md` | `features/F02-api-worker-health-dev-report.md` | `features/F02-api-worker-health-test-report.md` | `features/F02-api-worker-health-gate.md` | accepted (ACCEPT, rework loop 0) |
| F03 | web-app-shell | `features/F03-web-app-shell.md` | `features/F03-web-app-shell-dev-report.md` (round 1 BLOCKED on AC-F03-9 -> DR-09; round 2 READY) | `features/F03-web-app-shell-test-report.md` (PASS WITH NOTES) | `features/F03-web-app-shell-gate.md` | **accepted (ACCEPT, rework loop 0)** |
| F04 | web-health-integration | `features/F04-web-health-integration.md` (PM addendum: `B-01-06` nav active-state fix = `REQ-F04-10` / `AC-F04-12`; post-gate: `apps/web/src/source-scan.test.ts` added to Allowed Files, `D-01-F04-1` accepted) | `features/F04-web-health-integration-dev-report.md` | `features/F04-web-health-integration-test-report.md` (PASS WITH NOTES, 0 blocker, 0 major, 1 minor) | `features/F04-web-health-integration-gate.md` | **accepted (ACCEPT, rework loop 0)** |
| F05 | web-pwa | `features/F05-web-pwa.md` (PM note at F04 gate: DR-10 scan rule, no source-scan exception expected — none was needed; post-gate note: DR-11 B confirms the 3 QA `tests/f03` adaptations) | `features/F05-web-pwa-dev-report.md` | `features/F05-web-pwa-test-report.md` (PASS WITH NOTES, 0 blocker, 0 major, 0 minor, 7 notes) | `features/F05-web-pwa-gate.md` | **accepted (ACCEPT, rework loop 0)** |
| F06 | web-demo-profile-stub | `features/F06-web-demo-profile-stub.md` (`apps/web/src/source-scan.test.ts` pre-authorized for the `localStorage` marker scoping, DR-10) | pending | pending | pending | **in progress (current; rework loop 0)** |
| F07 | readme-e2e-placeholder | `features/F07-readme-e2e-placeholder.md` | pending | pending | pending | planned |

## Gate Outcomes
- **F01** — ACCEPT (QA: PASS WITH NOTES, 0 blocker, 0 major, 2 minor). Evidence: 9/9 AC pass;
  `pnpm lint` / `pnpm typecheck` / `pnpm test` (6 files, 6 tests) / `pnpm format:check` exit 0
  at repo root and in a clean copy; QA suite 71/71 pass. `pnpm build` exit 0 is NOT build
  evidence (no `build` script exists yet).
  - D-01-F01-1 (minor) -> `B-01-01`: `pnpm typecheck` silently skips a package without a
    `typecheck` script; needs a PM script-contract change in a later card. Not waived.
  - D-01-F01-2 (minor) -> `B-01-02`: F01 uncommitted, clean-copy check not a real `git clone`.
    Now CLOSED at the F02 gate (real `git clone` at `8fd2dcf`, install and checks pass).
  - D-01-F01-3-class observation -> `B-01-03`: pnpm "Ignored build scripts: esbuild"
    (repeats as `workerd`; observation only).
- **F02** — ACCEPT (QA: PASS WITH NOTES, 0 blocker, 0 major, 1 minor; rework loop 0).
  Evidence: 9/9 AC pass; `pnpm lint` 0, `pnpm typecheck` 0 (7 `Done` lines = 6 `packages/*` +
  `apps/api`, satisfying the `B-01-01` standing check), `pnpm test` 0 (10 files / 29 tests,
  `|apps/api|` 4 files / 23 tests), `pnpm format:check` 0,
  `wrangler deploy --dry-run` exit 0 listing `env.DB (coach-app-db) D1 Database`;
  QA suite `tests/f02` 38/38 three times; `tests/f01` 71/71; live local `wrangler dev` probe
  matches the contract and was cleaned up. `pnpm build` still not build evidence (F03 adds
  `vite build`).
  - D-01-F02-1 (minor) -> `B-01-04`: `HEAD /api/health` returns 200 via Hono's default HEAD
    mapping. Decision: ACCEPT AS-IS (RFC 9110 GET=>HEAD, no extra route, empty body, no data
    leak); card clarified post-gate; no code change, not waived against the AC (the tested
    method set `POST/PUT/DELETE/PATCH/OPTIONS` is unchanged).
  - F01 test adaptations (`tests/f01/**`): PM confirmed scoping-only for approved Phase 1
    workspace growth, lockfile DR-06 guard is per-importer and stricter; no weakening.
  - New observation `B-01-05`: pnpm unmet peer `vitest@^4.1.0 || ^5.0.0` from
    `@cloudflare/workers-utils`; disposition recorded in DR-08 (no Phase 1 bump).
  - Decision record added: DR-08 (`hono` 4.x line, `wrangler`/`@cloudflare/workers-types`
    pins, vitest peer warning).
- **F03** — **ACCEPT** (QA: PASS WITH NOTES, 0 blocker, 0 major, 2 minor; rework loop 0).
  Evidence: 10/10 AC evidenced (AC-F03-7 structural PASS; manual 375 px check stays owner
  action `OA-02`); `pnpm lint` 0, `pnpm typecheck` 0 with **8** `Done` lines (6 `packages/*` +
  `apps/api` + `apps/web`, `B-01-01` standing check satisfied), `pnpm test` 0 (14 files / 64
  tests, `|apps/web|` 4 files / 35 tests), `pnpm format:check` 0, `NODE_ENV=production pnpm
  test` 0, `pnpm build` 0 (**first real build evidence in Phase 1**: `dist/index.html` 0.40 kB
  + `index-BRBo_7oC.css` 6.49 kB + `index-597YS5cp.js` 263.85 kB), `pnpm install
  --frozen-lockfile` 0; QA suite `tests/f03` 72 tests / 71 pass / 1 deterministic fail;
  `tests/f02` 38/38; `tests/f01` 69/71 in the working tree and 71/71 from a fresh clone at
  `ae02775`; DR-09 dependency contract verified (3 `apps/web` dev additions, single resolved
  `wrangler@4.173.1`, bundle byte-identical to round 1, no wrangler command run).
  - D-01-F03-1 (minor) -> `B-01-06`: nested path `/plan/extra` renders `Not found` while the
    `Plan` nav link carries `aria-current="page"` (`end` only on `/`). **Fixed now**: folded
    into the F04 card as `REQ-F04-10` / `AC-F04-12` with `AppShell.tsx` in allowed files.
    Closure condition: `tests/f03` 72/72 with no test edit, F03 nav contract unchanged.
  - D-01-F03-2 (minor, test-scope) -> `B-01-07`: `tests/f01` DR-06 allowlist predates DR-09.
    QA-only scoping adaptation confirmed by PM (same class as the F02 adaptation; no
    assertion lowered). Closure condition: `tests/f01` 71/71 in the working tree and from a
    fresh clone.
  - Both `B-01-06` and `B-01-07` **must be closed before the Phase 1 gate**: the phase gate
    cannot claim regression PASS while a QA suite is red.
  - Decision record: none new at this gate (DR-09 was recorded before QA ran and is now
    evidenced).
- **F04** — **ACCEPT** (QA: PASS WITH NOTES, 0 blocker, 0 major, 1 minor; rework loop 0).
  Evidence: 12/12 AC pass (`AC-F04-1..12`), `REQ-F04-1..10` evidenced; `pnpm install
  --frozen-lockfile` 0, `pnpm lint` 0, `pnpm typecheck` 0 with **8** `Done` lines (`B-01-01`
  standing check satisfied), `pnpm test` 0 (**17 files / 156 tests**, was 14/64), `NODE_ENV=
  production pnpm test` 17/156, `pnpm format:check` 0, `pnpm build` 0 (`dist/index.html`
  0.40 kB + `index-*.css` 6.91 kB + `index-*.js` 348.13 kB │ gzip 108.18 kB); QA suites
  `tests/f04` **119/119** (×3), `tests/f03` **75/75** (×3), `tests/f01` **71/71** (×3),
  `tests/f02` **38/38** — **all four QA suites green for the first time in Phase 1**. QA also
  ran a negative mutation set (M1-M8: schema strictness, timeout reason mapping, missing
  `clearTimeout`, nav matching, missing unmount abort, `dangerouslySetInnerHTML`, proxy
  target, deleted client) and every mutation failed the new tests, so the suite is proven to
  fail on broken behaviour. Fresh `git clone` at HEAD `3d9e26a` confirms the F03 baseline
  (F02 38/38 green; `tests/f01` 69/71 = `B-01-07`; `tests/f03` 71/72 = `B-01-06`).
  - **Carryovers closed:** `B-01-06` (REQ-F04-10 nav active state: 16-path matrix green, the
    F03 assertion flipped to PASS **unedited**, `tests/f03` 75/75, F03 nav contract
    unchanged, `App.tsx`/page files untouched) and `B-01-07` (`tests/f01` 71/71 with DR-06 as
    amended by DR-09, membership guard intact). No QA suite is red.
  - `D-01-F04-1` (minor, test-scope) -> `B-01-08` (**closed**): developer edited
    `apps/web/src/source-scan.test.ts` (not in Allowed Files) to re-scope the tree-wide
    `fetch(` scan for the sanctioned `apps/web/src/api/health.ts` and add a pinning assertion
    — nothing deleted, no assertion lowered, disclosed in the dev report. **PM decision:
    accepted as a scoping adaptation, no rework loop**; the card omission was a PM defect.
    Card updated post-gate (file added to F04 Allowed Files), standing rule **DR-10**
    recorded, **F06 pre-authorized** (its `localStorage` marker collides with the scan's
    storage rule), F05 card noted (no exception expected).
  - Observations -> backlog, accepted as-is: `B-01-09` (`content-type` not checked by the
    health client), `B-01-10` (`apps/web` bundle 263.85 kB → 348.13 kB minified after adding
    full `zod`).
  - `OA-01` (health visible in the browser) is now **actionable** — owner-only, non-blocking;
    `OA-02` still pending. Both due before the Phase 1 owner review.
  - Decision record added: **DR-10** (colocated web source-scan scoping rule).
- **F05** — **ACCEPT** (QA: PASS WITH NOTES, 0 blocker, 0 major, 0 minor; 7 notes; rework
  loop 0). Evidence: 11/11 AC evidenced (10 automated + `AC-F05-11` structural PASS with the
  manual half tracked as owner action `OA-03`, same class as `AC-F03-7` / `OA-02` per DR-07),
  `REQ-F05-1..11` evidenced; `pnpm install --frozen-lockfile` 0, `pnpm lint` 0, `pnpm
  typecheck` 0 with **8** `Done` lines (`B-01-01` standing check satisfied), `pnpm test` 0
  (**19 files / 177 tests**, was 17/156), `NODE_ENV=production pnpm test` 19/177,
  `pnpm format:check` 0, `pnpm build` 0 (`dist/manifest.webmanifest` 0.43 kB,
  `dist/registerSW.js` 0.13 kB, `dist/sw.js` 1312 B, `dist/workbox-*.js`, both icons, plus
  the F04 assets; precache 7 entries / 347.43 KiB, no `/api/` URL); QA suites `tests/f05`
  **89/89** (×3), `tests/f03` **75/75**, `tests/f01` **71/71**, `tests/f02` **38/38**,
  `tests/f04` **119/119** — **all five suites green**. QA also ran a fail-first pass against
  the F04 state (34 pass / 29 fail / 26 cancelled) and 6 negative mutations (M1-M6:
  `devOptions.enabled: true`, `NetworkFirst`, wrong denylist, wrong icon `sizes`, wrong
  `navigateFallback`, 1×1 icon) — every mutation failed a named test.
  - **`B-01-11` CLOSED**: fresh `git clone` at the F04 commit `123b0b4` matched every expected
    number (install/lint/typecheck 8/test 17-156/format/build 0, `tests/f01` 71/71,
    `tests/f02` 38/38, `tests/f03` 75/75, `tests/f04` 119/119) — F04 does not reopen.
  - **PM written confirmation per DR-10 (QA note N-07-F05):** the three `tests/f03` carryover
    adaptations (built-HTML script split-out, "F05 artifacts present / F06 stub absent" build
    guard, "`public/icons` + `src/pwa` present, `src/dev` absent" package guard) are accepted
    as **scoping-only, no weakening** — each replaces a point-in-time scope guard with a
    stricter positive assertion plus a pin; no assertion deleted, skipped or lowered;
    `tests/f03` 72/75 → **75/75**; `tests/f03/source-guards.test.mjs` needed no edit (the new
    `apps/web/src/pwa/pwaConfig.ts` imports nothing). Confirmed in **DR-11 B** and in the gate
    report. The developer did **not** edit `apps/web/src/source-scan.test.ts` — DR-10 rule 1
    followed (the card predicted no exception and none was needed).
  - Notes -> backlog, accepted as-is: `B-01-12` (F05 uncommitted → commit + fresh-clone
    re-check folded into F06 QA), `B-01-13` (icon generator not committed; candidate later
    card with `apps/web/scripts/**`), `B-01-14` (unanchored runtime `urlPattern` vs anchored
    navigation denylist; additive manifest `lang: 'en'`; Workbox runtime as a separate
    same-origin chunk — all accepted as-is), `B-01-10` updated (precache now carries the
    348.13 kB JS bundle — later size review). `B-01-01`, `B-01-03`, `B-01-05`, `B-01-09`
    unchanged.
  - `OA-03` (offline app shell) is now **actionable** — owner-only, non-blocking for F05;
    `OA-01` also actionable, `OA-02` pending. All due before the Phase 1 owner review.
  - Decision record added: **DR-11** — (A) `vite-plugin-pwa ^2.0.0` dependency record
    (already DR-06-allowlisted; version pin, dev-only Workbox 7.4.1 tree, no direct
    `workbox-*` declaration, bump/re-verification rule); (B) written confirmation of the
    three `tests/f03` DR-10 adaptations. DR-06 gained a pointer to DR-11 A.

## Orchestrator Actions Outstanding
- Commit F05: `phase-01: PWA manifest, icons, service worker, offline shell [F05]` —
  `apps/web/index.html`, `apps/web/package.json`, `apps/web/vite.config.ts`,
  `apps/web/public/icons/{icon-192.png,icon-512.png}`, `apps/web/src/pwa/**`, `pnpm-lock.yaml`,
  `tests/f05/**`, the two adapted `tests/f03` files (`build.test.mjs`,
  `package-contract.test.mjs`), the F05 dev/test/gate reports and the PM doc updates (F05 card
  post-gate note, backlog, decisions DR-11, state, status, memory-bank). `apps/web/dist` is
  gitignored — do not add it. F05 is uncommitted, so all F05 evidence is working-tree evidence
  (`B-01-12`).
- Post-commit (folded into F06 QA, `B-01-12`): from a fresh `git clone` at the F05 commit
  expect `pnpm install --frozen-lockfile` 0, `pnpm lint` 0, `pnpm typecheck` **8** `Done`,
  `pnpm test` **19 files / 177 tests**, `pnpm format:check` 0, `pnpm build` 0 with
  `dist/manifest.webmanifest`, `dist/sw.js`, `dist/registerSW.js`,
  `dist/icons/icon-{192,512}.png`, and `tests/f01` 71/71, `tests/f02` 38/38, `tests/f03`
  75/75, `tests/f04` 119/119, `tests/f05` 89/89. If any number differs, F05 reopens.
- F04 is committed at `123b0b4` (`phase-01: web calls /api/health [F04]`); the F04
  post-commit fresh-clone re-check was done inside F05 QA and matched every expected number
  (`B-01-11` closed). No F04 action remains.
- Delegate F06 to developer from `features/F06-web-demo-profile-stub.md` (card unchanged; the
  DR-10 pre-authorization for `apps/web/src/source-scan.test.ts` is already in the card).
  QA verifies F06 and folds in the F05 fresh-clone re-check (`B-01-12`); `OA-03` remains an
  owner action to execute before the Phase 1 review.

## Escalations
- none (no behavior-changing spec contradiction found; see plan.md "Owner Decisions Needed"
  for non-blocking defaults)

## Notes
- Branch: `phase-01-scaffold` (created from `integration` by the orchestrator).
- F01 accepted: root workspace (`package.json`, `pnpm-workspace.yaml`, `tsconfig.base.json`,
  `eslint.config.js`, prettier configs, `vitest.config.ts`, `.gitignore`, `pnpm-lock.yaml`),
  six placeholder packages (`packages/{shared,fitness,planner,coach-engine,agent,storage}`),
  and `db/migrations/README.md`.
- F02 accepted: `apps/api` (`@coach/api`) with `src/{app,env,index,vite-raw-d}.ts`,
  `src/routes/health.ts`, `wrangler.toml` (placeholder `database_id`, no account_id/routes/
  vars/secrets/assets/observability), `package.json`, `tsconfig.json`, four colocated test
  files. Root `vitest.config.ts` unchanged — its dynamic `apps/*` collection already registers
  `apps/api` with `environment: 'node'`. Root `package.json` unchanged.
- F03 accepted: `apps/web` (`@coach/web`) — `index.html`, `vite.config.ts` (react +
  `@tailwindcss/vite` only; F04 adds the proxy, F05 the PWA), `tsconfig.json`,
  `src/{main.tsx,index.css,App.tsx}`, `src/components/AppShell.tsx` (header + 4-item
  `<nav aria-label="Primary">` + `<main>`), five route pages
  (`HomePage/PlanPage/ReviewsPage/SettingsPage/NotFoundPage`), four colocated test files
  (35 tests), and a source-scan guard test. Root `vitest.config.ts` gained
  `apps/web` -> `environment: 'jsdom'` plus `test.env: { NODE_ENV: 'test' }`. Root
  `package.json` unchanged. `apps/web` devDependencies: DR-06 names plus DR-09's
  `@types/react ^19.3.4`, `@types/react-dom ^19.3.0`, `wrangler ^4.173.1`.
- F04 accepted: `apps/web/src/api/health.ts` (zod strict client: `HEALTH_ENDPOINT`,
  `HEALTH_TIMEOUT_MS = 5000`, `healthResponseSchema`, `HealthResult`, `fetchHealth` —
  never throws, never logs, `AbortController` + cleared timer) + colocated
  `health.test.ts`/`devProxy.test.ts`; `routes/HomePage.tsx` renders `Checking API…` /
  `API: ok` + `service` as untrusted text / `API: unreachable (<reason>)`, aborts on unmount;
  `components/AppShell.tsx` nav active state via `Link` + react-router `matchPath`
  (REQ-F04-10, closes `B-01-06`); `vite.config.ts` dev proxy `/api` →
  `http://127.0.0.1:8787` (`changeOrigin: false`); `apps/web/package.json` adds `zod ^4.6.7`
  (DR-06 allowlist; lockfile delta confined to the `apps/web` importer + `zod@4.6.7`).
  `apps/web` colocated tests 7 files / 127 tests; root `pnpm test` 17 files / 156 tests. No
  new dependency outside DR-06, no server change, no root config change.
- F05 accepted: PWA on `apps/web` — `src/pwa/pwaConfig.ts` (`pwaManifest` with
  `name 'Running Coach'`/`short_name 'Coach'`/`start_url '/'`/`scope '/'`/
  `display 'standalone'`/`theme_color '#0f172a'`/`background_color '#f8fafc'`/two icon
  entries, `runtimeCaching` = one `{ urlPattern: /\/api\//, handler: 'NetworkOnly' }`,
  `pwaWorkboxOptions` = `globPatterns ['**/*.{js,css,html}']` + `navigateFallback
  '/index.html'` + `navigateFallbackDenylist [/^\/api\//]` + `runtimeCaching`; module imports
  nothing) + 2 colocated test files (21 tests); `vite.config.ts` registers
  `VitePWA({ registerType: 'autoUpdate', injectRegister: 'auto', devOptions: { enabled:
  false }, manifest, workbox })` after `react()`/`tailwindcss()` with the F04 proxy
  byte-identical; `index.html` gains `<meta name="theme-color" content="#0f172a" />`;
  `public/icons/icon-{192,512}.png` (synthetic 8-bit RGBA PNGs, 2014 B / 5619 B);
  `apps/web/package.json` adds devDependency `vite-plugin-pwa ^2.0.0` (resolved 2.0.0,
  DR-06 allowlist, record in DR-11 A; no direct `workbox-*` declaration anywhere).
  Build now emits `dist/manifest.webmanifest` (0.43 kB), `dist/registerSW.js` (0.13 kB),
  `dist/sw.js` (1312 B), `dist/workbox-*.js`, `dist/icons/*`; precache 7 entries /
  347.43 KiB with no `/api/` URL. Root `pnpm test` 19 files / 177 tests. No API route, no
  storage, no new runtime dependency, no root config change.
- Approved dependencies and Phase 1 defaults are recorded in `docs/reports/decisions.md`
  as DR-06, DR-07, DR-08, DR-09, DR-10, **DR-11**. Any dependency outside that allowlist needs
  a PM record first. DR-10 is the colocated web source-scan
  (`apps/web/src/source-scan.test.ts`) scoping rule added at the F04 gate: the card decides
  the exception, the exemption is one named file + one named pattern, a new pinning assertion
  is mandatory, no assertion may be deleted or lowered, and QA verifies the diff. DR-11 A
  records the `vite-plugin-pwa ^2.0.0` pin + the dev-only Workbox 7.4.1 tree + the bump rule;
  DR-11 B confirms the three `tests/f03` DR-10 adaptations in writing.
- `wrangler deploy --dry-run` is the only wrangler subcommand agents may run; the guard hook
  denies a real deploy, `wrangler secret`, and remote D1 commands. F03 and F05 ran **no**
  wrangler command; F04 ran only `pnpm --filter @coach/api dev` (`wrangler dev --port 8787`)
  for a local proxy probe and stopped it — no deploy command, no `deploy:web`/`deploy:api`.
- Standing check from F01 (`B-01-01`): at each feature gate QA confirms `pnpm typecheck`
  prints one `Done` line per workspace package that defines `typecheck` (7 after F02,
  **8 after F03, 8 after F04, 8 after F05**, 8 expected for F06).
- Build evidence now exists: `pnpm build` runs `vite build` for `apps/web` and emits
  `dist/index.html` + JS + CSS; after F04 the bundle is `dist/index.html` 0.40 kB +
  `index-*.css` 6.91 kB + `index-*.js` 348.13 kB (gzip 108.18 kB) — the JS/CSS growth from
  `zod` is tracked as `B-01-10`. After F05 the build additionally emits the PWA artifacts
  (`manifest.webmanifest`, `registerSW.js`, `sw.js`, `workbox-*.js`, both icons) and the
  precache carries the whole shell (347.43 KiB), so `B-01-10` is the natural trigger for a
  later size review. `pnpm test:e2e` is still the F01 placeholder until F07.
- Open owner actions before the Phase 1 owner review (`docs/reports/owner-actions.md`):
  `OA-01` (health result visible in the browser — **actionable now**), `OA-02` (manual 375 px
  check) still pending, `OA-03` (offline app shell — **actionable now**, after F05; it is the
  only F05 acceptance criterion not evidenced by automation), `OA-04` (web hosting target /
  real D1 id) at the Phase 1 review. All owner-only and non-blocking.
