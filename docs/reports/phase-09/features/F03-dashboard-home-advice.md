# F03 — Dashboard: Home (today, last activity, advice cards, proposed adjustments) + Advice tab + engine integration

## Goal

Wire the pure engine (`@coach/coach-engine`) into the app: build the `EvaluateContext` from local
records, run `evaluate` (and persist advice and adjustment drafts), and give the user the two places
the review spec asks for — Home (today's session with target paces, the last activity, advice cards,
proposed adjustments with Accept/Reject and a diff view) and the rule-based **Advice** tab (every
rule advice with its plain-English `why`, plus Accept, Reject and Undo). No AI: every record is
`source: 'engine'` with a rule id.

## Spec References

- `COACH_APP_BUILD_PLAN_V2.md` Phase 9: Home (today's session with target paces, last activity, advice
  cards, proposed adjustments with Accept/Reject and a diff view); Phase 8 guardrails (context shape).
- `COACH_APP_REVIEW_SPEC.md` §7 Phase 7E: "On the Advice tab list rule advice with its 'why' and any
  proposed adjustments with Accept, Reject, and Undo."
- `COACH_APP_ROADMAP.md` §3 (adjustment pipeline from Addendum 11C non-AI: `Adjustment` record,
  `validateAdjustment`, `applyAdjustment` with diff, accept/reject, **undo**; `source: 'rule' | 'ai'`
  — only `'engine'` used in M1; every adjustment goes through one function), §4 (Advice tab replaces
  the Coach tab).
- `COACH_APP_AI_COACH_ADDENDUM.md` Phase 11C non-AI parts (applyAdjustment, past sessions frozen,
  next-14-day horizon) as realised by Phase 8 (`packages/coach-engine`, DR-97/DR-105).
- DR-110 (persistence, undo, dedup), DR-111 (pins).

## Requirements

- REQ-F03-1: `apps/web/src/advice/context.ts` builds the `EvaluateContext` from local records only:
  newest `FitnessProfile` + `Goal` from `profile`, `fitness: { baseline: selectBaselineVdot(profile, now),
  paces: trainingPaces(...) }`, the newest `Plan` from `plans`, `activities` of the last 12 weeks,
  `strength` (sessions + reviews + follow-ups) of the last 4 weeks, `runReviews` of the last 12 weeks,
  `recentAdvice` from the most recent stored `advice` records, `now` from `AppServices`. The `template`
  passed to the adjustment context is the built-in template when `plan.templateId` matches it and
  `null` otherwise (recorded assumption — no template is stored).
- REQ-F03-2: `apps/web/src/advice/engine.ts` exposes `runEngine(services, newActivity | null)` →
  calls `evaluate()`, maps `EngineAdvice` → `Advice` records (`source: 'engine'`, `ruleId`, severity,
  message, date, `plannedSessionId`, `activityId`) and `AdjustmentDraft` → `Adjustment` records
  (`status: 'proposed'`, `appliedAt: null`), and writes them through the adapter. **Dedup:** an advice
  record is skipped when one with the same `(ruleId, date, plannedSessionId, activityId)` exists; an
  adjustment is skipped when one with the same `(type, ruleId, targetWeekNo, targetSessionId, date)`
  exists in any status. `evaluate` throwing or returning malformed data shows the error line; nothing
  is written.
- REQ-F03-3: `runEngine` runs on the Home and Advice screens when their data loads (once per screen
  load, cancelled on unmount) and after an activity write is observed through `adapter.onChange`.
  No timer, no polling, no network, no clock beyond `AppServices.now()`.
- REQ-F03-4: **Accept** an adjustment: `applyAdjustment(plan, adjustment, adjustmentContext)` with the
  context of REQ-F03-1 plus `readiness: computeReadiness(context)` and `existingAdjustments` (stored
  adjustments). On success write the new plan as a new `plans` row (`version` + 1, previous row kept),
  set the adjustment `status: 'accepted'`, `appliedAt: now`. On `AdjustmentValidationError` (or any
  violation) the plan is untouched and every `violation.code` is shown as text (never a raw error
  dump, never a silent failure).
- REQ-F03-5: **Reject** sets `status: 'rejected'` and writes no plan. **Undo** (available for the most
  recent accepted adjustment that has not been undone) restores the plan from the previous `plans`
  row by writing it back as a new version, sets the adjustment back to `status: 'proposed'`,
  `appliedAt: null`, and shows the restored diff. The in-memory `AppliedAdjustment` from the same
  session is used when present; otherwise the previous plan row is the source.
- REQ-F03-6: **Home** (`/`) keeps its one `h1`, the health probe and the Phase 7 pending-review card,
  and adds: (a) **Today** — today's planned session(s) for the local date (`AppServices.timeZone`):
  title, kind, distance, each target pace with its label (via the formatters), or the honest "no
  session today" / "no plan yet" empty lines; (b) **Last activity** — date, distance, duration, avg
  HR, RPE if a review exists, and a link to `/activity/<id>`; (c) **Advice cards** — the most recent
  advice records (max 5) with severity word, message and `why` expanded; (d) **Proposed
  adjustments** — each proposed adjustment with type, human summary, reason, a **diff view**
  (before → after rows: week and session fields from `diffPlans` / the stored `AppliedAdjustment`
  diff, or a "no plan change" note for weight/set-only adjustments), and Accept / Reject (Undo when
  applicable). Every card has loading/error/empty states.
- REQ-F03-7: **Advice tab** (`/advice`, nav label "Advice") lists all stored advice records newest
  first, grouped by date, each with severity (text + icon, never color alone), message, the rule id
  and its plain-English `why` looked up in the `RULES` registry (`ruleId` → `RULES.find`), and the
  linked session/activity title when present. Below, the proposed/accepted/rejected adjustments with
  Accept / Reject / Undo and the diff. An empty state explains that advice appears after sessions and
  reviews are recorded.
- REQ-F03-8: No AI: no Coach tab, no AI card, no `source: 'ai'` record, no gateway URL, no AI
  network call; `FLAGS.ai_coach` stays `false` and is not used to reveal any AI surface. All new
  records are `source: 'engine'`.
- REQ-F03-9: All text from `translation.ts` (+ `REVIEW_TRANSLATION_EN` for review labels); 375 px;
  ≥ 44 px targets; keyboard operable; diff rows and severities never color-only; free text rendered
  as text.
- REQ-F03-10: Adjustments apply only to future sessions (the engine's guardrails enforce it); the UI
  never offers Accept for an adjustment that `validateAdjustment` rejects — it shows the violations
  instead (the Accept button is disabled with a text reason).

## Scope In

- `apps/web/src/advice/**` (context builder, engine runner, adjustment actions, formatting of
  adjustment summaries and diffs) and `apps/web/src/dashboard/**` (shared read components used by
  Home now and by F04).
- `apps/web/src/routes/HomePage.tsx`, `apps/web/src/routes/AdvicePage.tsx` (replace the F01 stub),
  additive entries in `apps/web/src/ui/translation.ts` and `apps/web/src/app/**`.

## Scope Out

- No Plan / Activity detail / Trends / Strength screens (F04); no review markers on Plan/Activity (F04);
  the Sunday weekly review card (F04).
- No AI, no LLM, no gateway, no `packages/agent`.
- No change to `packages/coach-engine` (its contract is frozen by Phase 8), no new dependency, no new
  storage collection.

## Interface Contract

```ts
// apps/web/src/advice/engine.ts
export function buildEvaluateContext(services: AppServices, loaded: LoadedRecords): EvaluateContext;
export function runEngine(services: AppServices, newActivity: Activity | null): Promise<EngineRun>;
export interface EngineRun { advice: Advice[]; adjustments: Adjustment[]; skipped: number }
export function acceptAdjustment(services: AppServices, adjustment: Adjustment): Promise<AdjustResult>;
export function rejectAdjustment(services: AppServices, adjustment: Adjustment): Promise<void>;
export function undoLastAccepted(services: AppServices): Promise<UndoResult>;
export type AdjustResult = { ok: true; diff: AdjustmentDiff } | { ok: false; violations: ValidationViolation[] };
```

- Stored `Advice` / `Adjustment` records validate with `adviceSchema` / `adjustmentSchema`.
- The diff shown is the `AppliedAdjustment.diff` for the current session and `diffPlans(previousPlan,
  currentPlan)` after a reload; a `strength_*` adjustment with no plan fields renders "no plan change
  (weights/sets only)" plus its params.
- `RULES` is read-only, from `@coach/coach-engine`; the UI never re-implements a rule message.

## Allowed Files

- `apps/web/src/advice/**`, `apps/web/src/dashboard/**`
- `apps/web/src/routes/HomePage.tsx`, `apps/web/src/routes/AdvicePage.tsx`
- `apps/web/src/app/**` (additive only), `apps/web/src/ui/translation.ts` (additive only),
  `apps/web/src/ui/index.ts` (additive only), `apps/web/src/ui/ChartFrame.tsx` (additive only)
- Colocated `*.test.ts(x)` next to any file above

## Acceptance Criteria

| Id | Criterion | Planned test |
|---|---|---|
| AC-F03-1 | Context is built from local records only with the exact `EvaluateContext` shape; `now`/timezone from `AppServices`; nothing recomputed | jsdom acceptance + source pin |
| AC-F03-2 | `runEngine` persists advice + adjustment drafts with `source: 'engine'` and rule ids; reruns are deduped; a throwing `evaluate` writes nothing and shows the error line | jsdom acceptance with a fixture |
| AC-F03-3 | Accept applies the plan through `applyAdjustment`, writes a new plan version, sets `accepted` + `appliedAt`; a violation leaves the plan untouched and shows every code | jsdom acceptance (accept + rejection paths) |
| AC-F03-4 | Reject sets `rejected` and writes no plan; Undo restores the previous plan byte-equal and returns the adjustment to `proposed` | jsdom acceptance (undo from memory and after reload) |
| AC-F03-5 | Home shows today's session with every target pace for the local date, the "no session today" and "no plan yet" states, and the last activity with its link | jsdom acceptance (date fixed through `AppServices`) |
| AC-F03-6 | Home advice cards (max 5) and proposed adjustments show severity as text, message, `why`, reason, diff rows and Accept/Reject; empty states when nothing exists | jsdom acceptance |
| AC-F03-7 | Advice tab lists advice newest first with message, rule id and the registry `why`; a `ruleId` missing from the registry renders the message without a crash; adjustments section has Accept/Reject/Undo + diff | jsdom acceptance |
| AC-F03-8 | `ai_coach` false, no AI surface, no `source: 'ai'` written, no network call other than `/api/health`, no gateway URL | source scan + DOM assertion |
| AC-F03-9 | Loading/error/empty states on Home and Advice; all text from the translation file; 375 px, 44 px, keyboard, non-color-only diff and severity | jsdom acceptance + source pins |
| AC-F03-10 | Accept is disabled with a text reason when `validateAdjustment` rejects; never a silent no-op | jsdom acceptance |
| AC-F03-11 | Existing Home behaviour preserved: one `h1`, health probe, Phase 7 pending-review card | jsdom acceptance + re-pinned guards |

## Required Test Coverage

- Happy path: engine run → advice + proposed adjustment → diff → Accept → plan version 2 → Undo.
- Boundaries: zero records (all empty states), one week of data, 12 weeks, an adjustment whose diff is
  empty (weight/set only), two adjustments in one week (second rejected with `weekly_limit` shown),
  unknown `ruleId`, advice older than the 12-week window.
- Invalid input: malformed stored record (ignored), a plan row that fails `planSchema` (error line,
  no crash), an adjustment with unknown params.
- Failure modes: adapter write failure on accept (plan not written, adjustment stays `proposed`),
  `applyAdjustment` throwing `AdjustmentValidationError`, `evaluate` throwing.
- Security/XSS: an advice message or adjustment reason containing markup renders as text.
- Offline / 375 px: no network; no fixed widths; targets ≥ 44 px.
- Privacy invariants: only `advice`, `adjustments`, `plans` written; no logging of record contents.

## Risks / Notes

- **Engine-context completeness:** missing profile/goal/plan means no engine run — the screens render
  their "finish onboarding first" empty state and write nothing (no partial context is passed).
- **Undo across reloads** relies on the previous `plans` row being kept; the dev report must state
  that no plan row is deleted on accept.
- Feasibility/VDOT for the context comes from `selectBaselineVdot` / `trainingPaces`; the UI must not
  recompute paces.
- Pin scope: Home and the nav set were already re-pinned in F01; F03 only touches the Home pins that
  assert the old placeholder copy (DR-111, pre-authorized, exact/stricter).
