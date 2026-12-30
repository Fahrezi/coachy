# UI/UX Audit and Flow Repair — Progress Ledger

Plan: `C:\Users\luthf\.commandcode\plans\2026-12-27-ui-ux-flow-repair-shadcn-dark-mode.md`
Branch: `phase-11-m1-hardening`
Base commit: `7aea0e4`

## Phase A — Foundation (COMPLETE, awaiting owner gate)

- A1 complete: `[data-theme='dark']` + OS fallback, dark shadows off, semantic success/danger tokens; `themePreference.ts` + pre-paint script + `ThemeToggle`/`ThemeSelector`; AppShell header and Settings Appearance section; source-scan storage allowlist tightened; DR-142 recorded.
- A2 complete: More slot active state on secondary routes, center CTA `aria-current`, MoreSheet icons/active rows/close-on-navigate, `AppLink` for Home/Plan update CTAs; shell tests expanded.
- A3 complete: shadcn `select`, `tabs`, `switch`, `scroll-area`, `skeleton`, `alert`, `table` primitives from existing allowlisted packages; primitives tests.
- Verification: 224 files / 3,336 tests pass; eslint, web typecheck and vite build clean; Hallmark sloplint clean (0 FAIL / 0 REFLEX / 0 WARN) on 5 shell/theme files.
- Report: `docs/superpowers/plans/2026-12-27-ui-ux-flow-repair-phase-a-report.md`.
- Decision: DR-142 in `docs/reports/decisions.md`.
- Next: Phase B — goal-aware race outlook, one update hub, plan tracking + future-session editing. Awaiting owner approval.

## Phase B — Flow repair (CORE DELIVERED, carryover pending)

- B1 complete: `packages/fitness/src/race-outlook.ts` + tests; `expectedTimes.ts` goal-aware outlook; `ExpectedTimesCard` goal-first with countdown/gap/goal check/B-goal/VDOT InfoTip/actionable empty state; friendly date formatter; Home + Trends pass goal.
- B2 partial: DurationInput replaces `type="time"`; clickable wizard steps; session-level review diff + backup goal; Fitness profile-only warning + `/plan/update` CTA. Still open: health probe move, global units application.
- B3 core complete: optional `editedSessionIds` plan schema; pure `edit-plan.ts` edit/move/add/delete + tests; `PlanEditorSheet` edit/move/delete; Home Upcoming Edit opens editor; Plan session detail Edit action; new plan version persisted with old row kept.
- Carryover: Trends Tabs grouping, Plan current-week focus + Complete from Plan, Home unified week summary + WeekStrip hints, `SessionActualSummary` no-silent-hide, add-session UI, regenerate manual-edit preservation.
- Verification: 228 files / 3,353 tests pass; typecheck (web/fitness/planner/shared), eslint, vite build clean; Hallmark sloplint clean (0 FAIL / 0 REFLEX / 0 WARN) on 4 UI files.
- Report: `docs/superpowers/plans/2026-12-27-ui-ux-flow-repair-phase-b-report.md`.
- Next: finish Phase B carryover and Phase C full shadcn migration/legacy glass removal. Awaiting owner approval.

## Phase C1 — Legacy glass removal + Trends tabs

- Legacy glass layer removed: `CompleteSessionSheet` uses shadcn Sheet/Input/Textarea/Button; `DaySchedule`, `TodaySessionCard`, `UpcomingSessions` use shadcn Badge/Button + semantic status tokens; `ui/glass/` (components + tests), `ui/glass.css` and `--glass-*` aliases deleted; stylesheet import removed; `theme-css.test.ts` updated to pin tokens-only stylesheet contract.
- Trends grouped into shadcn `Tabs`: Training, Fitness, Recovery; goal-aware ExpectedTimesCard lives in Fitness; tests updated for tab switching; 2-year tab render stays under budget.
- Verification: 220 files / 3,319 tests pass; web typecheck, eslint, vite build clean; Hallmark sloplint clean (0 FAIL / 0 REFLEX / 0 WARN) on 5 files.
- Report: `docs/superpowers/plans/2026-12-27-ui-ux-flow-repair-phase-c-report.md`.
- Remaining: Phase B carryover (Plan current-week/complete, Home week summary, health probe move, global units, SessionActualSummary, add-session UI/regenerate preservation) and Phase C2 full feature-screen shadcn migration + copy/colour cleanup. Awaiting owner approval.

## Phase B carryover — COMPLETE (owner "continue to next phase", 2026-12-29)

- Report: `docs/superpowers/plans/2026-12-27-ui-ux-flow-repair-phase-b-carryover-report.md`.
- Plan: current week listed first with "This week" badge + friendly date range; session detail
  offers Complete/Update wired through `PlanPage` to `CompleteSessionSheet`; new
  `AddSessionSheet` adds run/strength sessions to current/future weeks via `addPlannedSession`
  and `saveEditedPlan`.
- Home: new `WeekPlanSummary` ("This week vs plan": sessions done/partial of planned and
  distance done vs planned from `matchActivities`); `WeekStrip` shows short session hints
  (`Quality`/`Long`/`Strength` + count).
- Health probe moved from Home to Settings: new `components/HealthProbe.tsx` (same contract);
  SettingsPage renders it under "API status" (`settings.connectionHeading/Hint`); HomePage no
  longer fetches; HealthProbe tests moved to `components/HealthProbe.test.tsx`; four node pins
  updated for the move.
- Units: `AppServices.units` optional + `useDistanceUnits` + `setBrowserAppServicesUnits`;
  Settings syncs load/save/delete-all; applied across all `formatDistanceKm` display sites and
  diff rows.
- `SessionActualSummary`: shares `summarizeActuals` with expected-times actuals; shows sessions
  without a planned pace target with an honest line; adds a distance line.
- `regenerateFutureWeeks` preserves manually edited future sessions (`editedSessionIds`), drops
  edits outside a shortened range and keeps frozen weeks byte-identical.
- Verification: root vitest **223 files / 3340 tests passed**; `pnpm typecheck` 8 Done; lint 0;
  web build passed; sloplint clean (0 FAIL / 0 REFLEX / 0 WARN) on 10 files.
- Pre-existing: legacy isolated phase-09/10/11 vitest suites and several phase-01..09 node
  acceptance probes remain stale from the earlier rework commits; Phase C2 / guard re-pin pass
  owns them.
- Next: Phase C2 — full feature-screen shadcn migration + copy/colour cleanup + guard re-pin
  pass. Awaiting owner approval.
- Phase B carryover owner gate: APPROVED by owner (2026-12-29, "I approve this phase, go to next
  phase"). Phase C2 in progress.

## Phase C2 — COMPLETE (2026-12-29, awaiting owner approval)

- Report: `docs/superpowers/plans/2026-12-27-ui-ux-flow-repair-phase-c2-report.md`.
- Colour/dark cleanup: removed all redundant var-based `dark:` utility pairs (43 files), replaced
  remaining Tailwind palette colours with semantic tokens (PlanView statuses, TrendsScreen
  readiness, import error lines), removed duplicated warning utility.
- Copy cleanup: removed every middle-dot meta string from translation and components (plan week
  meta lines, session row, upcoming sessions, strength planned/recent lines, actual summary rows
  restructured into labelled lines, match summary and preview lap commas, trends pain/readiness
  lines, next-session label).
- Shadcn migration: `states`, `ChartFrame`, `IcsDownloadButton`, `LoadDemoDataButton`,
  `LoadDemoProfileStub`, `AdjustmentsSection`, `ScaleRow`, `ChipGroup`, `NoteField`, `PainBlock`,
  `PlanView` rows, `SettingsPage`, `ManualEntryForm`, `PreviewForm`, `ImportPanel`,
  `OnboardingWizard`, `ActivityDetail`, `WeekStrip` moved to `Button`/`Input`/`Textarea`/`Label`/
  `Card`; native radio/checkbox/range/select controls kept where needed.
- Verification: root vitest 223 files / 3340 tests passed; typecheck 8 Done; lint 0; web build
  passed; sloplint 0 FAIL/0 WARN on 51/53 changed files (2 wrapper files with no interactive
  markup report 26a/26b false positives after control extraction).
- Remaining: Fitness/onboarding review screens + legacy guard re-pin pass (recorded in report).
- Next: stop for owner review of Phase C2. Awaiting owner approval.

## Phase C2 continuation — forms/reviews migration + first guard re-pin

- Migrated remaining feature forms/reviews to shadcn Button/Input/Textarea: FitnessScreen, ProfileEditor, StepGoal, StepPlanPreview, StepFeasibility, WeeklyReviewCard, RunReviewScreen, StrengthSessionScreen, ExerciseCard, FollowUpCard, SessionReviewFields. Native checkbox/radio/range/select kept where needed.
- Re-pinned first legacy guards: phase-09 f01-ui-primitives (token checks, groups, nav labels), phase-10 f01-barrel (17-name planner surface), phase-10 f02-pages (`/plan/update` links, Appearance/API status headings), phase-11 f02-translation (groups + additive settings keys).
- Verification: root 223 files / 3340 tests pass; migrated focused 294 tests pass; re-pinned guards pass; typecheck/eslint/build clean; sloplint clean (0 FAIL / 0 REFLEX / 0 WARN) on 12 changed production files.
- Report: `docs/superpowers/plans/2026-12-27-ui-ux-flow-repair-phase-c2-continuation-report.md`.
- Remaining: finish legacy guard re-pin across phase-09/10/11 (nav, settings, home/advice, Trends tabs/perf, dark token assertions), shell controls/native selects decision, then Phase D verification. Awaiting owner approval.

## Phase C2 completion + Phase D — COMPLETE (2026-12-29, awaiting owner report review)

- Report: `docs/superpowers/plans/2026-12-27-ui-ux-flow-repair-phase-d-report.md`.
- Guard re-pin: phase-09/10/11 isolated Vitest suites re-pinned (190 + 91 + 161 = 442 green);
  phase-09 Node source pins 65/65 green. Re-pins cover 5-slot dock, semantic tokens, Settings
  health probe, Radix tabs, `/plan/update` links and tabbed 2-year perf. No privacy/a11y/offline/
  honesty assertion weakened.
- Shell/shared: `AppShell`, `BottomNav`, `MoreSheet`, `InfoTip` on shadcn `Button`/variants;
  `StepTemplate` on `Label`/`Input` with documented native-select exception.
- URL state: Plan reads/writes `?week=`, `?session=`, `?edit=1`; Trends reads/writes `?tab=`
  while remaining usable standalone; focused regression tests added.
- Decisions: DR-145 (shell controls, native-select exception, URL state, guard re-pin scope,
  wrapper waiver).
- Verification: full root suite green; typecheck 8/8; eslint 0; web build green; changed
  production files sloplint clean except documented `TrendsPage` no-interactive-wrapper waiver.
- Native selects documented as intentional exception in DR-145. No push performed.

## Interface review remediation — COMPLETE (2026-12-29)

- Fixed all 13 `better-interface` findings: WeekStrip 320px layout + 12px type, global
  scroll padding for the fixed dock, non-color active tabs with distinct dark surface,
  consistent `--danger` error semantics, skip link + route title/focus, stable live regions,
  field-level `aria-invalid`/`aria-describedby` + first-invalid focus, delete confirmation,
  friendly dates in primary UI, sheet `overscroll-contain`, theme-switch transition guard,
  and Settings hydration no longer overwrites in-flight edits.
- Verification: root Vitest **223 files / 3,343 tests passed**; Phase 09/10/11 legacy guards
  **190 + 91 + 161 passed** (Phase 11 2-year Trends perf 391.6ms alone); Phase 09 Node pins
  **65/65**; typecheck **8/8**; eslint **0**; web build passed (**2753 modules**); Hallmark
  sloplint **0 FAIL / 0 REFLEX / 0 WARN across 36 changed production files**.
- No push performed.

## Dusk theme redesign — Home (2026-12-30, owner "revamp UI style like dusk hallmark theme, start from homepage")

- Report: `docs/superpowers/plans/2026-12-30-dusk-home-redesign-report.md`; DR-146.
- Tokens: Dusk light (bone wells) + dark (slate paper, periwinkle, apricot, dusk rose danger);
  pill `Button`, display type treatment, smoked-glass tokens, PWA colors; Hallmark stamps updated
  with theme/redesign/waivers (system fonts, Dusk rose danger, no hero photo in app scope).
- Home: WeekStrip strip-of-nights; DaySchedule smoked-glass today ledger; WeekPlanSummary ruled
  tally; Update-plan row; UpcomingSessions stacked card + See more bottom Sheet (all upcoming
  sessions with Edit); ExpectedTimesCard goal block; SessionActualSummary; LastActivity;
  AdviceCards; AdjustmentsSection; review cards moved below dashboard. Icons on all titles;
  badges/gaps split context (kind, distance, template, targets, status, date, rule, delta).
- Verification: root vitest 223 files / 3344 tests; typecheck 8 Done; lint 0; web build passed;
  legacy phase-09/10/11 190/91/161 + phase-09 node pins 19/19; sloplint 0 FAIL/0 REFLEX/0 WARN
  on 26 files (render tier unavailable).
- Next: owner review; then Dusk composition for remaining screens.
