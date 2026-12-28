# UI/UX Audit and Flow Repair — Phase B Report (core delivered)

Date: 2026-12-28
Plan: `C:\Users\luthf\.commandcode\plans\2026-12-27-ui-ux-flow-repair-shadcn-dark-mode.md`
Branch: `phase-11-m1-hardening`
Base commit: `cfe867d`

## Outcome

Phase B core flow is delivered: goal-aware expected race times, safer Plan Update inputs and
review, honest Fitness messaging, and practical future-session editing from Home and Plan.

## Completed

### B1 — Goal-aware race outlook

- `packages/fitness/src/race-outlook.ts` (`buildRaceOutlook` + 5 tests): composes the existing
  baseline, rolling estimate, goal VDOT/feasibility, predicted goal time, gap, countdown, B-goal
  and warnings; pure, returns `null` without a baseline.
- `expectedTimes.ts` now takes `goal`, returns `outlook`; Home and Trends pass goal records.
- `ExpectedTimesCard` is goal-first: goal race + target time, race day + countdown, now expected,
  gap wording, goal check, backup goal, VDOT InfoTip, distance disclosure, reason lines, actual
  average and an actionable empty state.
- Added `formatFriendlyDate`; new additive copy keys and updated card/unit/integration tests.

### B2 — Update flow improvements

- `DurationInput` replaces `<input type="time">` for expected finish time and backup goal.
- `WizardProgress` exposes clickable step buttons; `PlanUpdateWizard` allows going back/forward to
  reachable steps.
- `StepReviewApply` lists changed sessions (added/removed/changed) and shows the backup goal;
  `StepRequirements` also shows the backup goal.
- `FitnessScreen` states plainly that saving a profile does not change the plan and links to
  `/plan/update`; saved status repeats the reminder.

### B3 — Plan tracking + future-session editing

- `packages/shared/src/domain/plan.ts`: additive optional `editedSessionIds` marker; schema tests
  updated.
- `packages/planner/src/edit-plan.ts`: pure `canEditSession`, `updatePlannedSession`,
  `movePlannedSession`, `addPlannedSession`, `deletePlannedSession` with past-session lock, week
  containment, duplicate/last-session guardrails, version bump, updatedAt and diff; 6 tests.
- `PlanEditorSheet`: shadcn Sheet edit/move/delete future session with form validation; Home
  Upcoming “Edit” now opens the editor instead of leaving the page; Plan session detail offers
  “Edit session” for eligible sessions.
- `saveEditedPlan` writes a new plan record (new id/version) keeping the prior plan row for undo.
- Planner barrel pins updated; 4 editor tests (3 unit + Home integration).

## Verification

- `npx vitest run`: **228 files / 3,353 tests passed**.
- `npx tsc -p apps/web/tsconfig.json --noEmit` and fitness/planner/shared typechecks: clean.
- `npx eslint` on all changed/added files: clean.
- `npx vite build` in `apps/web`: passed.
- Hallmark sloplint (`--scope app`) on `ExpectedTimesCard`, `PlanEditorSheet`, `DurationInput`,
  `WizardProgress`: **0 FAIL / 0 REFLEX / 0 WARN**.

## Remaining Phase B carryover (not yet done)

- Trends grouped into shadcn Tabs (Training / Fitness / Recovery).
- Plan view current-week-first focus + date ranges + Complete/Update from Plan session detail.
- Home unified “This week vs plan” summary and WeekStrip session hints.
- Move API health probe from Home to Settings; apply saved `units` globally.
- `SessionActualSummary` no-silent-hide rework + shared definition with expected actuals.
- Add-session UI (pure `addPlannedSession` is implemented) and regenerate manual-edit preservation.
- Full screen shadcn migration and legacy glass removal remain Phase C.

## Commit

`feat: add goal-aware race outlook and future-session editing` (local only, not pushed).
