# F02 — rules R01–R14 (one file each, id + why + tests)

## Goal

Implement build-plan Phase 8 rules R01–R14 as pure functions, each in its own file under
`packages/coach-engine/src/rules/` with `id`, `code`, plain-English `why`, and colocated tests (at least
3 per rule: trigger, no-trigger, edge). R10 prefers next-day soreness answers when present.

## Spec References

- Build plan Phase 8 (lines 501–517): R01–R14 trigger/output.
- Review §6.2 (line 232): R10 now prefers the next-day soreness answer over the assumption "heavy leg
  strength was done".
- Review §6.3 `REVIEW_CONFIG`; `COACH_APP_BUILD_PLAN_V2.md` §4.2 recovery weeks; DR-95, DR-97.

## Requirements

- REQ-F02-1: one file per rule `r01-volume-jump.ts` … `r14-stale-fitness.ts`; each exports
  `export const R0N: Rule = { id: 'R0N', code: '<snake_code>', why: '<plain English>', evaluate }`
  (`Rule` from `../types.ts`). Rule ids/codes exactly: R01 `volume_jump`, R02 `missed_quality`,
  R03 `missed_long`, R04 `easy_hr_high`, R05 `quality_too_slow`, R06 `easy_too_fast`, R07 `high_rpe`,
  R08 `pain`, R09 `fueling_reminder`, R10 `strength_conflict`, R11 `readiness_check`, R12 `easy_trend`,
  R13 `back_to_back`, R14 `stale_fitness`.
- REQ-F02-2: every rule is deterministic, pure, never mutates `context`/`newActivity`, never reads the
  clock/randomness/host TZ, and reads every threshold from `ENGINE_CONFIG` / shared `REVIEW_CONFIG`
  (no local literal thresholds).
- REQ-F02-3: R01 `volume_jump` — last completed 7-day distance > `1.10 ×` the average of the previous 4
  non-recovery plan weeks (recovery weeks ignored; no 4-week history → no trigger) → `warn` advice +
  `reduce_volume` draft (pct 10 default, clamped within 5–30 by the pipeline; edge at exactly 110% = no
  trigger).
- REQ-F02-4: R02 `missed_quality` — a planned quality session in the last 7 days with no matching
  activity (and not reviewed as skipped) → advice + `repeat_week` draft targeting the next future week
  (never skip forward). R03 `missed_long` — a planned long session missed in the last 7 days → advice +
  `repeat_week` draft carrying the previous long-run distance (params `{ scope: 'long', distanceKm }`).
- REQ-F02-5: R04 `easy_hr_high` — requires `profile.maxHr` (and uses `restingHr` when present, else the
  DR-97 default); an easy run whose `avgHr` is above the calibrated easy HR on 2 consecutive easy runs →
  `warn` slow-down advice; 3 such runs in 3 weeks → also an info/warn advice suggesting an early recovery
  week. Missing HR data → no trigger.
- REQ-F02-6: R05 `quality_too_slow` — quality activity average pace more than 15 s/km slower than the
  matched quality session's target on 2 consecutive quality runs → `adjust_pace` draft
  `{ slowBySecondsPerKm: 10, weeks: 2 }` (slower only). R06 `easy_too_fast` — easy/long activity pace
  faster than `fitness.paces.easyFast - 15` s/km → `warn` slow-down advice.
- REQ-F02-7: R07 `high_rpe` — `rpe >= 9` once, or `rpe >= 8` on 2 sessions within 5 days → `warn`
  "easier next session" advice. R08 `pain` — `activity.painFlag` or a run review with derived `pain`
  level → `alert` advice (rest; see a qualified professional if it repeats) + `reduce_volume` draft
  (pct 10).
- REQ-F02-8: R09 `fueling_reminder` — a long run ≥ 18 km → `info` fueling advice. R10
  `strength_conflict` — heavy leg strength within 48 h before a quality session → `warn`; when a
  next-day follow-up exists for that strength session, its `legSoreness` decides (≥ 2 warns; < 2 does
  not warn); no follow-up → the 48 h assumption applies.
- REQ-F02-9: R11 `readiness_check` — after a race/test result in the last 7 days (matched planned
  session kind contains `race` / `test` / `time_trial`, or activity note/title marker per DR-97),
  recompute VDOT from the result, predict the goal-distance time and label `on_track` / `borderline` /
  `off_track` using `@coach/fitness` (`vdotFromResult`, `equivalentTime`, `feasibility`); advice only
  (no adjustment; re-baseline flow is Phase 9). R12 `easy_trend` — weekly `info` on the easy-pace trend
  over the last 4 weeks (recent 2 vs previous 2; pace or HR at same pace; not enough data → no advice).
- REQ-F02-10: R13 `back_to_back` — a Saturday quality run slower than its target by > 10 s/km before a
  Sunday long session → `warn` about Sunday fatigue. R14 `stale_fitness` — baseline older than 8 weeks
  (`fitness.baseline.confidence === 'stale'` or latest result date > 56 days before `now` local date) →
  `info` prompting a time trial.
- REQ-F02-11: each rule has at least 3 colocated tests (trigger, no-trigger, edge) in
  `rNN-*.test.ts`; every rule emits `why` in its advice and links `plannedSessionId` / `activityId` when
  known, else `null`. Advice text is plain, bounded ≤ 400 chars, no HTML.
- REQ-F02-12: messages/advice are deterministic and ordered; same input gives deep-equal output.

## Scope In

- 14 rule modules + colocated tests, optional `rule-helpers.ts` + test.

## Scope Out

- `evaluate`/registry (F04), readiness/R15–R22 (F03), pipeline changes (F01).
- Any UI, network, AI, new config keys outside `ENGINE_CONFIG` (F01 owns it; a genuine gap → stop &
  report).

## Interface Contract

Each rule is `Rule` from `../types.ts`: `evaluate(context: EvaluateContext, newActivity: Activity | null)`
returns `RuleResult` (`advice: EngineAdvice[]`, `adjustments: AdjustmentDraft[]`). Use helpers only for
date windows, activity/plan matching and pace math; helpers stay module-private or in
`rule-helpers.ts` and must be pure. R10 imports follow-up data from `context.strength.followUps` and
sessions from `context.strength.sessions`.

## Allowed Files

- `packages/coach-engine/src/rules/r01-volume-jump.ts` and `.test.ts`
- `packages/coach-engine/src/rules/r02-missed-quality.ts` and `.test.ts`
- `packages/coach-engine/src/rules/r03-missed-long.ts` and `.test.ts`
- `packages/coach-engine/src/rules/r04-easy-hr-high.ts` and `.test.ts`
- `packages/coach-engine/src/rules/r05-quality-too-slow.ts` and `.test.ts`
- `packages/coach-engine/src/rules/r06-easy-too-fast.ts` and `.test.ts`
- `packages/coach-engine/src/rules/r07-high-rpe.ts` and `.test.ts`
- `packages/coach-engine/src/rules/r08-pain.ts` and `.test.ts`
- `packages/coach-engine/src/rules/r09-fueling-reminder.ts` and `.test.ts`
- `packages/coach-engine/src/rules/r10-strength-conflict.ts` and `.test.ts`
- `packages/coach-engine/src/rules/r11-readiness-check.ts` and `.test.ts`
- `packages/coach-engine/src/rules/r12-easy-trend.ts` and `.test.ts`
- `packages/coach-engine/src/rules/r13-back-to-back.ts` and `.test.ts`
- `packages/coach-engine/src/rules/r14-stale-fitness.ts` and `.test.ts`
- `packages/coach-engine/src/rules/rule-helpers.ts` and `.test.ts` (optional)
- `docs/reports/phase-08/features/F02-rules-r01-r14-dev-report.md`

QA-owned only: `tests/phase-08/f02-r01-r14/**`, `tests/fixtures/phase-08/**`.

## Acceptance Criteria

| Id | Criterion | Planned test |
|---|---|---|
| AC-F02-1 | 14 files exist, each exports the `Rule` object with exact `id`/`code`/non-empty `why` | QA source scan + rule metadata tests |
| AC-F02-2 | Every rule has ≥ 3 colocated tests (trigger, no-trigger, edge) and they pass | `pnpm test` (coach-engine project) |
| AC-F02-3 | Each rule triggers on its fixture and stays silent on the no-trigger fixture | QA acceptance per rule |
| AC-F02-4 | Edge cases pinned: 110% volume boundary, recovery-week exclusion, R04 HR missing, R05 15 s/km boundary, R07 5-day pair boundary, R08 pain alert, R10 follow-up override, R11 labels, R13 > 10 s/km, R14 8-week boundary | QA acceptance |
| AC-F02-5 | R10 uses next-day soreness when present, falls back to 48 h assumption when absent | QA acceptance |
| AC-F02-6 | Outputs are deterministic, non-mutating, plain text ≤ 400, no host TZ/clock/randomness; thresholds from config | source scan + determinism test |
| AC-F02-7 | No new export from the barrel required; no change outside allowed files; lint/typecheck/test green | root checks |

## Required Test Coverage

- Happy path per rule; no-trigger per rule; edge per rule (≥ 3 colocated each).
- Invalid/degenerate input: missing optional fields (maxHr, rpe, targets), empty activity/plan lists,
  future-dated records ignored, malformed dates fail closed (no rollover).
- Security/privacy: no logging/free-text echo beyond bounded plain advice; no network/storage.
- Determinism: repeated calls deep-equal; context not mutated.

## Pre-authorized QA Pins

None new beyond F01's. F01 QA pins cover shared/workspace guards; this card adds no new package files
outside `src/rules/` tracked by F01 QA's delivered `src` file-set pin — if F01 pinned the `src` tree
before F02, QA extends **only** that coach-engine `src` file-set arm (exact/additive) with the 14 rule
pairs (and optional helper).

## Risks / Notes

- R04 expected easy HR and R11 race/test detection are DR-97 defaults; document in the dev report.
- Keep every fixture synthetic; no real health data.
