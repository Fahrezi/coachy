# Progress

## Milestones

- [ ] M1 Monitor MVP (phases 1-11) — owner gate each phase
- [ ] M2 Accounts and cloud (phases 12-17) — owner gate each phase
- [ ] M3 AI coach (phases 18-23) — owner gate each phase

## Phase Checklist

### M1
- [ ] 1 Scaffold + app shell — in progress: F01 accepted, F02 accepted, F03 accepted, F04
  accepted, F05 accepted (all five gate ACCEPT, rework loop 0); **F06 accepted (gate ACCEPT,
  rework loop 1 — `D-01-F06-1` closed)**; F07 next
- [ ] 2 Shared schemas + review schemas
- [ ] 3 Fitness model
- [ ] 4 Planner
- [ ] 5 Local DB + review tables
- [ ] 6 Activity import + backfill
- [ ] 7 Run review UI + strength UI
- [ ] 8 Rule engine + pipeline + 7D rules
- [ ] 9 Onboarding + dashboard + 7E
- [ ] 10 Calendar .ics
- [ ] 11 Demo data + hardening

### M2
- [ ] 12 Google login/accounts
- [ ] 13 Drive sync
- [ ] 14 Calendar sync
- [ ] 15 Strava optional
- [ ] 16 Security/privacy hardening
- [ ] 17 Deployment docs/CI

### M3
- [ ] 18 Context builder
- [ ] 19 Model serving + benchmark
- [ ] 20 Gateway + token route
- [ ] 21 AI validation + client + Coach tab
- [ ] 22 Eval harness + CI gate
- [ ] 23 Consent/privacy/CSP/release

## Phase 01 Features

- [x] F01 workspace + root tooling + placeholder packages — gate ACCEPT (QA PASS WITH
  NOTES; 0 blocker, 0 major, 2 minor -> backlog B-01-01, B-01-02; B-01-02 closed at F02 gate)
- [x] F02 API worker: Hono + `GET /api/health` + D1 binding config — gate ACCEPT (QA PASS
  WITH NOTES; 0 blocker, 0 major, 1 minor D-01-F02-1 accepted as-is -> B-01-04 closed;
  observation B-01-05; DR-08 recorded)
- [x] F03 web app shell (Vite + React + Tailwind + router + nav) — gate ACCEPT (QA PASS WITH
  NOTES; 0 blocker, 0 major, 2 minor -> backlog B-01-06, B-01-07); rework loop 0.
  Delivered: `apps/web` (`@coach/web`) Vite + React 19 + Tailwind v4 (`@tailwindcss/vite`)
  + react-router 7 route tree (`/`, `/plan`, `/reviews`, `/settings`, `*`) inside a shared
  `AppShell` (header, 4-item `<nav aria-label="Primary">`, `<main>`), 5 placeholder pages,
  4 colocated test files (35 tests) + a source-scan guard test; root `vitest.config.ts`
  gained `apps/web` -> jsdom + `test.env: { NODE_ENV: 'test' }`. `pnpm lint` / `typecheck`
  (8 `Done` lines) / `test` (14 files, 64 tests) / `format:check` / `build` all exit 0;
  first real build evidence (`dist/index.html` + JS + CSS). DR-09 dependency contract
  verified (3 `apps/web` dev additions, single `wrangler@4.173.1`, bundle byte-identical).
- [x] F04 web calls `/api/health` (zod client, dev proxy, Home status) — gate ACCEPT (QA PASS
  WITH NOTES; 0 blocker, 0 major, 1 minor `D-01-F04-1` accepted as a test-scope scoping
  adaptation -> backlog `B-01-08` closed, DR-10 recorded); rework loop 0. Delivered:
  `apps/web/src/api/health.ts` (zod strict `healthResponseSchema`, `HEALTH_ENDPOINT =
  '/api/health'`, `HEALTH_TIMEOUT_MS = 5000`, `HealthResult`, `fetchHealth` — never throws,
  never logs, `AbortController` + cleared timer, 4 reason codes only), `routes/HomePage.tsx`
  (`Checking API…` / `API: ok` + `service` as untrusted text / `API: unreachable (<reason>)`,
  abort on unmount), `components/AppShell.tsx` nav active state via `Link` +
  react-router `matchPath` (`REQ-F04-10`), `vite.config.ts` dev proxy `/api` →
  `http://127.0.0.1:8787`, `apps/web/package.json` + `zod ^4.6.7` (DR-06 allowlist);
  `apps/web` colocated tests 7 files / 127 tests, root 17 files / 156 tests. `pnpm lint` /
  `typecheck` (8 `Done`) / `test` / `format:check` / `build` all exit 0. **Carryovers closed:**
  `B-01-06` (nav active state; F03 assertion flipped PASS unedited, `tests/f03` 75/75) and
  `B-01-07` (`tests/f01` 71/71 with DR-06 as amended by DR-09). QA ran a negative mutation set
  (M1-M8) and every mutation failed the new tests.
- [x] F05 PWA: manifest, icons, service worker, offline shell — gate ACCEPT (QA PASS WITH
  NOTES; 0 blocker, 0 major, 0 minor, 7 notes triaged in the gate report); rework loop 0.
  Delivered: `apps/web/src/pwa/pwaConfig.ts` (`pwaManifest` — `name 'Running Coach'`,
  `short_name 'Coach'`, `start_url '/'`, `scope '/'`, `display 'standalone'`,
  `theme_color '#0f172a'`, `background_color '#f8fafc'`, two icon entries with
  `sizes`/`type`/`purpose: 'any'`; `runtimeCaching` = one `{ urlPattern: /\/api\//, handler:
  'NetworkOnly' }`; `pwaWorkboxOptions` = `globPatterns ['**/*.{js,css,html}']` +
  `navigateFallback '/index.html'` + `navigateFallbackDenylist [/^\/api\//]` + `runtimeCaching`;
  module imports nothing) + 2 colocated test files (21 tests); `vite.config.ts` registers
  `VitePWA({ registerType: 'autoUpdate', injectRegister: 'auto', devOptions: { enabled: false },
  manifest, workbox })` after `react()`/`tailwindcss()` with the F04 proxy byte-identical;
  `index.html` gains `<meta name="theme-color" content="#0f172a" />`;
  `public/icons/icon-{192,512}.png` (synthetic 8-bit RGBA PNGs); `apps/web` adds devDependency
  `vite-plugin-pwa ^2.0.0` (resolved 2.0.0, DR-06 allowlist, DR-11 A; no direct `workbox-*`
  declaration). Build emits `dist/manifest.webmanifest` (0.43 kB), `dist/registerSW.js`
  (0.13 kB), `dist/sw.js` (1312 B), `dist/workbox-*.js`, `dist/icons/*` — precache 7 entries /
  347.43 KiB, **no `/api/` URL**; `/api/` is `NetworkOnly` (no cache read/write) and denied the
  SPA fallback; no SW in dev. Root `pnpm test` 19 files / 177 tests (was 17/156); `pnpm lint` /
  `typecheck` (8 `Done`) / `format:check` / `build` all exit 0. **`B-01-11` closed** (fresh
  clone at the F04 commit `123b0b4` matched every number). Three QA `tests/f03` adaptations
  confirmed in writing per DR-10 (`tests/f03` 72/75 → 75/75) — **DR-11 B**; dependency and bump
  rules — **DR-11 A**. `apps/web/src/source-scan.test.ts` untouched (DR-10 rule 1 followed).
  `AC-F05-11` (offline load in a browser) stays owner action `OA-03`, now actionable.
- [x] F06 dev-only "Load demo profile" stub (DR-01) — gate **ACCEPT at rework loop 1**
  (`features/F06-web-demo-profile-stub-gate.md`; QA round 1 verdict **PASS**, `D-01-F06-1`
  **closed**, 0 open defects, 0 blocker, 0 major, 0 minor). Delivered:
  `apps/web/src/dev/LoadDemoProfileStub.tsx` (one `<button type="button">` labelled exactly
  `Load demo profile`; on click writes only
  `localStorage.setItem('coach.dev.demoProfileStub', '1')` inside a try/catch and renders the
  exact text `Demo profile stub loaded — placeholder only, no training data` once; idempotent
  on repeat clicks; no fetch/console/dynamic HTML; fluid layout) + colocated
  `LoadDemoProfileStub.test.tsx` (10 tests); `apps/web/src/routes/SettingsPage.tsx` mounts it
  under `{import.meta.env.DEV ? <LoadDemoProfileStub /> : null}` below the placeholder
  paragraph (`<h1>Settings</h1>` and nav unchanged) + `SettingsPage.test.tsx` (7 tests, DEV
  true/false matrix); `apps/web/src/source-scan.test.ts` DR-10 one-file `localStorage`
  exemption with stricter pins (13 tests). Evidence: `AC-F06-1..AC-F06-10b` all PASS;
  production `dist/**` free of `Load demo profile` / `coach.dev.demoProfileStub` /
  `LoadDemoProfileStub` / `Demo profile stub loaded` (`AC-F06-5`, grep exit 1 over all 9 dist
  files + `tests/f06/build.test.mjs` 5/5); root `pnpm test` **21 files / 202 tests in all four
  `NODE_ENV` environments** (unset, `development`, `test`, `production`); `tests/f06`
  **56/56** (×3); `B-01-12` **closed** (F05 fresh-clone re-check at `25db9e9` matched every
  number). Round-0 history: QA verdict **FAIL** with 1 major `D-01-F06-1` — `pnpm test` from
  the root failed 196/197 with `NODE_ENV` unset/`development` because the F03 colocated
  `apps/web/src/routes/pages.test.tsx` asserted zero buttons on `SettingsPage` while F06
  correctly renders the dev-only stub when `import.meta.env.DEV === true` (Vitest resolves
  `DEV` from the ambient shell `NODE_ENV`); the file had been omitted from the round-0 Allowed
  Files (PM card omission). Rework 1 authorized it (+ `REQ-F06-9` / `AC-F06-10`) and the fix
  made it DEV-aware and env-independent (`vi.stubEnv('DEV', …)` + `vi.unstubAllEnvs()`,
  5 pages × 2 DEV branches = 10 cases, F03 contract kept in both branches, buttons pinned
  DEV-aware — 0 on the four non-Settings pages in both branches, 0 on Settings with DEV false,
  exactly 1 named `Load demo profile` with DEV true); no product/config change in round 1 and
  no assertion weakened. Three QA carryover adaptations confirmed in writing (**DR-12 A**);
  QA added the guard `tests/f06/node-env-invariance.test.mjs` (+4 tests). **F06 stays
  uncommitted until the orchestrator commits it (`B-01-16`, now authorized).**
- [ ] F07 `test:e2e` placeholder + README setup commands — **next** (card
  `features/F07-readme-e2e-placeholder.md` approved as written; developer not yet started).
- Open follow-ups before the phase 01 gate: (1) **orchestrator commits F06**
  (`phase-01: dev-only demo profile stub [F06]`, authorized by the ACCEPT gate) and QA re-runs
  from a fresh `git clone` — expect `pnpm test` 21 files / **202** tests with `NODE_ENV` unset,
  `development`, `test` **and** `NODE_ENV=production`, `pnpm typecheck` **8** `Done`, `pnpm
  build` 0 with the PWA artifacts (precache 7 entries / 347.71 KiB), `tests/f01` 71/71,
  `tests/f02` 38/38, `tests/f03` 76/76, `tests/f04` 120/120, `tests/f05` 89/89, `tests/f06`
  **56/56** (`B-01-16`; may be folded into F07 QA, must close before the phase-01 gate);
  (2) developer builds **F07**, QA verifies, PM gates — the last Phase 01 feature, after which
  the phase goes to completion (QA full regression, `phase-report.md`, `phase-gate.md`, stop
  for owner review); (3) `B-01-01` waits on a later PM script-contract decision;
  `B-01-03`/`B-01-05` are observations only; `B-01-09` (`content-type` unchecked), `B-01-10`
  (bundle 348.14 kB, CSS 7.22 kB, the bulk of the 347.71 KiB precache) and `B-01-15` (Vitest
  `DEV` follows the ambient `NODE_ENV`; standing four-environment gate check, F06 fix + guard
  in place) are observations for later cards; `B-01-13` (icon generator not committed) is a
  candidate later card; (4) owner actions `OA-01` (health visible in the browser) and `OA-03`
  (offline app shell — `AC-F05-11`) are actionable now, `OA-02` (375 px manual check) still
  pending and `OA-04` (hosting target / D1 id) due at the Phase 1 owner review. `B-01-12` is
  **closed** (F05 fresh-clone re-check at `25db9e9` matched every number).
- Build evidence: gate-accepted at F03, updated at F04, F05 and F06 — `pnpm build` runs
  `apps/web` `vite build` and emits `dist/index.html` (0.40 kB) + CSS **7.22 kB** + JS
  **348.14 kB** (gzip 108.18 kB; was 263.85 kB / 83.73 kB before `zod`, see `B-01-10`), built
  CSS carrying `.flex`, `.flex-wrap`, `.min-h-11`, `.w-full`; since F05 also
  `dist/manifest.webmanifest` (0.43 kB), `dist/registerSW.js` (0.13 kB), `dist/sw.js`
  (1312 B), `dist/workbox-*.js` and `dist/icons/icon-{192,512}.png`; precache 7 entries /
  **347.71 KiB** with no `/api/` entry; no external origin in built HTML/CSS/manifest;
  `/api/health` appears exactly once in the bundle with no sibling endpoint; after F06 the
  built assets contain none of `Load demo profile`, `coach.dev.demoProfileStub`,
  `LoadDemoProfileStub`, `Demo profile stub loaded`.

## Setup

- [x] Command Code multi-agent workflow setup
- [x] Git repo initialized with main + integration
