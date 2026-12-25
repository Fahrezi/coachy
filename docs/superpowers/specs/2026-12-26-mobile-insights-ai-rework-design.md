# Mobile PWA, Plan Insights, Editing, and AI Notes — Design

Date: 2026-12-26
Status: Draft for owner approval
Supersedes: Phase 12–23 roadmap (M2 accounts/cloud and old M3 AI plan)

## Intent

After the M1 local-first MVP, rework the roadmap into a mobile-first Running Coach app that the owner actually uses every day:

1. Log or update a planned session from Home as soon as it is done.
2. See actual average pace/time vs the plan on each session/week/plan.
3. See updated expected 5K, 10K, half-marathon, and marathon times from completed sessions plus VDOT.
4. Edit future training sessions and regenerate/rebaseline the remaining plan.
5. Have AI summarize completed-session notes and flag whether they should change the plan or expected times.
6. Ship a modern glassy orange-and-white PWA that feels native on a phone.

The M1 local-first architecture stays. Accounts, Drive sync, Calendar sync, Strava, the old deployment phase, and old M3 AI roadmap are removed from this roadmap.

## Goals

- Mobile-first at 375 px; usable one-handed; PWA installable and offline.
- Home is the daily action screen: mark complete, edit actual data, see next session and current trends.
- Actual-vs-planned data is first-class: average actual time/pace per session, week, and plan.
- Expected race times update from actual completed sessions and VDOT, with confidence and explanation.
- User can edit future sessions, add/move/delete them, regenerate future weeks, and rebaseline.
- AI runs on the owner's VPS, opt-in, summarizes notes, proposes impact; user accepts/rejects; rule engine remains fallback.
- Modern glassy design system with orange/white primary palette, dark/light support.
- Features ordered easiest → hardest by cost.
- Every feature card targets **≤30 minutes of active agent work** (build + QA + gate combined). PM splits a card before starting if it cannot fit.

## Non-Goals

- Accounts, Google login, Drive sync, Google Calendar sync, Strava.
- Multi-user sharing, public templates, social features.
- AI auto-applying changes or making training harder.
- Medical diagnosis or injury treatment.
- Replacing the deterministic plan/rule engine with the LLM.
- New paid services for the owner.

## Anti-Goals (would make this a failure)

- AI output silently changes plan or expected times.
- Actual session data is lost or mismatched when updating a completed session.
- Past sessions change during edit/regenerate/rebaseline.
- PWA works only on desktop or requires network to view plan/history.
- Expected times show false precision from one noisy run.
- Feature cards routinely blow past 30 minutes because scope was too large.

## Constraints

- Reuse M1 packages: `@coach/shared`, `@coach/fitness`, `@coach/planner`, `@coach/coach-engine`, `@coach/agent`, `@coach/storage`.
- Units: meters, seconds, seconds per km; format only in UI.
- Pure core functions for fitness/planner/engine/insights: no I/O, no `Date.now()`, no unseeded randomness.
- All external input validated with zod; free text untrusted/rendered as text.
- Local data in Dexie stays source of truth; FileExport remains.
- AI: owner-hosted VPS, opt-in snapshot preview, memory-only processing, no request/body logging, no storage of snapshots.
- AI may only propose adjustments; deterministic guardrails validate; never make training harder.
- PWA/offline must not depend on AI.
- Existing review/strength logs, rule engine R01–R22, demo data, `.ics` export remain.
- Feature cards use fast workflow: parallel QA test authoring, one guard re-pin pass at phase end, one fresh clone at phase end, no mutation tests unless safety-critical.

## Resolved Owner Decisions

1. **AI gateway auth (no accounts):** owner configures the gateway URL + secret key in local Settings. The browser stores the key locally only and sends it to the gateway; the gateway verifies it, rate-limits, and rejects missing/wrong keys. No Worker token route; no accounts.
2. **Home Complete/Update flow:** one sheet saves the actual activity plus a quick review (`rpe`, `feltStrength`, `note`) in one step, with an optional link/expansion to the full existing review details. Existing full review data stays compatible.
3. **Expected race times are display-only:** expected 5K/10K/half/marathon blend current race/time-trial anchor + rolling completed-session estimate, can move faster or slower, and never change planner paces automatically. Planner VDOT/paces change only through the existing user-accepted rebaseline flow.
4. **AI impact accepts as plan proposals only:** AI may create whitelisted plan adjustment proposals the user accepts/rejects; expected-time impact is informational and always recalculated by the deterministic engine, never written by the AI.
5. **Past/future boundary (builder call):** past-dated sessions are frozen; today's session may be completed/updated, and future-dated sessions may be edited/regenerated. Regeneration starts after today, not at week boundary.
6. **Manual edits (builder call):** manual session/week edits are marked and preserved through regenerate/rebaseline unless the user explicitly confirms overwrite; diff preview shows any overwrite. Undo restores the previous plan version.
7. **AI switch/config (builder call):** runtime Settings toggle, gateway URL, and local-only gateway key; default off. `FLAGS.ai_coach` remains the build-time guard, but the owner build enables AI through Settings. No AI code runs until enabled.
8. **VPS/deploy:** model choice/benchmark and real VPS deploy remain owner actions; existing owner-run deploy scripts/docs remain, not a new roadmap phase. The app still builds as a static PWA.

## Approaches Considered

### A. Rework in place (chosen)

Extend `apps/web` and existing packages. Add a small pure insights layer for actual-vs-expected and expected race times. Extend plan editor around existing planner. Add VPS AI gateway/client following existing AI addendum patterns.

- Pros: fastest, reuses M1 storage/planner/engine/reviews/demo/tests; no duplicate app.
- Cons: existing UI/tests/guard pins will change, requiring careful guard re-pins.
- Picked because it preserves the working local-first MVP.

### B. New mobile frontend app

Build a clean separate mobile PWA frontend reusing packages.

- Pros: cleaner visual reset.
- Cons: duplicates routes, storage wiring, review UI, tests, and guard surfaces; slower.

### C. Backend-first service

Move plan/notes/AI logic to a new server service.

- Pros: central control.
- Cons: breaks local-first simplicity, requeues accounts/cloud stack that owner rejected.

## Product Design

### 1. Visual system — mobile PWA, glassy orange/white

- Mobile-first layout with bottom navigation or compact header nav; all primary actions reachable one-handed.
- Orange primary (`#f97316`-family) on white/light surfaces; warm neutral text; dark mode uses deep charcoal + amber/orange glass.
- Glassy surfaces: translucent panels, subtle border, blur/backdrop where supported; fallback solid surfaces when blur unsupported.
- Design tokens in one place: color, radii, blur, spacing, shadows, typography.
- Components: glass Card, Button, Field, Sheet/Modal, Segmented control, Status chip, ChartFrame, empty/loading/error states.
- Keep 44 px tap targets, keyboard focus, contrast, labels not color-only.
- Apply consistently to Home, Plan, Activity, Trends, Advice, Strength, Fitness, Settings, Onboarding, Reviews.
- PWA: installable, offline shell, safe-area insets, splash/theme colors orange/white.

### 2. Home — daily plan control center

Home shows:

1. Today/next planned session card: kind, distance, target pace, status.
2. Primary action: **Complete / Update** planned session.
3. Inline completion sheet:
   - actual date/time, distance, duration, avg HR, RPE, feltStrength, note (prefill planned values where sensible).
   - save creates/updates the activity and the quick run review in one step, linking `plannedSessionId`.
   - optional link/expansion opens the full existing review details for pain/challenges/tank/sleep.
   - duplicate/conflict handling reuses existing import duplicate rules.
   - user can edit the saved completion later; past planned sessions unaffected.
4. Actual vs expected summary: actual average pace/time vs planned target, delta, status word.
5. Rolling expected race times card (5K/10K/half/marathon) with confidence.
6. Recent notes/AI summary card (when AI enabled).
7. Next few upcoming sessions with quick edit entry.

Home remains usable with no plan/no activity/error/loading states.

### 3. Actual averages and expected race times

Pure insight layer (likely `packages/fitness` or a focused `insights` module; planner decides package placement during plan):

**Per-session actuals**

- For each completed planned session: actual distance/time/pace from linked activity; planned distance/target pace; delta seconds/km and percent.
- Average actual time/pace per plan week and whole plan; count of completed vs planned.
- Status: faster/on-target/slower/unknown; only completed sessions with valid distance/time count.

**Expected race times**

- Inputs: race/time-trial results (strong evidence), completed planned sessions (actual vs planned pace adjusted by session kind), RPE/feltStrength/leg soreness (fatigue adjustment), current VDOT/paces.
- Race/time trial results replace/anchor VDOT as today.
- Normal sessions contribute a weighted rolling VDOT estimate: quality/long/easy weighted by data reliability; high RPE or low feltStrength dampens upward/faster contribution rather than rewarding overreaching.
- Expected times: 5K, 10K, half, marathon via existing `equivalentTime`, with confidence label (`low|medium|high`) and explanation lines.
- Display-only: expected times blend current race/test anchor + rolling completed-session estimate, may move faster or slower, and never change planner paces automatically. Planner paces change only through user-accepted rebaseline.
- No completed data → fall back to current baseline VDOT predictions.
- Stale/old sessions decay out of rolling window; never use future/unmatched activities.
- Show current actual avg pace/time alongside expected times so user sees why they moved.
- Deterministic, unit-tested, seeded property tests; no false precision beyond seconds/minutes displayed.

### 4. Plan editing

- Past-dated sessions are frozen; today's session may be completed/updated; future-dated sessions may be edited.
- Edit future session: date, kind/slot, distance, targets/pace token, strength template if strength session.
- Move session date; add session; delete session; all validated through shared schemas.
- Guardrails: never move race date; respect weekly volume increase cap unless explicit allowed flag; pain/readiness blocks remain.
- **Regenerate remaining weeks**: uses current profile/goal/vdot/plan state; starts after today; preview diff before applying; user accepts/cancels; undo previous version.
- **Manual edits win by default**: edited sessions/weeks are marked; regenerate/rebaseline preserves them unless the user explicitly confirms overwrite; the diff shows overwrites.
- **Rebaseline**: existing `rebaselinePlan` flow with diff preview/apply/cancel; preserves manual edits per above.
- Plan version history retained locally for undo.

### 5. AI notes (owner-hosted VPS)

- Opt-in; first use shows preview of exact snapshot sent.
- Owner VPS gateway protected by a secret gateway key entered in local Settings (not stored in Drive or repo); gateway verifies key, rate-limits, rejects wrong/missing keys; no accounts/Worker token route.
- Runtime Settings: AI enabled toggle, gateway URL, local-only key, default off. `FLAGS.ai_coach` remains the build-time guard; owner enables through Settings.
- Browser sends compact snapshot to owner VPS/gateway, async job/poll, memory-only retention, no body logging.
- Input snapshot includes: plan summary, recent completed sessions, notes, actual-vs-expected metrics, expected times, readiness, rule-engine alerts; no raw files, no full history.
- AI returns structured JSON validated by zod:
  - `noteSummary` (short bullet summary of recent notes),
  - `impactAssessment`: affects plan, affects expected time, or no change, with reasoning using snapshot numbers,
  - `proposedPlanChanges` only from existing whitelist/guardrails (user accepts/rejects); accepting creates a plan adjustment proposal, expected-time impact is informational/engine-recalculated,
  - `flags` (pain, fatigue, data conflict, goal concern).
- Trigger: after session completion and weekly summary; user can also request on demand. Daily call limit/cache by snapshot hash.
- AI cannot lower readiness, cannot make training harder, cannot override pain; rule-engine advice always shown as fallback.
- AI never computes expected times; it reads engine numbers and explains/flags.
- No AI UI if disabled; PWA offline works without AI.

## New Roadmap

Replaces Phase 12–23. Ordered easiest → hardest, each feature card ≤30m active work. Phases are review gates; features within a phase run sequentially or parallel only with disjoint files.

### Phase 12 — Mobile design foundation (easy)

1. Design tokens + glass theme (orange/white, dark/light) — 30m
2. Mobile PWA shell/navigation + safe areas/install/theme — 30m
3. Core glass components (Card, Button, Field, Sheet, Segmented, Chip, states) — 30m
4. Apply design system to existing screens + responsive/a11y pass — 30m

### Phase 13 — Home daily workflow (easy-medium)

1. Today/next session card + Complete/Update entry — 30m
2. Inline completion sheet: actual fields + quick review + save/link session — 30m
3. Edit/undo completion + duplicate/conflict handling — 30m
4. Home actual-vs-planned session summary + next sessions list — 30m

### Phase 14 — Actual averages + expected race times (medium)

1. Pure per-session/week/plan actual averages + deltas — 30m
2. Expected times engine: completed sessions + VDOT + confidence/explanation — 30m
3. Race/time-trial anchors, decay window, RPE/strength damping — 30m
4. Home/Trends expected-times card + actual-vs-expected UI + no-data states — 30m

### Phase 15 — Plan editing + regeneration (medium-hard)

1. Future session editor (date/kind/distance/targets) — 30m
2. Move/add/delete session with validation/guardrails — 30m
3. Regenerate remaining weeks + diff preview/apply/undo — 30m
4. Rebaseline integration with manual-edit preservation — 30m

### Phase 16 — AI notes on owner VPS (hard)

1. AI snapshot builder for notes/actuals/expected/readiness + zod output — 30m
2. AI client + Settings toggle/URL/key, opt-in/preview/cache/fallback states — 30m
3. VPS gateway service + gateway-key auth contract/mock-first — 30m
4. Note summary + impact assessment UI card with accept/reject — 30m
5. Gateway model serving config + privacy/no-log tests — 30m
6. Eval scenarios + shadow-mode gate docs — 30m

### Phase 17 — PWA hardening + release (medium)

1. Offline/install/responsive/a11y sweep — 30m
2. Data migration/export-import compatibility — 30m
3. Regression, guard consolidation, fresh clone, release report — 30m

## Timebox and Workflow Rules

- Each feature card is sized so PM plan + developer + QA + gate target ≤30m active work.
- PM splits any card that cannot fit before work starts; no hidden scope.
- Active time logged per agent/checkpoint; overrun recorded, not hidden.
- QA caps per feature: 50 Vitest, 15 node guard files; no mutation unless safety-critical; no per-feature fresh clone; one phase-end guard re-pin pass.
- Owner approves each phase before next starts.
- Phase 11/M1 remains the baseline; new work starts after M1 approval/merge.

## Testing and Acceptance

- Unit/property tests for actual averages and expected-times engine with deterministic fixtures/seeded random cases; expected times are display-only and can move slower.
- CRUD/matching tests for Home completion/update/undo, past sessions unchanged.
- Plan editor tests for future-only edits, guardrails, regeneration diff/apply/undo.
- Expected-times confidence/explanation/no-data/stale cases.
- AI snapshot/validation/guardrail/fallback/opt-in/privacy tests; AI disabled path works.
- 375 px, 44 px, keyboard, contrast, offline/PWA install checks.
- Regression: M1 suites + new phase suites; one fresh clone at phase end.
- Manual owner checks: phone-installed PWA, real session update, Google/Apple calendar `.ics`, real VPS AI eval/shadow mode.

## What Is Left to the Builder/Plan

- Exact file-level contracts and feature cards for each phase.
- Package placement of insight logic (fitness vs coach-engine vs new module).
- Exact visual tokens/glass blur fallback values.
- VPS gateway deployment specifics and model choice after benchmark.
- Final per-feature 30m active-time cards and phase owner gates.
