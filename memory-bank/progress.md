# Progress

## Milestones

- [ ] M1 Monitor MVP (phases 1-11) — owner gate each phase
- [ ] M2 Accounts and cloud (phases 12-17) — owner gate each phase
- [ ] M3 AI coach (phases 18-23) — owner gate each phase

## Phase Checklist

### M1
- [ ] 1 Scaffold + app shell — in progress: F01 accepted, F02 accepted, F03 accepted, F04
  accepted, F05 accepted (all five gate ACCEPT, rework loop 0); F06 current; F07 planned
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
- [ ] F06 dev-only "Load demo profile" stub (DR-01) — **current** (rework loop 0); card
  pre-authorized at the F04 gate: `apps/web/src/source-scan.test.ts` scoping for the
  `localStorage` marker (DR-10: one named file, `setItem` only with the single key, pinning
  assertion, nothing deleted or lowered). No card change needed at the F05 gate.
- [ ] F07 `test:e2e` placeholder + README setup commands
- Open follow-ups before the phase 01 gate: (1) orchestrator commits F05 (`phase-01: PWA
  manifest, icons, service worker, offline shell [F05]`, excluding gitignored `apps/web/dist`);
  (2) QA re-runs all suites from a fresh `git clone` at the F05 commit — expect `tests/f01`
  71/71, `tests/f02` 38/38, `tests/f03` 75/75, `tests/f04` 119/119, `tests/f05` 89/89, `pnpm
  test` 19 files / 177 tests, `pnpm build` 0 with `dist/manifest.webmanifest` + `dist/sw.js` +
  `dist/registerSW.js` + `dist/icons/icon-{192,512}.png` (`B-01-12`); (3) `B-01-01` waits on a
  later PM script-contract decision; `B-01-03`/`B-01-05` are observations only; `B-01-09`
  (`content-type` unchecked) and `B-01-10` (bundle 348.13 kB, now the bulk of the PWA precache)
  are observations for later cards; `B-01-13` (icon generator not committed) is a candidate
  later card; (4) owner actions `OA-01` (health visible in the browser) and `OA-03` (offline
  app shell — `AC-F05-11`) are actionable now, `OA-02` (375 px manual check) still pending and
  `OA-04` (hosting target / D1 id) due at the Phase 1 owner review.
- Build evidence: gate-accepted at F03, updated at F04 and F05 — `pnpm build` runs `apps/web`
  `vite build` and emits `dist/index.html` (0.40 kB) + CSS 6.91 kB + JS 348.13 kB
  (gzip 108.18 kB; was 263.85 kB / 83.73 kB before `zod`, see `B-01-10`), built CSS carrying
  `.flex`, `.flex-wrap`, `.min-h-11`, `.w-full`; since F05 also `dist/manifest.webmanifest`
  (0.43 kB), `dist/registerSW.js` (0.13 kB), `dist/sw.js` (1312 B), `dist/workbox-*.js` and
  `dist/icons/icon-{192,512}.png`; precache 7 entries / 347.43 KiB with no `/api/` entry; no
  external origin in built HTML/CSS/manifest; `/api/health` appears exactly once in the bundle
  with no sibling endpoint.

## Setup

- [x] Command Code multi-agent workflow setup
- [x] Git repo initialized with main + integration
