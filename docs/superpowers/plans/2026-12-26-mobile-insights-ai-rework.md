# Mobile PWA, Plan Insights, Editing, and AI Notes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rework the M1 local-first Running Coach app into a mobile-first glassy orange/white PWA with Home session completion, actual-vs-expected averages, rolling expected race times, editable future plans, and owner-VPS AI note summaries.

**Architecture:** Rework in place in `apps/web` and existing packages. Pure insight functions live in `packages/fitness`; plan editing functions in `packages/planner`; AI snapshot/validation in `packages/agent`; minimal owner-hosted gateway in `services/coach-gateway`. Replace Phase 12–23 roadmap with Phases 12–17.

**Tech Stack:** React 19 + Vite + Tailwind v4 PWA, TypeScript strict, zod, Dexie/StorageAdapter, `@coach/shared`, `@coach/fitness`, `@coach/planner`, `@coach/coach-engine`, `@coach/agent`, Vitest/jsdom, Node HTTP gateway.

**Spec:** `docs/superpowers/specs/2026-12-26-mobile-insights-ai-rework-design.md`

## Global Constraints

- Reuse existing packages and local-first Dexie storage; no accounts/Drive/Calendar/Strava in this roadmap.
- Units: meters, seconds, seconds per km; format only in UI.
- Pure core functions: no I/O, no `Date.now()`, no unseeded randomness; pass `now`/seed.
- zod validates all external input; free text untrusted, rendered as text.
- AI: owner VPS only, Settings gateway URL + local-only key, opt-in preview, memory-only, no body logging; proposal-only, never makes training harder, never lowers readiness.
- Expected race times are display-only; planner paces change only through user-accepted rebaseline.
- Past-dated sessions frozen; today editable/completable; future editable. Manual edits preserved unless user confirms overwrite.
- Mobile-first 375 px, 44 px targets, keyboard/focus, contrast, offline PWA. Orange/white glass theme with dark/light and blur fallback.
- Each feature card targets **≤30m active work**. PM splits before starting if it cannot fit. Fast workflow: parallel QA test authoring, one guard re-pin pass at phase end, one fresh clone at phase end, no mutation unless safety-critical.
- No new dependency without PM decision record.

## Review Focus

- Partial/missing completion data (unmatched session, duplicate activity, edit after reload): must never lose data or double-link.
- Sparse/noisy/high-RPE sessions: expected times must show confidence/explanation and never false precision.
- Regenerate/rebaseline collision with today's session and manual edits: preserve edits, keep past frozen, diff shows overwrites.
- AI disabled/missing key/gateway down/invalid JSON/prompt injection: fallback rule advice; no silent plan/time change.
- Low-end mobile/offline/no-blur browser: readable contrast, 44 px targets, solid fallback surfaces, no network dependency.

---

## Phase 12 — Mobile Design Foundation

### Task 1: Design tokens + glass theme

**Files:**
- Create: `apps/web/src/ui/theme.ts`
- Create: `apps/web/src/ui/glass.css`
- Modify: `apps/web/src/index.css`
- Test: `apps/web/src/ui/theme.test.ts`, `apps/web/src/ui/theme-css.test.ts`

**Interfaces:**
- Produces: `GLASS_TOKENS` (frozen orange/white palette, dark palette, radii, blur, shadow, spacing); `glassThemeCss()` or static `glass.css`.

- [ ] Add failing tests asserting exact orange primary/white surface tokens, dark fallback tokens, 44px/touch spacing, blur fallback token, and no external font/URL.
- [ ] Run `pnpm vitest run apps/web/src/ui/theme.test.ts`; expected FAIL (module missing).
- [ ] Implement `theme.ts` frozen tokens and `glass.css` classes (`.glass-card`, `.glass-panel`, `@supports` blur fallback, safe-area vars); import in `index.css`.
- [ ] Run tests + `pnpm lint && pnpm typecheck`; commit `feat: add orange glass design tokens`.

### Task 2: Mobile PWA shell and navigation

**Files:**
- Modify: `apps/web/src/components/AppShell.tsx`, `apps/web/src/components/AppShell.test.tsx`
- Modify: `apps/web/src/pwa/pwaConfig.ts`, `apps/web/src/pwa/pwaConfig.test.ts`, `apps/web/index.html`
- Test: `apps/web/src/components/AppShell.mobile.test.tsx`

**Interfaces:**
- `AppShell` keeps 7 nav links and one `<main>`; adds mobile bottom/compact nav mode with safe-area padding; theme-color orange/white; no new route.

- [ ] Add tests: 375 px layout classes, 7 nav links unchanged, 44px min height, active state, safe-area classes, manifest/theme color, no external origin.
- [ ] Run tests; expected FAIL on missing mobile/token behavior.
- [ ] Update `AppShell.tsx` and `pwaConfig.ts`/`index.html` to mobile glass shell; keep existing semantics/pins.
- [ ] Run tests + builder; commit `feat: mobile pwa shell`.

### Task 3: Core glass components

**Files:**
- Create: `apps/web/src/ui/glass/GlassCard.tsx`, `GlassButton.tsx`, `GlassField.tsx`, `GlassSheet.tsx`, `GlassSegmented.tsx`, `GlassChip.tsx`, `GlassStates.tsx`, `index.ts`
- Test: colocated `*.test.tsx`

**Interfaces:**
- Exports `GlassCard`, `GlassButton` (`variant: primary|secondary|ghost`), `GlassField`, `GlassSheet` (`open`, `onClose`, title), `GlassSegmented`, `GlassChip`, `GlassStates` (`loading|error|empty`).

- [ ] Add tests for roles/labels, 44px button, keyboard Esc/Enter, focus trapping in sheet, status/alert text, glass class with fallback.
- [ ] Run tests; expected FAIL.
- [ ] Implement components over existing `ui/states.tsx`/`ChartFrame` patterns; no new deps.
- [ ] Run tests + lint/typecheck; commit `feat: add glass ui primitives`.

### Task 4: Apply theme to existing screens + responsive/a11y pass

**Files:**
- Modify: route/dashboard/review components under `apps/web/src/routes`, `apps/web/src/dashboard`, `apps/web/src/reviews`, `apps/web/src/onboarding`
- Test: `apps/web/src/ui/theme-adoption.test.tsx` + affected colocated tests

**Interfaces:**
- Existing screens use glass surfaces/tokens; no route or feature behavior changes.

- [ ] Add adoption test scanning primary surfaces use `glass-*`/tokens, no fixed width >320 px, 44px action targets, labels/contrast rows.
- [ ] Run test; expected FAIL on old classes.
- [ ] Apply theme classes to Home/Plan/Activity/Trends/Advice/Strength/Fitness/Settings/Onboarding/Reviews.
- [ ] Run affected tests + build; commit `feat: apply glass theme to screens`.

## Phase 13 — Home Daily Workflow

### Task 5: Today/next session card + Complete/Update entry

**Files:**
- Modify: `apps/web/src/dashboard/HomeDashboard.tsx`, `apps/web/src/dashboard/TodaySection.tsx` (or create `TodaySessionCard.tsx`)
- Test: `apps/web/src/dashboard/TodaySessionCard.test.tsx`

**Interfaces:**
- `TodaySessionCard` props `{ plan, activities, todayLocalDate, onComplete(sessionId), onEdit(sessionId) }`; shows next/today session, status, primary Complete/Update action. No writes.

- [ ] Add tests: today session, next session fallback, no-plan empty state, Complete label changes to Update after linked activity, 44px button.
- [ ] Run test; expected FAIL.
- [ ] Implement card and mount in Home dashboard using existing `matchActivities`.
- [ ] Run tests; commit `feat: home session completion entry`.

### Task 6: Inline completion sheet: activity + quick review

**Files:**
- Create: `apps/web/src/activity/completeSession.ts`, `apps/web/src/dashboard/CompleteSessionSheet.tsx`
- Modify: `apps/web/src/dashboard/HomeDashboard.tsx`, `apps/web/src/reviews/translation.ts` (additive)
- Test: `apps/web/src/activity/completeSession.test.ts`, `apps/web/src/dashboard/CompleteSessionSheet.test.tsx`

**Interfaces:**
- `CompleteSessionInput = { planId, plannedSessionId, weekNo, localDate, distanceKm, durationS, avgHr?: number|null, rpe: 1..10, feltStrength: 1..5, note?: string }`.
- `saveSessionCompletion(services, input): Promise<{ activity: Activity; review: RunReview }>` writes activity + quick `RunReview` in one operation after schema/duplicate validation.

- [ ] Add tests: prefill plan distance/date, required RPE/feltStrength, save writes one activity linked `plannedSessionId` + one run review, note control-stripped/rendered text, duplicate refuses write, no console/network.
- [ ] Run test; expected FAIL.
- [ ] Implement pure validation/build + sheet UI; use `activitySchema`, `runReviewSchema`, duplicate rules.
- [ ] Run tests; commit `feat: inline session completion`.

### Task 7: Edit/undo completion + duplicate/conflict handling

**Files:**
- Modify: `apps/web/src/activity/completeSession.ts`, `apps/web/src/dashboard/CompleteSessionSheet.tsx`
- Test: `apps/web/src/activity/completeSession.edit.test.ts`, `apps/web/src/dashboard/CompleteSessionSheet.edit.test.tsx`

**Interfaces:**
- `updateSessionCompletion(services, input): Promise<{ activity; review }>` updates existing activity/review ids; `undoSessionCompletion(services, activityId): Promise<void>` restores prior state/tombstone per design; duplicate conflict returns typed result.

- [ ] Add tests: edit same completion updates ids/updatedAt not duplicates; undo removes/tombstones created records; conflict message; reload sees updated values.
- [ ] Run tests; expected FAIL.
- [ ] Implement update/undo using adapter writes/deletes and existing review/activity ids.
- [ ] Run tests; commit `feat: edit and undo session completion`.

### Task 8: Home actual-vs-planned summary + upcoming sessions

**Files:**
- Create: `apps/web/src/dashboard/SessionActualSummary.tsx`, `apps/web/src/dashboard/UpcomingSessions.tsx`
- Modify: `apps/web/src/dashboard/HomeDashboard.tsx`
- Test: `apps/web/src/dashboard/SessionActualSummary.test.tsx`, `UpcomingSessions.test.tsx`

**Interfaces:**
- `SessionActualSummary` shows actual avg pace/time vs planned target and delta for completed linked sessions; `UpcomingSessions` lists next 3 future sessions with quick Edit action.

- [ ] Add tests: faster/slower/on-target deltas, unknown/no data hidden, upcoming order, past excluded, 375px.
- [ ] Run tests; expected FAIL.
- [ ] Implement components using `matchActivities` and activity/plan data.
- [ ] Run tests; commit `feat: home actual summary and upcoming sessions`.

## Phase 14 — Actual Averages + Expected Race Times

### Task 9: Pure actual averages and deltas

**Files:**
- Create: `packages/fitness/src/insights.ts`
- Modify: `packages/fitness/src/index.ts`
- Test: `packages/fitness/src/insights.actuals.test.ts`

**Interfaces:**
- `summarizeActuals(input: { plan; activities; runReviews; nowLocalDate }): { sessions: SessionActual[]; weeks: WeekActual[]; planAvg: PlanActual | null }`; structural types only, pure/deterministic.

- [ ] Add tests for one completed session delta, average per week/plan, ignored uncompleted/unmatched/future, faster/slower status, no data → null.
- [ ] Run test; expected FAIL.
- [ ] Implement pure functions and barrel exports; no I/O/clock/random.
- [ ] Run tests + typecheck; commit `feat: actual session averages`.

### Task 10: Expected race-times engine

**Files:**
- Modify: `packages/fitness/src/insights.ts`, `packages/fitness/src/index.ts`
- Test: `packages/fitness/src/insights.expected.test.ts`

**Interfaces:**
- `estimateRaceTimes(input: { currentVdot; baselineVdot?; results; actualSummaries; runReviews; strengthReviews }): { vdotEstimate; confidence: 'low'|'medium'|'high'; reasons: string[]; times: { distanceM: 5000|10000|21097.5|42195; timeS: number }[] }`.

- [ ] Add tests: no sessions → baseline predictions; faster sessions move times faster with confidence/explanation; slower sessions allowed; high RPE/low feltStrength dampens faster contribution; seeded 10,000-case invariants.
- [ ] Run test; expected FAIL.
- [ ] Implement weighted rolling estimate + existing `equivalentTime`; display-only (no planner mutation).
- [ ] Run tests + typecheck; commit `feat: expected race times engine`.

### Task 11: Race anchors, decay window, fatigue damping

**Files:**
- Modify: `packages/fitness/src/insights.ts`, `packages/fitness/src/insights.expected.test.ts`
- Test: `packages/fitness/src/insights.anchors.test.ts`

**Interfaces:**
- Config constants for rolling window, weights by session kind, fatigue damping, race anchor precedence; exported `INSIGHTS_CONFIG` maybe via config file.

- [ ] Add tests: recent race/time-trial anchors override rolling; old sessions decay out; future/unmatched ignored; low strength/high RPE dampens up-adjustment; no NaN/Infinity.
- [ ] Run tests; expected FAIL.
- [ ] Implement thresholds in one frozen config; keep pure.
- [ ] Run tests; commit `feat: expected times anchors and damping`.

### Task 12: Home/Trends expected-times UI

**Files:**
- Create: `apps/web/src/dashboard/ExpectedTimesCard.tsx`
- Modify: `apps/web/src/dashboard/HomeDashboard.tsx`, `apps/web/src/dashboard/TrendsScreen.tsx`, `apps/web/src/ui/translation.ts` (additive)
- Test: `apps/web/src/dashboard/ExpectedTimesCard.test.tsx`

**Interfaces:**
- `ExpectedTimesCard` props `{ estimate, actualAvg }`; shows 5K/10K/half/marathon, confidence label, explanation lines, current actual avg; no data → honest empty.

- [ ] Add tests: renders expected times, confidence, reasons, actual avg, no-data/loading/error, table text accessible, 375px.
- [ ] Run tests; expected FAIL.
- [ ] Implement card and mount on Home + Trends; pass computed estimate from pure module.
- [ ] Run tests; commit `feat: expected times card`.

## Phase 15 — Plan Editing + Regeneration

### Task 13: Future session editor

**Files:**
- Modify: `packages/shared/src/domain/plan.ts` (additive optional `editedSessionIds` if needed after design review), `packages/planner/src/edit-plan.ts` (new), `packages/planner/src/index.ts`
- Create: `apps/web/src/dashboard/PlanEditorSheet.tsx`
- Test: `packages/planner/src/edit-plan.test.ts`, `apps/web/src/dashboard/PlanEditorSheet.test.tsx`

**Interfaces:**
- `canEditSession(session, todayLocalDate): boolean` (past false; today/future true).
- `updatePlannedSession(plan, input: { weekNo; sessionId; patch }): { plan: Plan; diff: PlanDiff }` validates schema/guardrails, marks manual edit.

- [ ] Add tests: edit future date/kind/distance/target saves + marks edit; past session rejected; race date/volume guardrail; diff.
- [ ] Run tests; expected FAIL.
- [ ] Implement pure edit function, optional schema marker, and editor sheet from Plan/Home.
- [ ] Run tests; commit `feat: edit future planned session`.

### Task 14: Move/add/delete future session

**Files:**
- Modify: `packages/planner/src/edit-plan.ts`, `packages/planner/src/index.ts`, `apps/web/src/dashboard/PlanEditorSheet.tsx`
- Test: `packages/planner/src/edit-plan.move.test.ts`, `apps/web/src/dashboard/PlanEditorSheet.move.test.tsx`

**Interfaces:**
- `movePlannedSession(plan, { weekNo, sessionId, toWeekNo?, toDate? }): { plan; diff }`; `addPlannedSession(plan, { weekNo, session }): { plan; diff }`; `deletePlannedSession(plan, { weekNo, sessionId }): { plan; diff }`.

- [ ] Add tests: move future/reject past; add valid session/reject duplicate id; delete future/reject past; guardrails; manual marks/diff.
- [ ] Run tests; expected FAIL.
- [ ] Implement pure operations + UI actions.
- [ ] Run tests; commit `feat: move add delete future sessions`.

### Task 15: Regenerate remaining weeks with diff/apply/undo

**Files:**
- Modify: `packages/planner/src/edit-plan.ts`, `packages/planner/src/index.ts`, `apps/web/src/dashboard/PlanEditorSheet.tsx`, `apps/web/src/dashboard/PlanView.tsx`
- Test: `packages/planner/src/edit-plan.regenerate.test.ts`, `apps/web/src/dashboard/PlanView.regenerate.test.tsx`

**Interfaces:**
- `regenerateRemainingWeeks(plan, input: { template; profile; goal; vdotInfo; nowLocalDate }): { preview: Plan; diff: PlanDiff }`; `applyPlanEdit(plan, preview): Plan`; `undoPlanEdit(previous: Plan): Plan` maybe plan versions handled by caller.

- [ ] Add tests: regeneration starts after today; past frozen; manual edits preserved or overwrite confirmation; diff preview/apply/cancel/undo.
- [ ] Run tests; expected FAIL.
- [ ] Implement pure regenerate + UI preview/apply/cancel/undo.
- [ ] Run tests; commit `feat: regenerate remaining weeks`.

### Task 16: Rebaseline integration with manual-edit preservation

**Files:**
- Modify: `packages/planner/src/rebaseline.ts`, `apps/web/src/fitness/service.ts`, `apps/web/src/fitness/FitnessScreen.tsx`
- Test: `packages/planner/src/rebaseline.manual.test.ts`, `apps/web/src/fitness/FitnessScreen.manual.test.tsx`

**Interfaces:**
- `rebaselinePlan` keeps accepted manual edits where compatible; returns diff/overwrite info; UI preview/apply/cancel/undo.

- [ ] Add tests: rebaseline preserves manual targets/added sessions, shows conflicts, past frozen, undo restores previous.
- [ ] Run tests; expected FAIL.
- [ ] Implement preservation/diff UI in Fitness screen.
- [ ] Run tests; commit `feat: rebaseline preserves manual edits`.

## Phase 16 — AI Notes on Owner VPS

### Task 17: AI notes snapshot + output schema/validation

**Files:**
- Create: `packages/agent/src/notes.ts`, `packages/agent/src/notes.test.ts`
- Modify: `packages/agent/src/index.ts`
- Test: `packages/agent/src/notes.validation.test.ts`

**Interfaces:**
- `buildNotesSnapshot(input): AiNotesSnapshot` (compact notes/actuals/expected/readiness/alerts, no raw files); `aiNotesOutputSchema` zod strict; `validateNotesOutput(output, context)` rejects unsafe/harder/out-of-bounds, clamps readiness floor, returns proposals only.

- [ ] Add tests: snapshot deterministic/compact/truncates notes/untrusted text; schema valid/invalid; rejects harder training/unknown fields/out-of-bounds/injection; never changes expected time.
- [ ] Run tests; expected FAIL.
- [ ] Implement pure builder/schema/validator; no I/O/network.
- [ ] Run tests; commit `feat: ai notes snapshot and validation`.

### Task 18: AI client + Settings toggle/URL/key + opt-in/fallback

**Files:**
- Create: `apps/web/src/ai/settings.ts`, `apps/web/src/ai/notesClient.ts`, `apps/web/src/ai/AiNotesButton.tsx`
- Modify: `apps/web/src/routes/SettingsPage.tsx`, `apps/web/src/ui/translation.ts` (additive)
- Test: `apps/web/src/ai/settings.test.ts`, `apps/web/src/ai/notesClient.test.ts`, `apps/web/src/routes/SettingsPage.ai.test.tsx`

**Interfaces:**
- `AiSettings = { enabled: boolean; gatewayUrl: string; gatewayKey: string }` stored locally, defaults disabled; `requestNotesSummary(settings, snapshot): Promise<AiNotesResult>` sends gateway key header, timeout/abort, validates output; typed failure falls back to rule advice.

- [ ] Add tests: default off; key stored locally not in Drive/export; missing key/disabled no network; preview exact snapshot before first send; timeout/401/429/invalid JSON fallback; no console/body logging.
- [ ] Run tests; expected FAIL.
- [ ] Implement settings/client/button and Settings section.
- [ ] Run tests; commit `feat: ai notes client and settings`.

### Task 19: VPS gateway key-auth contract (mock-first)

**Files:**
- Create: `services/coach-gateway/package.json` (or plain Node ESM files if no package), `services/coach-gateway/src/server.js`/`.ts`, `services/coach-gateway/src/auth.js`, `services/coach-gateway/README.md`
- Test: `services/coach-gateway/test/*.test.mjs` (or tests/phase-16)

**Interfaces:**
- Endpoints `POST /v1/coach/notes` (JSON snapshot + `Authorization: Bearer <gateway-key>`), `GET /healthz`; 401 wrong/missing, 413 body limit, queue/rate limits, timeout; mock model returns schema-valid notes result; no logging of bodies/notes.

- [ ] Add tests: wrong/missing key 401; valid key 200/mocked; oversized 413; rate limit 429; timeout failed; marker-scan logs/disk contain no snapshot text.
- [ ] Run tests; expected FAIL.
- [ ] Implement minimal Node gateway and mock model adapter; no external service.
- [ ] Run tests; commit `feat: owner vps notes gateway`.

### Task 20: Note summary + impact UI card with accept/reject

**Files:**
- Create: `apps/web/src/dashboard/AiNotesCard.tsx`
- Modify: `apps/web/src/dashboard/HomeDashboard.tsx`, `apps/web/src/dashboard/AdviceScreen.tsx`, `apps/web/src/ui/translation.ts`
- Test: `apps/web/src/dashboard/AiNotesCard.test.tsx`

**Interfaces:**
- `AiNotesCard` displays summary, impact assessment, flags, proposed plan changes with Accept/Reject; accepting only creates existing plan proposal/diff; expected-time impact informational.

- [ ] Add tests: summary/impact/flags render, accept creates proposal via `proposeAdjustment`/existing pipeline, reject dismisses, unsafe output already filtered, disabled/loading/error fallback, no auto-apply.
- [ ] Run tests; expected FAIL.
- [ ] Implement card and integrate with Home/Advice data.
- [ ] Run tests; commit `feat: ai notes card with plan proposals`.

### Task 21: Gateway model serving config + privacy/no-log tests

**Files:**
- Create/modify: `services/coach-gateway/src/modelClient.js`, `docs/COACH_SERVER.md`, `scripts/benchmark-notes.*` (owner-run docs)
- Test: `services/coach-gateway/test/modelClient.test.mjs`, `services/coach-gateway/test/logging.test.mjs`

**Interfaces:**
- Model call to local llama.cpp/Ollama-compatible HTTP endpoint configured by env; constrained JSON; temp low; fixed seed; no body logging; retention 10 min; kill switch env flag.

- [ ] Add tests: model request/response mapping, timeout/retry failure shape, kill switch, memory purge, logs/disk contain unique markers never present.
- [ ] Run tests; expected FAIL.
- [ ] Implement model client/config and owner docs/benchmark script; no paid service.
- [ ] Run tests; commit `feat: gateway model client and privacy guards`.

### Task 22: AI eval scenarios + shadow-mode gate docs

**Files:**
- Create: `packages/agent/evals/notes-scenarios.ts`, `packages/agent/evals/run.ts`, `docs/AI_COACH_EVAL.md`
- Test: `packages/agent/evals/notes-scenarios.test.ts`

**Interfaces:**
- ≥20 scenario snapshots including fast/slow sessions, high RPE/low strength, pain, stale fitness, missing data, prompt injection; expected qualitative outcomes; runner reports valid JSON/unsafe-after-guardrails/direction-correct/latency fields.

- [ ] Add deterministic tests for scenario shape/expected outcomes and guardrail safety; eval runner mock.
- [ ] Run tests; expected FAIL on missing scenarios.
- [ ] Implement scenarios/runner/docs; owner-run real VPS evaluation documented.
- [ ] Run tests; commit `feat: ai notes eval harness`.

## Phase 17 — PWA Hardening + Release

### Task 23: Offline/install/responsive/a11y sweep

**Files:**
- Modify: `apps/web/src/pwa/**`, `apps/web/src/components/**`, `apps/web/vite.config.ts` if needed
- Test: `tests/phase-17/pwa-mobile-scenarios.test.ts` (or colocated `apps/web/src/pwa/*.test.ts`)

**Interfaces:**
- PWA manifest/theme/offline shell verified; no network needed for Home/Plan/Trends/AI-disabled; 375/44/contrast/focus checks.

- [ ] Add tests for manifest/install/theme colors, offline routes, 375px, 44px, no external origins, no blur fallback issues.
- [ ] Run tests; expected FAIL on missing offline styles/cache entries.
- [ ] Fix PWA/routes/styles; keep service worker rules.
- [ ] Run tests; commit `feat: pwa mobile hardening`.

### Task 24: Data migration/export-import compatibility

**Files:**
- Modify: `packages/storage/src/*` if schema marker/version changes; `apps/web/src/activity/*`, `apps/web/src/ai/settings.ts`
- Test: `tests/phase-17/export-import-new-fields.test.ts` (or storage tests)

**Interfaces:**
- Export/import preserves edited-session markers, quick review/activity links, AI settings local-only (not exported/Drive), all 14 collections round-trip.

- [ ] Add tests: new fields round-trip deep-equal; AI key excluded from export/Drive; corrupt import rejects; old data migrates.
- [ ] Run tests; expected FAIL on missing field handling.
- [ ] Implement compatibility/migration changes.
- [ ] Run tests; commit `feat: export import compatibility`.

### Task 25: Regression, guard consolidation, fresh clone, release report

**Files:**
- Create: `docs/reports/rework-phase-17/release-report.md` (or per workflow phase reports)
- Modify: guard pin files only as authorized; no production feature changes.

**Interfaces:**
- One cross-phase guard re-pin pass; one fresh clone; full regression all suites; report open owner actions.

- [ ] Run all suites from clean clone; record failures.
- [ ] Apply only pre-authorized exact/stricter guard pins; rerun.
- [ ] Commit final docs and report; stop for owner review (do not tag release without approval).

## Self-Review Notes

- Spec coverage: all design sections mapped (theme, Home, actuals/expected, editing/regenerate/rebaseline, AI gateway/notes, PWA hardening).
- Step scan: each task has test-first, implementation, verification, commit.
- Type consistency: `estimateRaceTimes` display-only; `saveSessionCompletion` links `plannedSessionId`; manual edits marked; AI `proposedPlanChanges` routed through existing proposal pipeline.
- Review Focus pinned in Tasks 6, 7, 10, 15, 17-20, 23-24.
