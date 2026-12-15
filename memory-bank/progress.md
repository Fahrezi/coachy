# Progress

## Milestones

- [ ] M1 Monitor MVP (phases 1-11) — owner gate each phase
- [ ] M2 Accounts and cloud (phases 12-17) — owner gate each phase
- [ ] M3 AI coach (phases 18-23) — owner gate each phase

## Phase Checklist

### M1
- [ ] 1 Scaffold + app shell — in progress: F01 accepted, F02 accepted (gate ACCEPT, rework
  loop 0); F03 current awaiting developer; F04-F07 planned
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
- [ ] F03 web app shell (Vite + React + Tailwind + router + nav) — current, awaiting card
  confirmation then developer
- [ ] F04 web calls `/api/health` (zod client, dev proxy, Home status)
- [ ] F05 PWA: manifest, icons, service worker, offline shell
- [ ] F06 dev-only "Load demo profile" stub (DR-01)
- [ ] F07 `test:e2e` placeholder + README setup commands
- Open follow-ups before the phase 01 gate: orchestrator commits F02, then QA re-runs
  `tests/f01` + `tests/f02` from a fresh `git clone` at the F02 commit (folded into F03
  verification); `B-01-01` waits on a later PM script-contract decision; `B-01-03` and
  `B-01-05` are observations only.
- Build evidence: none yet (`pnpm build` has no `build` script); F03 adds `vite build`.

## Setup

- [x] Command Code multi-agent workflow setup
- [x] Git repo initialized with main + integration
