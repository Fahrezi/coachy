# Phase Timeline

Source: `COACH_APP_ROADMAP.md` phase order, `COACH_APP_CLINE_PLAYBOOK.md` pipeline,
`COACH_APP_REVIEW_SPEC.md` Phase 7 group, and decision records DR-01 to DR-04.

**Rule:** every roadmap phase ends with owner review. No next phase starts until
`docs/reports/phase-<NN>/OWNER_APPROVED.md` exists.

Caps are agent-hour planning limits from the playbook steps, not calendar promises.
One roadmap phase = one owner review gate.

## M1: Monitor MVP (phases 1-11)

| Phase | Focus | Source | Playbook step / cap |
|---|---|---|---|
| 1 | Scaffold + minimal app shell/routes + demo-profile stub (DR-01) | v2 Phase 0 + playbook DR-01 | Step 1 / 3 h |
| 2 | Shared schemas, units, storage contracts + review enums/schemas/`derivePainLevel` (DR-03) | v2 Phase 1 + Review 7A schemas | Step 2 / 5 h total with phase 3 |
| 3 | Fitness model: VDOT, paces, feasibility, Appendix C vectors | v2 Phase 2 | Step 2 / 5 h total with phase 2 |
| 4 | Template engine and plan generator + built-in 30-week template | v2 Phase 3 | Step 3 / 6 h total with phase 5 |
| 5 | Local DB/export/import + review Dexie tables (DR-03) | v2 Phase 4 + Review 7A storage | Step 3 / 6 h total with phase 4 |
| 6 | Activity import: manual + FIT/GPX/TCX + backfill, no Strava | v2 Phase 7 without Strava + Roadmap backfill | Step 4 / 8 h total with phase 7 |
| 7 | Run review UI (7B) + strength logging/review UI (7C) | Review 7B + 7C | Step 4 / 8 h total with phase 6 |
| 8 | Rule engine R01-R14 + adjustment pipeline + 7D review rules R15-R22 | v2 Phase 8 + Addendum 11C non-AI + Review 7D (DR-02) | Step 5 + 6 / 11 h combined |
| 9 | Onboarding + dashboard UI + 7E review displays, Advice tab (no AI) | v2 Phase 9 + Review 7E | Step 7 / 10 h |
| 10 | Calendar `.ics` download only | v2 Phase 10 option 2 | Step 5 / 6 h total with phase 8 |
| 11 | Demo-data generator + M1 hardening, full regression, M1 report | Roadmap Phase 11 prompt + Review Phase 11 addition | Step 8 / 4 h |

M1 done condition: roadmap M1 definition of done, AI-readiness checklist, tag `m1-ready`
after phase 11 owner approval.

## M2: Accounts and Cloud (phases 12-17)

| Phase | Focus | Source | Playbook step / cap |
|---|---|---|---|
| 12 | Google login and accounts, D1 three tables only, no `/coach/token` | v2 Phase 5 (roadmap note) | Step 9 / 6 h total with phase 13 |
| 13 | Google Drive sync, browser-only tokens, merge/tombstones | v2 Phase 6 | Step 9 / 6 h total with phase 12 |
| 14 | Google Calendar sync option 1 | v2 Phase 10 option 1 | Step 10 / 5 h total with phase 15 |
| 15 | Strava import optional behind flag, stateless token proxy | v2 Phase 7 Strava part | Step 10 / 5 h total with phase 14 |
| 16 | Security/privacy hardening, CSP, headers, threat tests, privacy docs | v2 Phase 12 without AI | Step 11 / 6 h total with phase 17 |
| 17 | Deployment and release docs, CI, checklists | v2 Phase 13 | Step 11 / 6 h total with phase 16 |

M2 done condition: roadmap M2 definition of done, tag `m2-ready` after phase 17 owner
approval.

## M3: AI Coach (phases 18-23)

| Phase | Focus | Source | Playbook step / cap |
|---|---|---|---|
| 18 | Windowed context builder + memory notes flow | Addendum 11B | Step 12 / 5 h total with phase 19 |
| 19 | Model serving scripts + VPS benchmark docs | Addendum 11D | Step 12 / 5 h total with phase 18 |
| 20 | Coach gateway + `POST /coach/token` | Addendum 11E | Step 13 / 6 h total with phase 21 validation |
| 21 | AI output validation + coach client + Coach tab + shadow preview | Addendum 11C AI parts + 11F | Step 13 + 14 / 12 h combined |
| 22 | Evaluation harness, 25+ scenarios, CI gate, eval docs | Addendum 11G | Step 14 / 6 h total with phase 21 client |
| 23 | Consent, privacy update, CSP gateway, outbound-domain test, release | Addendum Section 9 + v2 Phase 12 AI items | Step 15 / 4 h, owner-gated |

M3 done condition: Addendum Section 8 metrics pass on owner VPS, owner used shadow mode
2-3 weeks, app works with coach server down. Tag `m3-code-ready` after phase 22 owner
approval; phase 23 only after owner writes release-ready feedback.

## Decision Records Still In Force

- **DR-01:** Phase 1 includes minimal app shell routes/nav and dev demo-profile stub.
- **DR-02:** Order: 7A -> 7B -> 7C -> Phase 8 engine/pipeline -> 7D review rules -> 7E in
  Phase 9.
- **DR-03:** 7A enums/schemas/derivePainLevel in Phase 2; review Dexie tables in Phase 5.
- **DR-04:** Fast-track pipeline relaxations are overridden by owner gate: no next phase
  until owner approves current phase.
