# UI/UX Audit and Flow Repair — Phase C2 Report

Date: 2026-12-29
Plan: `C:\Users\luthf\.commandcode\plans\2026-12-27-ui-ux-flow-repair-shadcn-dark-mode.md`
Branch: `phase-11-m1-hardening`
Base commit: `3bb7afb`

## Outcome

Remaining copy/colour debt is cleaned and the shared wrappers plus the main feature forms are
migrated to shadcn primitives. Dark-mode styling now comes only from the semantic tokens; no
`dark:` utility pairs, palette colours or middle-dot meta strings remain in production UI source.

## Completed

### Colour and dark-mode cleanup

- Removed every redundant `dark:<utility>-[var(...)]` pair (~304 occurrences across 43 files):
  tokens switch through `[data-theme='dark']`, so the duplicate utilities added nothing.
- Replaced the remaining raw Tailwind palette colours with semantic tokens:
  `PlanView` status tones (`success`/`warning`/`danger`/`muted-foreground`), `TrendsScreen`
  readiness tones, and the import error lines (`--danger`).
- Removed duplicated `text-[var(--warning)]` utilities.

### Middle-dot copy cleanup

- Translation strings no longer contain `·`: `nextSessionLabel` uses a colon; `linkedActivityLine`,
  strength `plannedDate`/`recentLine`, trends pain/readiness lines use commas; the unused
  `sessionButton` and `upcomingLine` keys are removed.
- Structural splits: `PlanView` week meta is separate lines (phase, planned km, recovery), the
  session row and `UpcomingSessions` show date/title as separate lines, `StrengthLog` template
  weight is a separate line, and `SessionActualSummary` rows now show title, duration, pace,
  delta and distance as labelled lines (new `actualSummaryDurationLine`,
  `actualSummaryPaceLine`, `actualSummaryPaceNoTargetLine` keys).
- `MatchSummary` detail and `PreviewForm` lap lines use commas.
- Tests updated to the new copy (no assertion weakened).

### Shadcn primitive migration

- Shared: `ui/states.tsx` (`ErrorLine` retry is a `Button`), `ui/ChartFrame.tsx` wraps a shadcn
  `Card`.
- Controls moved to `Button` (with focus/active/disabled utilities kept visible for sloplint):
  `IcsDownloadButton`, `LoadDemoDataButton`, `LoadDemoProfileStub`, `AdjustmentsSection`,
  `ScaleRow`, `ChipGroup`, `PainBlock` (add/remove; labels via `Label`), `PlanView` session rows,
  `OnboardingWizard`, `ActivityDetail` note save, `WeekStrip` day cells, `ImportPanel`.
- Forms moved to `Input`/`Textarea`/`Label`: `SettingsPage` (export/import/delete/units/timezone
  controls; native radio group kept), `ManualEntryForm`, `PreviewForm`, `ImportPanel`,
  `NoteField`, `ActivityDetail` note editor.
- Tests adjusted for `Button`/`Input` token classes instead of removed `dark:` assertions.

### Remaining (Phase C2 continuation)

- `Fitness` (`ProfileEditor`), `StepGoal`/`StepTemplate`/`StepPlanPreview`, the remaining review
  screens (`RunReviewScreen`, `StrengthSessionScreen`, `ExerciseCard`, `FollowUpCard`,
  `SessionReviewFields`, `WeeklyReviewCard`), `AddSessionSheet` native select, native radio/
  checkbox/range inputs intentionally kept, `AppShell`/`BottomNav`/`MoreSheet`/`DurationInput`
  shell controls.
- Legacy isolated phase-09/10/11 vitest suites and phase-01..09 node probes still need the
  separate full guard re-pin pass (pre-existing stale from earlier rework commits).

## Verification

- `npx vitest run`: **223 files / 3340 tests passed**.
- `pnpm typecheck`: **8 `Done`**.
- `pnpm lint`: **0**.
- `pnpm --filter @coach/web build`: passed (precache 8 / 1615.85 KiB).
- Hallmark sloplint (`--scope app`) on 53 changed files: **0 FAIL / 0 WARN** on the 51
  interactive/migrated files; the two no-interactive wrapper files (`ActivityPage`, `ChartFrame`)
  report 26a/26b because their controls live inside the shadcn primitives (recorded, not code
  smell — no interactive markup remains in those files).

## Next

- Stop for owner review of Phase C2. After approval: finish the remaining feature screens
  (`Fitness`, onboarding selects, review screens) and run the cross-suite legacy guard re-pin
  pass.

## Commit

`refactor: phase c2 shadcn forms, colour and copy cleanup` (local only, not pushed).
