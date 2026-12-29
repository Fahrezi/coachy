# UI/UX Audit and Flow Repair — Phase C2 Continuation Report

Date: 2026-12-29
Branch: `phase-11-m1-hardening`
Base commit: `e215b95`

## Outcome

Remaining feature forms/reviews moved onto shadcn `Button`/`Input`/`Textarea`; native
checkbox/radio/range/select controls kept where their semantics and tests depend on native
behaviour. First block of stale legacy guards re-pinned to current app contracts.

## Completed

### Shadcn migration (C2 continuation)

- `FitnessScreen`, `ProfileEditor`: action buttons and non-checkbox inputs moved to shadcn
  `Button`/`Input`; labels/checkbox/select kept accessible native semantics.
- `onboarding/StepGoal`, `StepPlanPreview`, `StepFeasibility`: inputs/buttons moved to shadcn
  `Input`/`Button`.
- Review screens: `WeeklyReviewCard` (Textarea/Button), `RunReviewScreen`,
  `StrengthSessionScreen`, `ExerciseCard`, `FollowUpCard`, `SessionReviewFields` buttons and
  inputs moved to shadcn primitives. Native selects/ranges remain.

### Legacy guard re-pin (partial)

- `tests/phase-09/.../f01-ui-primitives`: dark-class assertions replaced with semantic token
  checks; translation groups/nav labels updated for glossary, planUpdate and 5-slot nav.
- `tests/phase-10/.../f01-barrel`: planner runtime surface re-pinned to current 17 exports.
- `tests/phase-10/.../f02-pages`: `/plan/update` links allowed on Plan; Settings heading list
  updated for Appearance and API status sections.
- `tests/phase-11/.../f02-translation`: groups include glossary/planUpdate; settings pin allows
  additive keys while still requiring every pre-F02 + demo key.

## Verification

- Root `npx vitest run`: **223 files / 3340 tests passed**.
- Focused migrated suites: 27 files / 294 tests passed.
- Re-pinned guard tests: phase-09 primitives 12 passed; phase-10 barrel + pages 10 passed;
  phase-11 translation 3 passed.
- Web typecheck clean; eslint clean; web build passed.
- Hallmark sloplint on 12 changed production files: **0 FAIL / 0 REFLEX / 0 WARN**.

## Remaining

- Legacy guard re-pin still open across phase-09 routes/nav, settings, home/advice, F04 charts/
  trends/tabs/perf, phase-10 a11y-offline, phase-11 charts/button/settings-section/perf.
- Remaining shell controls/navigation components and native selects are still on raw elements;
  decide whether to migrate selects to Radix Select or keep native as documented exception.
- Phase D verification/release sweep after all guards green.

## Commit

`refactor: migrate remaining forms to shadcn and re-pin first legacy guards` (local only).
