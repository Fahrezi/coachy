# F02 — Onboarding wizard (steps 1-6), Fitness screen (edit results, re-baseline preview), labelled demo profile

## Goal

Let a new user get from plain race results to a saved plan in one wizard: goal → current fitness →
availability → feasibility result → template (built-in pick or upload with preview and clear
validation errors) → plan preview (calendar and week list), saving locally at every step. Add the
Fitness screen to edit results later and preview a re-baseline, and a clearly labelled Appendix A
demo profile that can be loaded for testing (not the Phase 11 generator).

## Spec References

- `COACH_APP_BUILD_PLAN_V2.md` Phase 9 wizard steps 1-6 (lines 532-535); §3.1 inputs, §3.2 derived
  values, §3.3 feasibility + B-goal table, §3.3b worked example; §4.1 template, §4.2 `generatePlan`,
  §4.3 re-baseline; Appendix A (owner example profile), Appendix B (weekly structure), Appendix D
  (strength templates A/B/C).
- `COACH_APP_ROADMAP.md` §2 Phase 9 (no Drive/Calendar/AI steps in M1), §5 (plan start date and the
  5K time trial are data, not UI).
- `COACH_APP_REVIEW_SPEC.md` §4 (375 px, 44 px, keyboard, one translation file).
- DR-110 (persistence mapping, template loading, no new storage collection), DR-108 (no new deps),
  DR-111 (pins).

## Requirements

- REQ-F02-1: Onboarding is a 6-step wizard on `/onboarding` in the exact order: 1 Goal → 2 Current
  fitness → 3 Availability → 4 Feasibility result → 5 Template → 6 Plan preview. A step indicator
  with text labels (never color-only), Back/Next, and the current step survives navigation and
  reload via the locally saved records.
- REQ-F02-2: **Step 1 Goal** — target distance (5K / 10K / half / marathon or custom meters), target
  time with a time picker, race date (local date), optional B goal time. Validated with `goalSchema`;
  saved to the `profile` collection when the step is completed.
- REQ-F02-3: **Step 2 Current fitness** — 1..N race results (distance, time, all-out flag) with a time
  picker, longest recent run (km), average weekly distance (km, 4 weeks), experience (years/months),
  injury history (`none|minor|recurring`), optional resting HR, max HR and age. Validated with
  `fitnessProfileSchema`; saved to `profile` on completion. Required fields start empty (no anchoring).
- REQ-F02-4: **Step 3 Availability** — run days and strength days (weekday multi-select, unique
  weekdays), run days per week derived from the selection. Saved into the same `FitnessProfile`
  (`runDays`, `strengthDays`, `runsPerWeek`).
- REQ-F02-5: **Step 4 Feasibility result** — computed from `@coach/fitness` (`feasibility`), shown
  with: current VDOT, predicted times for the goal distance (with the beginner optimism caution where
  `feasibility()` returns it), easy pace range, goal VDOT, needed rate, feasibility label
  (on track / borderline / off track), the B-goal table, and every warning. Values shown through the
  formatters; the label is always text plus icon/word, never color alone. Step is read-only and
  blocking only when `feasibility()` reports the input invalid (clear message, Back to step 1/2).
- REQ-F02-6: **Step 5 Template** — choose the built-in template (`templates/marathon-2day-v1.json`
  loaded through `apps/web/src/onboarding/builtinTemplates.ts` and validated with `parseTemplate`) or
  upload a template file (JSON; the CSV import path of Phase 6 stays as is unless `parseTemplate`
  exposes a CSV path — then reuse it). Upload shows a preview (template name, weeks, runs per week,
  phases, week pattern) and every validation issue with its path and message, from `parseTemplate` /
  `TemplateValidationError`; a rejected file writes nothing and never crashes. Size limit 1 MB.
- REQ-F02-7: **Step 6 Plan preview** — `generatePlan(template, profile, goal, now)` with `now` from
  `AppServices` and the plan start date (default: the next Monday of the local date, editable). Shows
  a calendar view (weeks × weekdays, session titles) **and** a week list (week number, phase, planned
  km, recovery marker, sessions) with the planner warnings. `Save plan` writes the `Plan` to `plans`
  and the steps' records are already saved; `Back` lets edits regenerate deterministically.
- REQ-F02-8: Steps 7-9 (Google Drive, Calendar, AI coach) are **absent**; the wizard ends with one
  static note: "Drive sync, Calendar and the AI coach are not part of this build." No disabled AI
  control, no gateway URL, no network call.
- REQ-F02-9: Demo profile — a labelled "Load example profile (demo)" action on step 1 (and reachable
  from the Fitness screen) fills the wizard from the Appendix A example values (synthetic: goal,
  results, longest run, weekly volume, experience, injuries, availability) and saves them as normal
  records. The label says "Demo"; the Phase 11 generator is **not** built here.
- REQ-F02-10: Fitness screen (`/fitness`) — shows the current results list and profile summary, lets
  the user edit results / longest run / weekly distance / experience / injuries / HR / availability
  (validated, saved to `profile`), and shows a **re-baseline preview**: `rebaselinePlan(plan, newProfile,
  goal, now)` result plus `diffPlans(oldPlan, newPlan)` rendered as a before → after list, with the
  race date never moved; `Apply re-baseline` writes the new plan version, `Cancel` writes nothing.
  With no plan or no profile the screen renders its empty state.
- REQ-F02-11: Every calculation comes from `@coach/fitness` / `@coach/planner`; the UI never
  recomputes VDOT, paces, feasibility, predicted times or plan weeks.
- REQ-F02-12: All wizard and Fitness texts come from `apps/web/src/ui/translation.ts`; every screen
  has loading, error (with Retry) and empty states; inputs are labelled, keyboard operable, ≥ 44 px
  targets, usable at 375 px; free text (template name, notes) renders as text.
- REQ-F02-13: A new user completes steps 1-6 within the pinned interaction budget: **≤ 60 user
  interactions** (clicks, typing sessions, selects) from a blank start with a minimal valid profile
  (one race result, defaults otherwise). The budget is the 5-minute acceptance proxy (DR-111); the
  demo-profile path is measured and reported but not capped.

## Scope In

- `apps/web/src/onboarding/**` (wizard state, steps, built-in template loader, template upload +
  preview, plan preview calendar/list, demo profile values).
- `apps/web/src/fitness/**` (profile + results form, re-baseline preview).
- `apps/web/src/routes/OnboardingPage.tsx`, `apps/web/src/routes/FitnessPage.tsx` (replace the F01
  stubs), additive entries in `apps/web/src/ui/translation.ts` and `apps/web/src/app/**`.

## Scope Out

- No Drive, Calendar, AI, Strava steps or controls; no network call.
- No plan editing, no adjustment application, no advice (F03), no Trends/Plan/Activity read screens
  (F04), no strength logging (F04 reuses the Phase 7 screen).
- No CSV template upload beyond what `parseTemplate` already exposes.
- No new storage collection, no migration, no `packages/**` change, no new dependency.
- No Phase 11 demo-data generator, no seeded history.

## Interface Contract

- Onboarding module (`apps/web/src/onboarding/`): `OnboardingStepId = 1|2|3|4|5|6`;
  `loadBuiltinTemplate(): Template` (validated through `parseTemplate`, throws a clear typed error);
  `readTemplateFile(file: File): Promise<{ template: Template } | { issues: TemplateIssue[] }>`;
  `demoProfileFixture: { goal: GoalInput; profile: FitnessProfileInput }` (Appendix A, synthetic);
  `previewPlan(template, profile, goal, startDate, now): GeneratePlanResult`.
- Persistence: goal → `profile` collection (`goalSchema`), fitness profile → `profile` collection
  (`fitnessProfileSchema`), plan → `plans` (`planSchema`), settings unchanged. Selection rule: newest
  `updatedAt`, tie-break `id` ascending (DR-110).
- Fitness module (`apps/web/src/fitness/`): `saveProfile(services, input)`,
  `previewRebaseline(services, input): { next: Plan; diff: PlanDiff } | null`.
- Round-tripped through the zod schemas on write **and** on read; an unparseable stored record is
  ignored and reported as missing (empty state), never a crash.

## Allowed Files

- `apps/web/src/onboarding/**`, `apps/web/src/fitness/**`
- `apps/web/src/routes/OnboardingPage.tsx`, `apps/web/src/routes/FitnessPage.tsx`
- `apps/web/src/app/services.tsx` (additive only), `apps/web/src/app/useResource.ts` (additive only)
- `apps/web/src/ui/translation.ts` (additive only), `apps/web/src/ui/index.ts` (additive only)
- Colocated `*.test.ts(x)` next to any file above

## Acceptance Criteria

| Id | Criterion | Planned test |
|---|---|---|
| AC-F02-1 | Wizard runs steps 1→6 in order with a text step indicator, Back/Next, and progress survives a remount from saved records | jsdom acceptance |
| AC-F02-2 | Step 1 validation (distance, time, race date, optional B goal) and save; invalid input blocks Next with a clear message | jsdom acceptance |
| AC-F02-3 | Step 2/3 validation and save (results, longest run, weekly km, experience, injuries, optional HR, run/strength days); required fields start empty | jsdom acceptance |
| AC-F02-4 | Step 4 shows every feasibility field (VDOT, predicted times, easy range, goal VDOT, needed rate, label, B-goal table, warnings) equal to the `feasibility()` oracle | oracle-driven acceptance |
| AC-F02-5 | Step 5: built-in template select loads and previews; upload of a valid template previews; an invalid / hostile / oversized file shows issues and writes nothing | jsdom acceptance + fixtures |
| AC-F02-6 | Step 6: calendar and week list equal the `generatePlan()` result; warnings shown; `Save plan` writes one `plans` record; regeneration is deterministic for the same inputs | oracle-driven acceptance |
| AC-F02-7 | Steps 7-9 absent; the single static "not part of this build" note present; no AI text, control or URL | source scan + DOM assertion |
| AC-F02-8 | Demo profile loads Appendix A values with a visible "Demo" label and saves normal records | jsdom acceptance |
| AC-F02-9 | Fitness screen: edit + save; re-baseline preview equals `rebaselinePlan` + `diffPlans`; apply writes a new plan version; cancel writes nothing; empty state without a plan/profile | oracle-driven acceptance |
| AC-F02-10 | Interaction budget ≤ 60 with the demo profile prefill, counted and pinned in the test name | jsdom acceptance |
| AC-F02-11 | Loading/error/empty states on every screen; all text from `translation.ts`; 375 px + 44 px + keyboard + no color-only meaning | jsdom acceptance + source pins |
| AC-F02-12 | No re-implementation of a package calculation; no `Date.now()` / bare `new Date()` / `Math.random()`; `now` from `AppServices` | source scan |
| AC-F02-13 | Malformed stored records are ignored (empty state), never a crash; XSS payloads in template name / free text render as text | jsdom acceptance |

## Required Test Coverage

- Happy path: full wizard from blank start with valid inputs; plan saved and re-readable.
- Boundaries: zero results, one result, max results; empty availability; weekly km 0 and the profile
  maximum; race date in the past/future; template with min/ideal/max weeks; start-date on a Monday and
  mid-week; 375 px layout.
- Invalid input: out-of-range distances/times, invalid dates, duplicate weekdays, bad HR, malformed
  JSON template, template failing zod, CSV-as-JSON, 1 MB+ file.
- Failure modes: adapter write failing mid-wizard (clear error, no partial plan), `parseTemplate`
  throwing, `generatePlan` refusing (message shown, Back works).
- Security/XSS: template name, notes and session titles with script/HTML render as text; file upload
  never evaluates content; no external fetch during parsing.
- Offline: no network call in any step.
- Privacy invariants: only `settings`/`profile`/`plans` written; nothing logged; nothing sent.

## Risks / Notes

- The built-in template import from `templates/` (outside the Vite root) has the byte-identical
  fallback recorded in `plan.md`; the dev report must state which path was used.
- Feasibility/plan oracles come from `@coach/fitness` / `@coach/planner`; QA computes expected values
  by calling the same pure functions (no hand-copied numbers except the Appendix C vectors).
- 5-minute onboarding is pinned as an interaction count, not wall-clock (DR-85, DR-111).
- Guard re-pins for `/onboarding` and `/fitness` nav/route sets are pre-authorized under DR-111 and are
  expected to be applied in F01; F02 only adds the `apps/web/src` inventory entries if a pin counts
  files (exact/stricter).
