# Progress

## Milestones

- [ ] M1 Monitor MVP (phases 1-11) — owner gate each phase
- [ ] M2 Accounts and cloud (phases 12-17) — owner gate each phase
- [ ] M3 AI coach (phases 18-23) — owner gate each phase

## Phase Checklist

### M1
- [ ] 1 Scaffold + app shell — in progress: F01 accepted, F02 accepted, F03 accepted (all
  three gate ACCEPT, rework loop 0); F04 current; F05-F07 planned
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
- [ ] F04 web calls `/api/health` (zod client, dev proxy, Home status) — **current**
  (rework loop 0); card carries the PM addendum `REQ-F04-10` / `AC-F04-12` (F03 `B-01-06`
  nav active-state fix, `AppShell.tsx` in allowed files)
- [ ] F05 PWA: manifest, icons, service worker, offline shell
- [ ] F06 dev-only "Load demo profile" stub (DR-01)
- [ ] F07 `test:e2e` placeholder + README setup commands
- Open follow-ups before the phase 01 gate: (1) orchestrator commits F03
  (`phase-01: web app shell [F03]`); (2) QA re-runs all suites from a fresh `git clone` at the
  F03/F04 commit; (3) `B-01-06` closed in F04 (`tests/f03` 72/72, no test edit); (4) `B-01-07`
  closed by QA (`tests/f01` 71/71, DR-06 allowlist as amended by DR-09, scoping-only);
  (5) `B-01-01` waits on a later PM script-contract decision; `B-01-03` and `B-01-05` are
  observations only; (6) owner action `OA-02` (375 px manual check) still pending.
- Build evidence: gate-accepted at F03 — `pnpm build` runs `apps/web` `vite build` and emits
  `dist/index.html` (0.40 kB) + `dist/assets/index-BRBo_7oC.css` (6.49 kB) +
  `dist/assets/index-597YS5cp.js` (263.85 kB), built CSS carrying `.flex`, `.flex-wrap`,
  `.min-h-11`, `.w-full`; no external origin in built HTML/CSS.

## Setup

- [x] Command Code multi-agent workflow setup
- [x] Git repo initialized with main + integration
