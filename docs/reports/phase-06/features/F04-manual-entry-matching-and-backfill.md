# F04 — Manual entry, planned-session matching (done/partial/missed) and backfill

## Goal

Close the loop: the owner can type in a run (date/time, distance, duration, avg HR, RPE 1–10, pain flag,
notes) instead of uploading a file, every activity is matched to the planned session on the **same local
date** (`>= 70 %` of planned distance = `done`, `30–70 %` = `partial`), past planned runs with no activity
show as `missed` on app open, and activities dated before the app or the plan existed (backfill) are
accepted and match as soon as a plan covers that date.

## Spec References

- `COACH_APP_BUILD_PLAN_V2.md` Phase 7 prompt: manual entry form (date/time, distance, duration, avg HR,
  RPE 1–10, pain flag, notes); "Match each activity to the planned session on the same local date
  (distance >= 70 % of plan = done, 30–70 % = partial). Mark past planned runs with no activity as
  'missed' on app open."
- `COACH_APP_ROADMAP.md` row 6 + Backfill note (line 120): activities dated before the app existed may
  be added later and matched to the plan.
- Phase 2 `Plan`/`PlannedSession` schema comment: session status is **derived, never stored**; `date` is
  a local date, so same-local-date matching needs no timezone conversion.
- `AGENTS.md`: units in meters/seconds (format in UI only); free text truncated/stripped/rendered as
  text; no health data in logs; UI must stay offline.
- Phase 06 `plan.md` §Interface Contracts; **DR-75** (thresholds/short-run/backfill defaults),
  **DR-76** (caps, guard re-pins).

## Requirements

- REQ-F04-1: `ManualEntryForm` exposes exactly: local date + time (interpreted in `timeZone`),
  distance (km in the UI), duration (`mm:ss`/`h:mm:ss`), avg HR (optional), RPE 1–10 (optional),
  pain flag, notes (≤ 200 characters). Required: date/time, distance, duration. Values are validated
  with `activityDraftSchema`; an invalid field blocks save and reports that field (fail closed — a
  too-long note is rejected, never silently truncated).
- REQ-F04-2: A manual save writes **one** activity with `source: 'manual'`, `fileSha256: null`, `laps: []`,
  `localDate` from `deriveLocalDate(startTime, timeZone)`, `plannedSessionId` from
  `resolvePlannedSessionId` (REQ-F04-4), through the same `buildActivityRecord` + duplicate check +
  `store.saveActivity` path as the file import.
- REQ-F04-3: Backfill: any past date is accepted, including dates before the plan's first week and before
  the app existed — there is **no lower date bound** beyond the shared instant grammar. A start time more
  than 5 minutes in the future is rejected with a field error (DR-75 item 5).
- REQ-F04-4: `resolvePlannedSessionId(plan, activity)` returns the id of the run session on the activity's
  `localDate`; when several run sessions share that date it returns the one whose `plannedDistanceM` is
  closest to `activity.distanceM` (tie → lowest `id`), and `null` when the plan is absent, the date is not
  covered, or only strength sessions exist that day.
- REQ-F04-5: `matchActivities({ plan, activities, today })` is pure, deterministic and non-mutating. It
  returns one `SessionMatch` per planned session (`weekNo`, then `date`, then `id` order) with
  `status: 'done' | 'partial' | 'missed' | 'pending'`, `activityIds` and `ratio`.
- REQ-F04-6: Matching rules: strength sessions are always `'pending'` (Phase 7 owns strength matching).
  For a run session, matched activities are those with `plannedSessionId === session.id`; when none are
  linked, the same-`localDate` activities that are **not** linked to another session are used. Multiple
  matched activities **sum** their distance. `ratio = matchedDistanceM / plannedDistanceM` (integers;
  `null` when `plannedDistanceM === 0`); `ratio >= 0.7` → `done`; `0.3 <= ratio < 0.7` → `partial`;
  otherwise (including `< 0.3` with activities present) the outcome depends on the date: `session.date <
  today` → `missed`, else `pending`. No matched activity: `session.date < today` → `missed`, else
  `pending`. A `plannedDistanceM === 0` run session is `pending` unless an activity is linked to it, in
  which case it is `done`.
- REQ-F04-7: `MatchSummary` renders every session of the plan with its status word (`Done`, `Partial`,
  `Missed`, `Planned` as the UI label for `pending`), the local date, the planned distance and, where
  present, the matched distance/ratio. It renders no `<a>`, no `<table>` and no fixed pixel width; each
  status row is text (never `dangerouslySetInnerHTML`).
- REQ-F04-8: "Missed on app open" is **derived on read**: `PlanPage` loads plans + activities through
  `store` on mount (and after any save) and computes `matchActivities` with
  `today = deriveLocalDate(now(), timeZone)`. No plan record, no activity record and no `plans` write is
  ever mutated to store a status; a `plans` write is a defect.
- REQ-F04-9: `apps/web/src/routes/PlanPage.tsx` keeps its contract: exactly one `<h1>` `Plan`, one shell
  `<main>`, **no** `<a>`, nav still exactly 4 links; the dev-owned `pages.test.tsx` `PlanPage`
  button/paragraph pin is re-pinned exactly and reported before → after.
- REQ-F04-10: 375 px / offline / untrusted text / privacy as in F03: fluid classes, controls ≥ 44 px,
  labelled inputs, `role="alert"` errors, notes rendered as text, no network, no `console.`, no health
  data in any message.

## Scope In

- `ManualEntryForm`, `MatchSummary`, the pure `match.ts` (matching + `resolvePlannedSessionId`), the
  `PlanPage` wiring, and their colocated tests.
- The second exact re-pin of `apps/web/src/routes/pages.test.tsx` (`PlanPage`) and additive
  source-scan pins.

## Scope Out

- Strength-session matching, run-review/check-in UI, rule-engine advice, adjustment proposals (Phases 7
  and 8), Activity detail/charts/trends (Phase 9), calendar, re-baseline, streaks, PR badges.
- Any persistence of session status; any `plans` mutation; any schema/collection change; any server or
  network surface; Strava.
- Any change to F02 parsers or the F03 worker/upload path beyond the shared save call and the mount.

## Interface Contract

```ts
// apps/web/src/import/match.ts
export const DONE_RATIO = 0.7;
export const PARTIAL_RATIO = 0.3;
export type SessionStatus = 'done' | 'partial' | 'missed' | 'pending';
export interface SessionMatch {
  plannedSessionId: string; weekNo: number; date: string; title: string;
  plannedDistanceM: number; status: SessionStatus;
  activityIds: readonly string[]; ratio: number | null;
}
export function matchActivities(input: {
  plan: Plan | null; activities: readonly Activity[]; today: string;
}): readonly SessionMatch[];
export function resolvePlannedSessionId(plan: Plan | null, activity: Activity): string | null;

// apps/web/src/import/ManualEntryForm.tsx
export interface ManualEntryFormProps { busy: boolean; onSubmit: (draft: ActivityDraft) => void; }
export function ManualEntryForm(props: ManualEntryFormProps): JSX.Element;

// apps/web/src/import/MatchSummary.tsx
export interface MatchSummaryProps { matches: readonly SessionMatch[]; }
export function MatchSummary(props: MatchSummaryProps): JSX.Element;

// apps/web/src/import/ImportPanel.tsx — additive export, ratified at the gate (DR-81 A)
export function selectPlan(plans: readonly Plan[]): Plan | null;
// the most recently updatedAt plan, lowest id on an exact tie; empty -> null
// one definition shared by the save link and the PlanPage derived read; no clock, no I/O
```

**Gate ratification (post-gate, DR-81 A):** `selectPlan` is **accepted as part of the contract**. The card
fixed one `Plan | null` for matching but not which record wins when several plans exist; the definition
above is the recorded answer and `match.ts` still exports exactly two functions and four constants.

Pinned user-visible strings: field labels, `Done`, `Partial`, `Missed`, `Planned`, the future-date
error and the duplicate message prefix (`Already imported for `). Units are formatted in the UI only
(km from `meters / 1000`, durations as `m:ss`/`h:mm:ss`).

## Allowed Files

- `apps/web/src/import/match.ts` + `apps/web/src/import/match.test.ts`
- `apps/web/src/import/ManualEntryForm.tsx` + `apps/web/src/import/ManualEntryForm.test.tsx`
- `apps/web/src/import/MatchSummary.tsx` + `apps/web/src/import/MatchSummary.test.tsx`
- `apps/web/src/import/ImportPanel.tsx` (only the shared save call + `resolvePlannedSessionId` wiring)
- `apps/web/src/routes/PlanPage.tsx` + `apps/web/src/routes/PlanPage.test.tsx`
- `apps/web/src/routes/pages.test.tsx` (exact `PlanPage` re-pin only, REQ-F04-9)
- `apps/web/src/source-scan.test.ts` (additive pins only)
- `docs/reports/phase-06/features/F04-manual-entry-matching-and-backfill-dev-report.md`

No `tests/**`, no manifest/lockfile change, no `packages/**` file.

## Pre-authorized QA guard re-pins (DR-76 item 2)

1. `apps/web/src/routes/pages.test.tsx` — exact `PlanPage` button/paragraph re-pin (second and final in
   this phase), before → after reported; the other four pages byte-identical.
2. `apps/web/src/source-scan.test.ts` — additive only (required-path list); no rule relaxed.
3. `tests/f03/**`, `tests/f06/**`, `tests/f07/**`, `tests/f01`, `tests/f02`, `tests/f04`, `tests/f05`,
   `tests/phase-02/**`, `tests/phase-03/**`, `tests/phase-04/**`, `tests/phase-05/**` must stay
   **byte-identical**; a red is a defect, not a re-pin → QA stops and reports.
4. If any pin outside this list is red, **QA stops and reports**; PM rules in one short call.

## Acceptance Criteria

| Id | Criterion | Planned test |
|---|---|---|
| AC-F04-1 | The manual form accepts a complete valid entry and each invalid case (missing date/distance/duration, RPE 0/11, note 201 chars) blocks save with a field error | form matrix |
| AC-F04-2 | A manual save writes exactly one activity: `source 'manual'`, `fileSha256 null`, `laps []`, `localDate` from the injected zone, `plannedSessionId` resolved per REQ-F04-4 | saved-record assertions |
| AC-F04-3 | Backfill: a 2020 date is accepted and saved; a start time 6 minutes in the future is rejected with the field error | both sides of the 5-minute rule |
| AC-F04-4 | A manual entry matching an existing activity (same day, `±5 %` distance) is refused and writes nothing | duplicate integration test |
| AC-F04-5 | Thresholds on both sides: 10 000 m plan → 7 000 m `done`, 6 999 m `partial`, 3 000 m `partial`, 2 999 m `missed` | integer-boundary matrix |
| AC-F04-6 | Same-local-date matching honours the zone: a `17:30Z` activity is `2026-12-23` in `Asia/Jakarta` and `2026-12-22` in `UTC`, matching the corresponding session | two-zone pair |
| AC-F04-7 | `missed` on open: past run sessions with no activity are `missed`, today/future are `pending`, every strength session is `pending`; a `< 30 %` run on a past date is `missed` with the activity still listed | status matrix with a fixed `today` |
| AC-F04-8 | Backfill matches afterwards: a session first `missed`, then an activity saved for that date makes the next `matchActivities` return `done`; no `plans` write occurs | two-pass test + adapter write spy |
| AC-F04-9 | Multiple same-day activities sum; an explicitly linked `plannedSessionId` wins; an activity linked to another session is not double-counted | linked/unlinked matrix |
| AC-F04-10 | `matchActivities` is pure/deterministic (deep-equal ×3, inputs unmutated) and returns matches in `weekNo`/`date`/`id` order | repeat + immutability check |
| AC-F04-11 | `MatchSummary` renders every session with its status word, no `<a>`, no `<table>`, no fixed pixel width; `/plan` keeps one `h1` `Plan`, one `<main>`, 4 nav links; the page pin is re-pinned exactly and reported | render + `tests/f03` probe + `pages.test.tsx` diff |
| AC-F04-12 | No network, no `console.`, no HTML injection; script payload and control characters in notes render as text; all controls ≥ 44 px and labelled | source scans + render assertions |

## Required Test Coverage

- happy path (manual save, matched file activity); boundaries (0.7/0.3 both sides, `< 30 %`, future-date
  limit, note 200/201); invalid input (each field, unknown key); failure modes (adapter rejection, no
  plan, plan with no session on that date, several sessions on one date); security/XSS (note payloads,
  bounded messages); offline/375 px; privacy (statuses and notes never logged, no network).
- **Cap:** ≤ **40** Vitest acceptance tests and ≤ **10** `node --test` guards (execution rules §2).

## Risks / Notes

- The `< 30 %` → `missed` rule, same-day summation, the `plannedDistanceM === 0` case, the
  multiple-session tie-break and the 5-minute future limit are PM defaults (DR-75 items 3-5, 9); QA pins
  them as the recorded contract.
- Statuses stay derived (Phase 2 schema comment); a `plans` write in this card is a defect, not a design
  choice.
- Backfill changes nothing structurally: matching runs on every read, so a later plan simply starts
  covering older activities.
- This is the phase's last card: after its gate, QA runs the **single** guard re-pin pass (DR-76 item 5),
  then the one full regression and the one fresh clone.
