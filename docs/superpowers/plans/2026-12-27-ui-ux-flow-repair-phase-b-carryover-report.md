# UI/UX Audit and Flow Repair — Phase B Carryover Report

Date: 2026-12-29
Plan: `C:\Users\luthf\.commandcode\plans\2026-12-27-ui-ux-flow-repair-shadcn-dark-mode.md`
Branch: `phase-11-m1-hardening`
Base commit: `b186534`

## Outcome

The remaining Phase B carryover is delivered: Plan tracks the current week first and can
complete/update sessions and add a new session from the Plan screen; Home has a unified
"This week vs plan" summary and WeekStrip session hints; the API health probe moved from Home
to Settings; saved `units` now apply across the app; `SessionActualSummary` shares the
`summarizeActuals` definition with expected-times actuals and no longer hides sessions without
a planned pace target; and plan regeneration preserves manually edited future sessions.

## Completed

### Plan — current week first, date ranges, Complete/Update, Add session (1)

- `PlanView`: the week containing today is listed first with a "This week" badge and every week
  shows its friendly date range (`Mon, 30 Nov 2026 to Sun, 6 Dec 2026`); weeks ending before
  today are not add-editable.
- Session detail now offers the primary `Complete`/`Update` action (`onCompleteSession`) beside
  `Edit session`; `PlanPage` wires `CompleteSessionSheet` with the existing activity/review and
  reloads after save/undo.
- New `AddSessionSheet` (`addPlannedSession` from `@coach/planner`, ULID from `newSessionId` in
  `dashboard/planEdit.ts`) adds a run or strength session to the current/future week; saved as
  a new plan version via `saveEditedPlan`.

### Home — This week vs plan + WeekStrip hints (2)

- New `WeekPlanSummary`: for the week containing today shows the date range, sessions
  done/partial of planned (derived from the shared `matchActivities` oracle) and distance done
  vs the week's planned km; honest empty line when nothing is recorded yet.
- `WeekStrip` shows a short per-day session hint (`Quality` / `Long` / `Strength`, plus `+N`
  when more than one) in place of the plain dot; accessible labels keep the count contract.

### Health probe moved from Home to Settings (3)

- New `components/HealthProbe.tsx` carries the same-origin `GET /api/health` probe, status text
  contract (`Checking API…`, `API: ok <service>`, `API: unreachable (<reason>)`), control-char
  stripping, 200-char cap, abort/timeout and silent/untrusted-text handling.
- `SettingsPage` mounts it in an "API status" section (`settings.connectionHeading` /
  `settings.connectionHint`); `HomePage` no longer fetches or renders the probe.
- Tests moved from `routes/HomePage.test.tsx` to `components/HealthProbe.test.tsx`; HomePage
  review/dashboard tests adjusted; SettingsPage tests updated for the one same-origin probe.
- Node pins updated for the moved probe: `tests/f04/source-guards.test.mjs`,
  `tests/phase-07/f01-review-data-seam/f01-source-pins.test.mjs`,
  `tests/phase-09/f03-dashboard-home-advice/f03-wiring-pins.test.mjs`,
  `tests/phase-09/f04-plan-activity-trends-7e/f04-wiring-pins.test.mjs`.

### Saved units applied globally (4)

- `AppServices` gains optional `units?: 'metric' | 'imperial'`; browser wiring exposes a
  `units` getter updated by `setBrowserAppServicesUnits`; `useDistanceUnits()` defaults to
  metric without a provider.
- `SettingsPage` syncs the browser units when settings load, save and on delete-all reset.
- Distance display now passes units at: `DaySchedule`, `UpcomingSessions`,
  `LastActivitySection`, `ExpectedTimesCard`, `TodaySessionCard`, `PlanView`, `ActivityDetail`,
  `FitnessScreen`, `StepFeasibility`, `StepReviewApply`, `snapshot` activity labels and
  `DiffRows` via `formatDiffValue(field, value, units)`.

### SessionActualSummary no-silent-hide + shared definition (5)

- `SessionActualSummary` now reads `summarizeActuals` from `@coach/fitness` (the same function
  behind the expected-times card's actual average). Sessions without a planned pace target are
  shown with an honest "no planned pace target" line instead of being hidden; each row also
  shows `Distance: actual done vs planned`. The section hides only when there is no plan or no
  completed session.

### Add-session UI + regenerate manual-edit preservation (6)

- `AddSessionSheet` UI described above; `newSessionId(services)` in `planEdit.ts`.
- `regenerateFutureWeeks` now carries future sessions whose id is in `editedSessionIds` into the
  regenerated week containing their date (keeping edited fields), drops edits outside a
  shortened race range, keeps frozen weeks byte-identical and preserves the kept
  `editedSessionIds` marker. Covered by three new tests (edited, moved, dropped).

## Verification

- `npx vitest run`: **223 files / 3340 tests passed**.
- `pnpm typecheck`: **8 `Done`**.
- `pnpm lint`: **0**.
- `pnpm --filter @coach/web build`: passed (JS 1,287.84 kB / CSS 29.37 kB / precache 8).
- `pnpm test:e2e`: placeholder 0.
- Hallmark sloplint (`--scope app`) on `HealthProbe`, `WeekPlanSummary`, `AddSessionSheet`,
  `PlanView`, `SessionActualSummary`, `WeekStrip`, `HomeDashboard`, `SettingsPage`, `HomePage`,
  `PlanPage`: **0 FAIL, 0 REFLEX, 0 WARN**.
- Updated node pin files pass (`f04/source-guards` 16/21 with 5 pre-existing stale failures from
  the earlier rework; phase-07 f01 and phase-09 f03/f04 wiring pins pass).
- Pre-existing note: legacy isolated phase-09/10/11 vitest suites and several phase-01..09
  node acceptance probes are already stale from the earlier rework commits (5-slot nav, token
  migration, Appearance heading, etc.); they were not introduced by this pass and remain for
  the Phase C2 / guard re-pin pass.

## Next

- Phase C2: migrate remaining feature screens/components (Settings, Fitness, Reviews,
  Onboarding, Import, Calendar/Demo, shared states/ChartFrame, route wrappers) to shadcn and
  clean remaining hardcoded status colours, `dark:` duplicates and middle-dot copy, plus the
  cross-suite guard re-pin pass for the stale legacy acceptance tests.

## Commit

`feat: plan tracking, week summary, health probe move and global units` (local only, not pushed).
