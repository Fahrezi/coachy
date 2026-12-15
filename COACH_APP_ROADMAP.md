# Running Coach App: Roadmap v3 (Monitoring First, AI Last)

Author role: senior system architect. Audience: an AI coding agent that builds the project phase by phase.

**This file replaces the phase order** in `COACH_APP_BUILD_PLAN_V2.md` and `COACH_APP_AI_COACH_ADDENDUM.md`. The *content* of each phase (prompts, schemas, acceptance criteria) stays in those two files. This file only says **what to build, in which order, and what changes**.

**Decision:** the **monitoring app is the foundation**. The AI adjustment (self-hosted model) is the **last milestone**. The app must be fully useful, safe, and complete **without any AI**.

---

## 1. Milestones

| Milestone | Goal | Needs the cloud? | Needs AI? |
|---|---|---|---|
| **M1: Monitor MVP** | The owner can plan, log, check in, and see progress and rule-based advice on one device, offline | No | No |
| **M2: Accounts and cloud** | Google login, Drive sync across devices, calendar reminders, security, deployment | Yes (small) | No |
| **M3: AI coach** | Self-hosted model adjusts the upcoming training from check-ins, with windowed context | Yes (VPS) | Yes |

Ship and use each milestone before starting the next one.

---

## 2. Phase order

### M1: Monitor MVP (single device, local only)

| # | Phase | Source (phase prompt lives there) | Notes |
|---|---|---|---|
| 1 | Scaffold | v2 Phase 0 | Keep the Worker minimal (health only) for now |
| 2 | Shared schemas, units, storage contracts | v2 Phase 1 | **Add the CheckIn schema** from Addendum 11A now |
| 3 | Fitness model (plain race results to VDOT, paces, feasibility) | v2 Phase 2 | Use the Appendix C test vectors |
| 4 | Template engine and plan generator | v2 Phase 3 | Built-in template for the owner's 30-week plan |
| 5 | Local database, export/import | v2 Phase 4 | Request persistent storage; export reminder |
| 6 | Activity import: manual form and FIT/GPX/TCX | v2 Phase 7 (without Strava) | **Backfill:** allow activities dated before the app existed, and match them to plan sessions afterward |
| 7 | Post-session check-in, derived signals, readiness status | Addendum Phase 11A | Pure engine, no AI |
| 8 | Rule engine and the adjustment pipeline | v2 Phase 8 + Addendum Phase 11C (the non-AI parts) | See Section 3 for what moves here |
| 9 | Onboarding and dashboard UI | v2 Phase 9 | No Coach/AI tab. Add an **Advice** tab for rule-based advice |
| 10 | Calendar `.ics` download | v2 Phase 10, option 2 only | Needs no Google permission |
| 11 | Demo-data generator and M1 hardening | new | See below |

**Phase 11 prompt (new):**
```text
Write a deterministic, seeded generator (packages/shared/demo) that builds 12 weeks of realistic history for the owner's demo profile:
planned sessions, activities with pace/HR/laps, and check-ins (RPE, feltStrength, soreness, pain), including scenarios:
a normal block, a missed long run, two low-strength sessions with high RPE, a niggle then pain event, and a recovery week.
Add a "Load demo data" button (clearly labeled, easily removed) and use the generator in the Playwright tests.
Verify every dashboard chart, every rule R01-R14, and every adjustment accept/reject/undo path against the demo data.
Add a performance test: 2 years of data still renders the dashboard within 1 second on a mid-range phone profile.
```

**M1 definition of done:**
- Onboarding with plain race results gives VDOT, predicted times, easy pace range, goal feasibility, and a generated plan.
- The owner can log a run (manual or file), complete a check-in, and see planned vs actual, weekly volume, long-run progress, easy-pace trend, VDOT trend, load ratio, and readiness (green, amber, red) with reasons.
- Rule-based advice and proposed adjustments appear after each session. The user accepts or rejects them with a diff, and can undo.
- A re-baseline (new race or time trial result) regenerates only future weeks.
- Everything works offline. Export/import round-trip passes. No account, no server data, no network calls except the optional page load.

### M2: Accounts and cloud

| # | Phase | Source | Notes |
|---|---|---|---|
| 12 | Google login and accounts (D1: `users`, `sessions`, `public_templates` only) | v2 Phase 5 | **Do not** add `/coach/token` yet |
| 13 | Google Drive sync (appDataFolder, browser-only tokens, merge) | v2 Phase 6 | |
| 14 | Google Calendar sync (optional) | v2 Phase 10, option 1 | `.ics` already works from M1 |
| 15 | Strava import (optional, stateless token proxy) | v2 Phase 7, Strava part | Check Strava's current terms first |
| 16 | Security and privacy hardening | v2 Phase 12 (without the AI items) | |
| 17 | Deployment and release (testing mode with named test users) | v2 Phase 13 | |

**M2 definition of done:** two-device sync works, the app still works with Drive disconnected, account deletion works, the "only three tables" test passes, the outbound-domain test passes, and the privacy page matches reality (no AI yet).

### M3: AI coach (last)

| # | Phase | Source |
|---|---|---|
| 18 | Windowed context builder | Addendum Phase 11B |
| 19 | Model serving and benchmark on the VPS | Addendum Phase 11D |
| 20 | Coach gateway and `POST /coach/token` | Addendum Phase 11E |
| 21 | Coach output validation (AI source), client, and Coach tab | Addendum Phases 11C (AI parts) and 11F |
| 22 | Evaluation, shadow mode, and release gate | Addendum Phase 11G |
| 23 | Privacy and consent update (AI now sends data to the owner's server), CSP, and release | Addendum Section 9; v2 Phase 12 AI items |

**M3 definition of done:** the Addendum Section 8 metrics pass on the owner's VPS, the owner has used shadow mode for 2-3 weeks, and the app still works with the coach server down.

---

## 3. What moves into the foundation (so AI can plug in later)

These pieces are not AI, and they are needed earlier. Build them in M1 so the AI phase only adds a new *source* of proposals.

1. **Check-in data and readiness status** (Addendum 11A). They are core monitoring features.
2. **Adjustment pipeline** from Addendum 11C, minus the AI output schema: the `Adjustment` record, `validateAdjustment` (bounds, +10% rule, race date, "no harder after pain"), `applyAdjustment` (pure, with diff), accept/reject, and **undo**. The rule engine uses it first, and the AI uses the same pipeline in M3.
3. **Deterministic aggregation module** (weekly and monthly summaries, trends, load ratio). The dashboard uses it in M1, and the AI snapshot builder reuses it in M3.
4. **Stable ids and schema versions** for sessions, activities, check-ins, adjustments, and advice.

**AI-readiness checklist (verify at the end of M1 and M2):**
- `Adjustment` and `Advice` records have `source: 'rule' | 'ai'` (only `'rule'` is used in M1 and M2), plus `status`, `reason`, `createdAt`, and the diff.
- Check-ins are stored per session and are available to the aggregation module.
- Readiness is computed and stored over time, so trends can be shown and later sent to the AI.
- Every adjustment goes through one function (`proposeAdjustment`) that all sources must use.
- A feature flag `ai_coach` exists (default off) that hides the Coach tab and blocks all AI code paths and network calls.
- No AI dependencies, no gateway URL, and no AI settings in the M1/M2 builds. The CSP does not mention a gateway.

---

## 4. Changes to the earlier documents

- **v2 Section 5 and Phase 11** are now **M3 only**.
- **v2 Phase 5:** remove `POST /coach/token` until Phase 20.
- **v2 Phase 9:** replace the "Coach" tab with an "Advice" tab (rule-based). The AI card is added in Phase 21.
- **v2 Phase 12 / Addendum Section 9:** privacy page, consent screen, CSP gateway entry, and outbound-domain test update happen in Phase 23. Until then the statement is "no training data leaves your device and your own Drive".
- **Addendum Phase 11A and 11C:** built in M1 as described in Section 3. Only the AI-specific parts of 11C (the `CoachOutput` schema and `validateCoachOutput`) stay in M3.
- The **VPS specs question** (CPU, RAM, GPU) is only needed at Phase 19.

---

## 5. Using this with the plan start date

The owner's 30-week plan is meant to start on Monday **2026-11-23**, but the app will not be ready by then. Do not delay training:
- Train from the 30-week table in `COACH_APP_BUILD_PLAN.md` (v1 Appendix A, Saturday = quality, Sunday = long run) and keep notes of date, distance, time, average HR, RPE, and how strong you felt.
- Phase 6 supports **backfill**, so you can add those sessions later (by manual entry or by uploading the FIT files from Garmin Connect) and the app will match them to the plan.
- When the generator is ready, create the plan with the **start date set to the original Monday** so past weeks are kept as history and only future weeks are regenerated.
- Because the August half marathon result is old, do a **5K time trial in week 1** (the plan schedules it when the data is stale), then use that result as the new baseline.

---

## 6. Suggested order of work for the agent

1. Give the agent `CLAUDE.md` with the agent rules (v2 Section 0), this roadmap, and the Section 1-4 context of v2.
2. Start M1 Phase 1. For each phase, give the prompt from the source document, run the acceptance criteria, commit as `phase-N: <title>`, and stop for the owner's review at the end of each milestone.
3. Do not start M2 until the owner has used M1 for at least one training week. Do not start M3 until M2 is deployed and at least 4 weeks of real check-in data exist, because the AI needs real history to be tested properly.
