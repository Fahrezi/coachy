# UI/UX Audit and Flow Repair — Phase C1 Report

Date: 2026-12-28
Plan: `C:\Users\luthf\.commandcode\plans\2026-12-27-ui-ux-flow-repair-shadcn-dark-mode.md`
Branch: `phase-11-m1-hardening`
Base commit: `d094383`

## Outcome

Legacy glass wrapper layer is removed and all remaining consumers now use shadcn primitives and
semantic tokens. Trends is grouped into shadcn Tabs with the goal-aware expected-times card in
the Fitness tab. Phase B carryover items not in this batch remain listed below.

## Completed

### Legacy glass removal (Phase C1)

- Migrated `CompleteSessionSheet` from `GlassSheet`/`GlassField`/`GlassButton` to shadcn
  `Sheet`, `Label` + `Input`/`Textarea`, and `Button`; note hint stays associated via
  `aria-describedby`.
- Migrated `DaySchedule`, `TodaySessionCard` and `UpcomingSessions` from `GlassChip`/`GlassButton`
  to shadcn `Badge`/`Button` using semantic success/warning/danger tokens.
- Deleted the entire `apps/web/src/ui/glass/` wrapper layer (components + tests),
  `ui/glass.css`, and the `--glass-*` alias block in `tokens.css`; removed the stylesheet import.
- Updated `theme-css.test.ts` to pin Tailwind + tokens import only and assert no legacy glass
  aliases remain. Theme-adoption/source-scan guards pass unchanged in contract.

### Trends hierarchy

- `TrendsScreen` groups sections into shadcn `Tabs`: Training (volume, long run), Fitness (easy
  pace, VDOT history, expected race times), Recovery (readiness, felt/RPE, pain, challenges,
  strength progress, readiness history).
- Updated Trends unit/2-year/integration tests to switch tabs; 2-year tab render stays well under
  budget and DOM nodes drop because inactive tabs are not mounted.

## Verification

- `npx vitest run`: **220 files / 3,319 tests passed** (glass tests removed with their files).
- `npx tsc -p apps/web/tsconfig.json --noEmit`: clean.
- `npx eslint` on all changed files: clean.
- `npx vite build` in `apps/web`: passed.
- Hallmark sloplint (`--scope app`) on `CompleteSessionSheet`, `DaySchedule`,
  `TodaySessionCard`, `UpcomingSessions`, `TrendsScreen`: **0 FAIL / 0 REFLEX / 0 WARN**.

## Remaining

- Finish Phase B carryover: Plan current-week focus + date ranges + Complete/Update from Plan;
  Home unified “This week vs plan” summary + WeekStrip hints; move API health probe to Settings;
  apply saved `units` globally; `SessionActualSummary` no-silent-hide; add-session UI and
  regenerate manual-edit preservation.
- Continue Phase C2: migrate remaining feature screens/components (Settings, Fitness, Reviews,
  Onboarding, Import, Calendar/Demo, shared states/ChartFrame, route wrappers) to shadcn and
  clean remaining hardcoded status colours, `dark:` duplicates and middle-dot copy.

## Commit

`refactor: remove legacy glass layer and group trends into tabs` (local only, not pushed).
