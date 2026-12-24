# F03 Dashboard: Home (today, last activity, advice cards, proposed adjustments) + Advice tab + engine integration — Developer Report

- **Branch:** `phase-09-ui`
- **Feature:** F03 — engine integration (`evaluate` → advice/adjustment records, dedup), adjustment
  pipeline (Accept / Reject / Undo + diff), Home dashboard, rule-based Advice tab. No AI.
- **Status:** complete in F03 Allowed Files; command matrix green (see Evidence).
- **Scope discipline:** only `apps/web/src/advice/**` (new), `apps/web/src/dashboard/**` (new),
  `apps/web/src/routes/{HomePage,AdvicePage}.tsx`, `apps/web/src/routes/{HomePage,pages}.test.tsx`
  (colocated dev-owned pins), `apps/web/src/ui/translation.ts` (additive),
  `apps/web/src/ui/translation.test.ts` (colocated dev-owned pin) and this report were edited.
  No `tests/**`, `packages/**`, `apps/api/**`, `db/**`, `templates/**`, `apps/web/package.json`,
  `pnpm-lock.yaml`, git or deploy action. No new dependency (`@coach/coach-engine` was already a
  workspace link from F01/F02 and declares `exports`, so no relative bridge is needed).
  `ui/index.ts`, `ui/ChartFrame.tsx` and `app/**` needed **no** edit (no additions were required).

## What is implemented

- **REQ-F03-1 — `apps/web/src/advice/context.ts`.** `LoadedRecords` (profile, goal, plan,
  activities, strength `{sessions, reviews, followUps}`, runReviews, advice, adjustments) is read
  from local records only; every row is validated with its shared schema and a malformed row is
  ignored. `buildEvaluateContext(services, loaded)` returns the exact `EvaluateContext`:
  - `profile` / `goal` — newest by `updatedAt`, tie `id` ascending (reuses `loadWizardRecords`);
    `plan` — newest `plans` row the same way;
  - `fitness: { baseline: selectBaselineVdot(profile.results, today), paces: trainingPaces(baseline.vdot) }`
    — nothing is recomputed in the UI;
  - `activities` — last 12 weeks (84 days, inclusive trailing window on the local date);
  - `strength` — sessions, reviews and follow-ups of the last 4 weeks (28 days);
  - `runReviews` — last 12 weeks (84 days, by `sessionDate`);
  - `recentAdvice` — the most recent 50 stored advice records, `{ ruleId, date, key: null }`
    newest first (an `Advice` record carries no `key` field);
  - `now` — `AppServices.now()`, the local date via `toLocalDate(now, AppServices.timeZone)`.
  `buildAdjustmentContext(services, loaded, excludeId?)` adds
  `readiness: computeReadiness(context)`, `existingAdjustments`, and
  `template: templateForPlan(plan)` — the built-in template (`loadBuiltinTemplate()`) when
  `plan.templateId === 'marathon-2day-v1'`, `null` otherwise (no template is stored; recorded
  assumption of the card). No partial context: `hasEngineInputs` / `engineContextStatus`
  (`'ready' | 'missing_inputs' | 'no_baseline'`) gate the run and `buildEvaluateContext` throws
  `EngineContextError` instead of guessing.
- **REQ-F03-2 — `apps/web/src/advice/engine.ts` + `store.ts`.**
  `runEngine(services, newActivity)` → `{ advice, adjustments, skipped }`.
  `EngineAdvice` → `Advice` (`source: 'engine'`, `ruleId`, `severity`, `message`, `date`,
  `plannedSessionId`, `activityId`); `AdjustmentDraft` → `Adjustment` (`status: 'proposed'`,
  `appliedAt: null`). Each record is round-tripped through `adviceSchema` / `adjustmentSchema`
  **before anything is written**. Dedup keys: advice `(ruleId, date, plannedSessionId, activityId)`,
  adjustment `(type, ruleId, targetWeekNo, targetSessionId, date)` in **any** status. `evaluate`
  throwing propagates; a malformed result throws `EngineResultError`; both write nothing
  (and with no complete context the run returns empty and writes nothing).
- **REQ-F03-3 — `apps/web/src/dashboard/useDashboard.ts`.** One load per screen mount
  (`runEngine(services, null)` then `loadEngineRecords`), cancelled on unmount (no state write
  after cleanup); reloads only when `adapter.onChange` reports a `write` on `activities` (and
  after the screen's own Accept / Reject / Undo). No timer, no polling, no network, no clock other
  than `AppServices.now()`.
- **REQ-F03-4 — Accept.** `acceptAdjustment(services, adjustment)`:
  `applyAdjustment(plan, draftFromAdjustment(adjustment), adjustmentContext)`; on success one new
  `plans` row (`id` new ULID, `version = plan.version + 1`, `createdAt`/`updatedAt = now`) written
  **before** the adjustment (`status: 'accepted'`, `appliedAt: now`, `updatedAt: now`); **no plan
  row is ever deleted or overwritten** (the previous version stays in `plans` for Undo). A
  validation failure leaves the plan untouched and returns every `violation.code`; the UI prints
  each code as text. An adapter write failure propagates and the adjustment stays `proposed`.
- **REQ-F03-5 — Reject / Undo.** `rejectAdjustment` writes `status: 'rejected'` only (no plan
  write). `undoLastAccepted(services)` takes the most recent `accepted` adjustment (by `appliedAt`,
  then `updatedAt`, then id), restores the previous plan content byte-equal (`weeks`, `templateId`,
  `inputHash`) by writing it as a **new** `plans` row (`version = current.version + 1`; a fresh
  record id, `createdAt`/`updatedAt = now`), sets the adjustment back to `proposed` /
  `appliedAt: null`, and returns the restored diff. Source of the previous plan: the in-memory
  `AppliedAdjustment.previous` of this session when present (`undoAdjustment`), otherwise the
  previous `plans` row (`version < current.version`). `{ ok: false, reason }` for
  `no_accepted_adjustment` / `no_previous_plan`.
- **REQ-F03-6 — Home (`/`).** Keeps one `h1` ("Home"), the health probe and the Phase 7
  pending-review card, and mounts `HomeDashboard`: **Today** (title, kind, distance, every target
  pace with its label, or "No plan yet" / "No session today"), **Last activity** (date, distance,
  duration, average HR, RPE when a review exists, link to `/activity/<id>`), **Advice** (max 5
  records: severity word + icon, message, `Why:` expanded), **Proposed adjustments** (type, human
  summary, reason, rule id, before → after diff rows or the "no plan change (weights/sets only)"
  note plus params, Accept / Reject, Undo on the most recent accepted one). Loading line, error
  line with Retry, per-section empty lines.
- **REQ-F03-7 — Advice tab (`/advice`).** One `h1` ("Advice"), every stored advice record newest
  first grouped by date, each with severity (word + icon), message, `Rule <id>` and the rule's
  `why` from `RULES.find`, and the linked session title / activity label when present; then the
  proposed / accepted / rejected adjustments with Accept / Reject / Undo and the diff. An unknown
  `ruleId` renders the message without a `why`. Empty states explain that advice appears after
  sessions and reviews are recorded (or that onboarding comes first).
- **REQ-F03-8 — No AI.** No Coach tab, no AI card, no `source: 'ai'` record, no gateway URL, no
  network call, `FLAGS.ai_coach` untouched (`false`, unused). Every new record is
  `source: 'engine'`; every rule text is the engine's.
- **REQ-F03-9 — A11y/formatting.** All copy in `ui/translation.ts` (three additive groups:
  `engine`, `dashboard`, `advice`); targets ≥ 44 px (`min-h-11`), wrapping flex rows, no fixed
  widths, native buttons/links (keyboard operable), severities and diffs rendered as text (icon +
  word, `field: before → after`), all free text (messages, reasons, titles, kinds, labels) as
  React text. Plan token labels are shown with spaces for separators (`current_race` →
  `current race`).
- **REQ-F03-10 — Accept gate.** `previewAdjustment(services, loaded, adjustment)` runs
  `validateAdjustment` (and, when valid, a pure `applyAdjustment` simulation for the diff) on
  every proposed adjustment in the snapshot loader; a blocked adjustment shows a disabled Accept
  button (`aria-describedby`), the text reason and every violation `code`, and never a silent
  no-op.
- **AC-F03-11.** Existing Home behaviour preserved (one `h1`, `AbortController` health probe,
  pending-review card); `HomePage` still never builds a store/adapter/clock in a render body.

## Recorded decisions / assumptions (for PM review)

1. **`existingAdjustments` = the applied adjustments only** (`status: 'accepted'`, minus the one
   being applied). Reason: the engine's `weekly_limit` / `strength_progression_weekly_limit`
   count every record in that list, in any status. Passing all stored rows makes every Accept
   fail `weekly_limit` against its own or a sibling proposal (one engine run legitimately emits
   two proposals — R01 `reduce_volume` + R02 `repeat_week` on the same day). With applied-only,
   the first Accept succeeds and the second adjustment inside 7 days is blocked with
   `weekly_limit` (the Phase 08 property suite's "single accepted reduce + second same-7-day
   rejected `weekly_limit`" pattern).
2. **The adjustment dedup `date`** (an `Adjustment` record has no `date` field) is the local
   calendar date of `createdAt` in `AppServices.timeZone`; a fresh draft uses the local date of
   `now`. Same-day reruns dedupe; a later day may propose again (subject to the guardrails).
3. **Undo diff** = the applied change seen from the other side (`before` = the applied value,
   `after` = the restored value), so the `after` column is always the plan's current state.
4. **Trailing windows** are inclusive on the local date (`0 ≤ days ≤ 84` / `28`), matching the
   engine's `isWithinTrailingDays`.
5. **`recentAdvice` cap 50**, `key: null` (stored `Advice` has no `key`), so R16's cooldown stays
   silent — a consequence of the frozen `Advice` schema.
6. **Distances are formatted metric** (`formatDistanceKm` default): F03 does not read
   `UserSettings.units`; no card requirement names units.
7. **`HomePage` dashboard injection:** the dashboard renders when app services come from the
   `AppServicesProvider` (route tree: `AppServicesGate`) or the new optional `appServices` test
   prop. A bare `<HomePage />` (no provider, no prop) keeps rendering only the health probe and the
   review card — that keeps the Phase 01/07 bare-Home pins (single `role="status"`, "no anchor on
   Home") green unmodified and builds no database. `AdvicePage` follows `FitnessPage`: optional
   `services` prop, provider value, or the browser singleton built in an effect.
8. **`templateForPlan`** swallows a `BuiltinTemplateError` and returns `null` (the adjustment
   context then uses the engine's documented defaults).

## Tests (colocated, developer-owned)

- `apps/web/src/advice/context.test.ts` (10) — exact context shape/oracle equivalence, windows,
  strength window, recentAdvice, missing inputs / no baseline, malformed rows ignored, template
  match, adjustment context.
- `apps/web/src/advice/engine.test.ts` (20) — persist + `source: 'engine'` + rule ids, dedup on
  rerun and in any status, nothing written without context, dedup keys, preview, Accept (oracle
  `applyAdjustment` diff, new version, previous row kept, `accepted` + `appliedAt`), violations
  (`weekly_limit`) leave the plan untouched, plan-write failure, Reject, Undo in-memory and after
  reload (byte-equal weeks, new version, `proposed`, inverted diff), `no_accepted_adjustment`,
  `no_previous_plan`.
- `apps/web/src/advice/engine-failure.test.ts` (4) — mocked throwing / malformed `evaluate`:
  rejects, writes nothing, snapshot reports `engineFailed`.
- `apps/web/src/advice/diff.test.ts` (7), `format.test.ts` (8) — diff conversions/inversion/rows,
  PlanDiff → AdjustmentDiff, severity words/icons, `RULES` why, type labels and summaries, params
  rows, diff value formatting, plan-label humanising.
- `apps/web/src/dashboard/HomeDashboard.test.tsx` (15) — empty states, today + target paces, last
  activity + link + RPE, max 5 advice cards with why, XSS payload as text, proposed adjustments
  with diff rows / Accept / Reject / Undo / restored diff / blocked Accept with reason + code,
  `onChange` activity-write rerun (and no rerun on other collections), adapter failure error line.
- `apps/web/src/dashboard/AdviceScreen.test.tsx` (8) — empty states, newest-first date grouping,
  severity, rule id + `why`, session/activity links, unknown `ruleId`, XSS text, Accept → second
  blocked `weekly_limit`, Undo + restored diff, Reject.
- `apps/web/src/dashboard/engineError.test.tsx` (2) — mocked throwing `evaluate`: the error line
  with Retry on both screens, nothing written, the rest of Home still shows.
- Updated dev-owned pins: `routes/HomePage.test.tsx` (+3 dashboard mount / provider / no-services
  cases), `routes/pages.test.tsx` (Home placeholder copy gone → dashboard empty state with
  `appServices`; `AdvicePage` stub case → real Advice empty state), `ui/translation.test.ts`
  (top-level groups now include `advice`, `dashboard`, `engine`).
- `apps/web/src/dashboard/fixtures.ts` is a test-fixtures module (never imported by app code).

Web project: **70 test files, 858 tests** (was 62 / 781); root: **158 files / 2916 tests** ×2.

## Observations for PM / QA (no `tests/**` edit by the developer)

- **Pre-authorized re-pins this feature breaks (QA-owned, exact/stricter):**
  - `tests/phase-09/f01-app-foundation/f01-source-pins.test.mjs` — the barrel-import set is now
    the five barrels including `@coach/coach-engine` (18/19; only that assertion fails).
  - `tests/f03/routes.test.mjs` (`/advice` no longer renders the `arrivesInFeature.advice` stub
    line), `tests/f03/source-guards.test.mjs` and `tests/f04/source-guards.test.mjs` (the
    `@coach/coach-engine` import allowlist), `tests/phase-09/f01-app-foundation/f01-ui-primitives`
    (translation top-level groups now include `advice`, `dashboard`, `engine`) and the F01
    routes-nav stub-line arm for `/advice`. Everything else in `tests/**` that was run
    (`tests/f05`, `tests/f06`, `phase-05/06/07` pins, `phase-09/f02`) stayed green.
- **QA F03 suite (already in the tree): 45/47 acceptance pass, F03 `node --test` pins 17/17.**
  Two remaining failures are in QA-owned test code, not in the product:
  1. `f03-adjustments.acceptance.test.ts` › "undoes after a reload": the assertion
     `requirePlan(readStored(adapter)).weeks` relies on `readStored().plan = pickNewest(plans)`
     (newest `updatedAt`, tie → smaller `id`). With the injected fixed clock the accepted row and
     the restored row both carry `updatedAt = now`, so the tie is decided by id: the QA fixture id
     `01ARZ…` sorts before any real 2026 ULID (`049J…`), so the helper returns the accepted plan.
     Its own earlier assertions (`restored.weeks` JSON-equal to `plan.weeks`, `version` greater,
     3 rows, original row untouched) pass. Suggested test fix: pick the plan by highest `version`
     (as the file's own `newestPlan` helper does), not by `updatedAt`.
  2. `f03-ux-a11y-offline.acceptance.test.tsx` › AC-F03-8: `f03-dom.tsx`'s `accessibleLabel`
     does `[ariaLabel, labelledByText, textContent].filter((part) => part.length > 0)` where
     `getAttribute('aria-label')` is `null` for any control without an explicit aria-label — it
     throws on Home's pending-review card anchors (rendered by `HomeReviewCards`, not an F03
     file). Suggested test fix: `(part) => (part ?? '').length > 0`, or default
     `ariaLabel ?? ''`.
- **Pre-existing flake (not F03, reproduced 1 in 4 web-project runs):**
  `apps/web/src/routes/SettingsPage.test.tsx` › "persists imperial units to the settings record"
  asserts `TEXT.saveSuccess` immediately after `waitFor(writes.length === 1)`; under load the
  status line can lag the adapter write. `SettingsPage.tsx` was not touched by F03.
- **Dependency / barrel note:** `@coach/coach-engine` is imported by `advice/context.ts`,
  `advice/engine.ts`, `advice/format.ts` (through its declared `exports`, no bridge). The planner's
  `diffPlans` is imported through the F02 relative bridge
  (`../../../../packages/planner/src/index`) because `@coach/planner` still has no `exports` map
  (`B-09-09`). No `packages/**` change.
- **New `globalThis.crypto` call site:** `advice/store.ts` (`newRecordId`, same pattern as
  `onboarding/store.ts`), for record ids — an inventory re-pin if a guard lists those files.
- `apps/web/src/advice/**` and `apps/web/src/dashboard/**` are new source files (inventory pins
  that count `apps/web/src` files need the addition).

## Files

- New: `apps/web/src/advice/{store,context,diff,format,engine}.ts`,
  `apps/web/src/advice/{context,engine,engine-failure,diff,format}.test.ts`,
  `apps/web/src/dashboard/{snapshot,useDashboard,fixtures}.ts`,
  `apps/web/src/dashboard/{HomeDashboard,TodaySection,LastActivitySection,AdviceCardsSection,AdjustmentsSection,DiffRows,AdviceScreen}.tsx`,
  `apps/web/src/dashboard/{HomeDashboard,AdviceScreen,engineError}.test.tsx`.
- Modified: `apps/web/src/routes/HomePage.tsx`, `apps/web/src/routes/AdvicePage.tsx`,
  `apps/web/src/routes/{HomePage,pages}.test.tsx`, `apps/web/src/ui/translation.ts`,
  `apps/web/src/ui/translation.test.ts`.

## Evidence (command matrix)

| Command | Result |
|---|---|
| `pnpm install --frozen-lockfile` | Lockfile up to date, `Already up to date` (exit 0) |
| `pnpm lint` | Pass, 0 problems (exit 0) |
| `pnpm typecheck` | 8 projects `Done` incl. `apps/web` (exit 0) |
| `env -u NODE_ENV pnpm test` | 158 files passed, **2916 tests** passed (exit 0) |
| `NODE_ENV=production pnpm test` | 158 files passed, **2916 tests** passed (exit 0) |
| `pnpm vitest run --project apps/web` | 70 files, 858 tests (one pre-existing `SettingsPage` flake in 1 of 4 runs; see above) |
| `pnpm format:check` | `All matched files use Prettier code style!` (exit 0) |
| `pnpm build` | 375 modules; `index-*.js` 880.44 kB (gzip 262.43 kB), `index-*.css` 11.07 kB (gzip 3.14 kB); PWA precache **8 entries / 1225.18 KiB** (was 1113.55 KiB at F02 — record only) |
| QA F03 acceptance (`pnpm vitest run --config tests/phase-09/vitest.config.ts f03-dashboard`) | 45/47 pass; 2 QA-test defects above |
| QA F03 `node --test tests/phase-09/f03-dashboard-home-advice/*.test.mjs` | 17/17 pass |
| QA `tests/phase-09/f01-app-foundation/*.test.mjs` | 18/19 (only the barrel-set re-pin above) |
| QA phase-09 suite (`--config tests/phase-09/vitest.config.ts`) | 142/146; the 4 failures = 2 F01 re-pins + 2 QA-test defects above |
