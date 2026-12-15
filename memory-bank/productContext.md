# Product Context

## User Workflow

1. Enter plain race/test results, availability, goal.
2. See VDOT, predicted times, easy pace range, feasibility and B-goal table.
3. Pick/upload a template; generate dynamic plan.
4. Log runs manually or upload FIT/GPX/TCX; backfill allowed.
5. Review every planned session: run review (strength meter, RPE, pain, challenges, tank)
   and strength review (sets, reps, weight, RIR, extra sets possible, form, difficulty).
6. See dashboard: readiness, load ratio, trends, pain map, rule advice and proposed
   adjustments with accept/reject/undo.
7. Export `.ics`; optional Drive sync, Calendar sync, Strava.
8. M3: optional AI coach proposes adjustments, user accepts; rule engine is fallback.

## Core Concepts

- VDOT fitness model; plain race results to paces and feasibility.
- Template-driven dynamic plan; re-baseline future weeks only.
- Rule engine R01-R22 is always on and owns safety/readiness/pain.
- Adjustment pipeline: `proposeAdjustment` -> `validateAdjustment` -> `applyAdjustment`
  with diff and undo.
- Readiness green/amber/red with reasons.
- AI may keep or ease training, never make it harder; never lowers readiness.
