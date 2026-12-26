# Rework v3 — Phase 17 Report (Phased Plan Update Flow)

Date: 2026-12-26
Status: Phase COMPLETE — awaiting owner approval for Phase 18
Branch: `phase-11-m1-hardening`

## Delivered

### Task 17.1 — Pure requirements + future-plan regeneration

- `packages/fitness/src/plan-requirements.ts` (`summarizePlanRequirements`): composes `selectBaselineVdot`, `feasibility`, `trainingPaces` and `equivalentTime` into the current-vs-goal fitness view (baseline/confidence, goal VDOT, needed gain/rate, label, B-goal table, paces, predicted times, weeks available, stale/borderline/unlikely warnings). Exported from `@coach/fitness`; barrel contract test updated additively.
- `packages/planner/src/regenerate-future.ts` (`regenerateFutureWeeks`, `nextPlanWeekStart`): freezes every week with `startDate <= today` byte-identically, regenerates only future weeks from the template/profile/goal/VDOT, remaps week/session numbers after the last frozen week, returns the new plan + `diffPlans` diff, bumps `version`, and truncates future weeks when the race date falls before the next future Monday. Exported from `@coach/planner`; barrel pin updated additively.
- Tests: `plan-requirements.test.ts` (owner example, stale/unlikely, custom distance, slower goal, no baseline, invalid inputs) and `regenerate-future.test.ts` (frozen weeks identical, future changed, remapped week numbers, deterministic/no mutation, race-date truncation, fail-closed inputs).

### Task 17.2 — Wizard state, validation, requirements builder and persistence

- `apps/web/src/planUpdate/formState.ts`: prefill from saved goal/profile, goal validation reusing `goalForm` + race date on/after the next plan week, condition validation reusing `profileForm` / shared schema.
- `apps/web/src/planUpdate/requirements.ts`: `buildPlanUpdatePreview` combines the fitness summary, `volumeReadiness` computed from the next plan's peak week/long run, compressed-plan flag, `regenerateFutureWeeks` plan and diff; no writes.
- `apps/web/src/planUpdate/service.ts`: `loadPlanUpdateRecords`, `previewPlanUpdate`, `applyPlanUpdate`. Apply validates/computes first, writes goal + profile + a new plan record (new record id, `version + 1`, old plan row retained), and rolls back goal/profile writes on any failure with a typed `PlanUpdateError` (`missing_plan | no_baseline | compute | save`).
- Tests: `formState.test.ts` (7), `requirements.test.ts` (5), `service.test.ts` (8: preview no writes, apply preserves frozen weeks + old version, cancel/no writes, missing plan/no baseline, rollback on plan-write failure, first-write failure).

### Task 17.3 — Plan Update wizard UI

- New shadcn primitives: `components/ui/progress.tsx`, `components/ui/radio-group.tsx` (Radix).
- `routes/PlanUpdatePage.tsx` replaced the placeholder with the real loader: loading, load error + Retry, honest no-plan state + onboarding link, or the wizard.
- Wizard components: `PlanUpdateWizard.tsx`, `WizardProgress.tsx` (“Step N of 4” + progress bar), `StepGoalType.tsx` (run type radio group 5K/10K/Half/Marathon/Custom, expected finish time, race date, optional backup goal), `StepCondition.tsx` (current results, weekly distance, longest run, experience, injury, HR/age, run days, other training/strength days via shared `ProfileEditor`), `StepRequirements.tsx` (You are here / You want / What you need, paces, volume/long-run readiness, warnings, B-goal table, info tooltips for VDOT, feasibility, paces and weekly volume), `StepReviewApply.tsx` (goal summary, future-week change list, frozen weeks note, apply error).
- Apply navigates to `/plan` with router state; `PlanPage` now shows an **Update plan** link and a “Plan updated on this device.” status banner when that state is present.
- Additive `planUpdate` translation copy; source-scan/theme-adoption guards updated; App test updated for the real route + PlanPage banner.

## Verification

- Full web suite: **121 files / 1142 tests pass**.
- Final focused run (web planUpdate + new package suites + barrel pins): **8 files / 59 tests pass**.
- `eslint apps/web/src packages/fitness/src packages/planner/src`, `pnpm --filter @coach/web typecheck`, `pnpm --filter @coach/web build`: clean.
- Hallmark `sloplint --scope app` on the 10 production Phase 17 files: **clean — 0 FAIL, 0 REFLEX, 0 WARN**.

## Deviations / notes

- **No unsaved-changes confirmation:** wizard state is in-memory in the route; Back/Cancel are explicit, but browser-back does not prompt. No partial writes happen before Apply.
- **Other training category:** uses the existing `strengthDays` field (labelled Strength days) rather than adding an optional `crossTrainingDays` schema field; can be added later if wanted.
- **Run type:** Step 1 uses race distance presets (5K/10K/Half/Marathon/Custom) + expected finish time + race date; general-fitness-only goals are deferred because `Goal` requires distance/time/raceDate.
- **PlanPage Update plan link** is a plain anchor to `/plan/update` so PlanPage keeps working in tests without a Router; the updated banner is rendered only when inside a Router.
- **Package full-suite note:** the planner’s built-in-template tests expect LF and this Windows checkout has CRLF working-tree templates (`i/lf w/crlf`); those 3 tests are pre-existing environment failures. The new/modified fitness and planner suites pass.
- **Legacy pins:** earlier-phase nav/route/dependency pins remain queued for the single authorized Phase 18 guard re-pin pass.
- RPE tooltip remains on Home’s Last activity; the shared onboarding/fitness `ProfileEditor` labels can gain RPE/felt-strength InfoTips in Phase 18.

## Next gate

Awaiting owner approval to start **Phase 18 — existing-screen shadcn migration, regression, guard re-pin and Hallmark sweep**. No Phase 18 work started.
