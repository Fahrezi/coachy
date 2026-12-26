# Phase 13 report — Home daily workflow (Tasks 5–8)

**Status:** DONE_WITH_CONCERNS — awaiting owner Phase 13 approval
**Branch:** `phase-11-m1-hardening`

## Delivered

- **Task 5 (`eedd573`) — Today/next session card + Complete/Update entry**
  - `dashboard/TodaySessionCard.tsx` shows today's planned session or the next upcoming session
    with status chip, kind, distance, target paces, and a 44 px primary action. `Complete` switches
    to `Update` once a linked/matched activity exists.
  - `DashboardSnapshot` now exposes `activities` and `runReviews` for the Home workflow.
  - `TodaySection.tsx` stays as a compatibility wrapper (translated heading) for legacy pins.
- **Task 6 (`a5308b7`) — Inline completion sheet (activity + quick review)**
  - `activity/completeSession.ts`: `saveSessionCompletion` validates with shared schemas, checks
    the plan/session, refuses linked duplicates and similarity duplicates, sanitizes/caps notes,
    builds deterministic ids, and writes one activity + one quick `RunReview`. Typed
    `SessionCompletionError` codes: `invalid | duplicate | not-found | store`.
  - `dashboard/CompleteSessionSheet.tsx`: glass sheet prefilled with planned date/distance/duration,
    labeled fields, RPE 1-10 and felt strength 1-5 required, optional HR/note, bounded error lines.
  - Home opens the sheet from Complete and reloads after save; `REVIEW_UI_EN.completeSession` chrome.
- **Task 7 (`8213fe3`) — Edit/undo + duplicate/conflict handling**
  - `updateSessionCompletion` updates the existing activity/review ids in place, preserves creation
    timestamps and other review fields, bumps `updatedAt`, excludes itself from duplicate checks.
  - `undoSessionCompletion` tombstones the activity and its linked quick review; idempotent.
  - Sheet gains Update heading, prefilled stored values, Undo completion button, duplicate message.
  - Home reloads after update/undo.
- **Task 8 — Home actual summary + upcoming sessions**
  - `dashboard/SessionActualSummary.tsx`: completed matched sessions with a planned pace target show
    actual duration/pace vs planned pace and faster/slower/on-target delta (inputs missing or no
    planned pace are hidden).
  - `dashboard/UpcomingSessions.tsx`: next 3 future sessions in date order, past/today excluded,
    each with a 44 px Edit action.
  - Home mounts both sections.

## Verification

- Focused suites: Tasks 5–8 component/service tests + Home integration (39 tests in the final
  run; service + sheet suites 15 + 7 + 6 + 4).
- `vitest run --project apps/web`: **103 passed files / 1065 tests**: 1064 pass, 1 pre-existing
  `SettingsPage.test.tsx` state-timing flake under parallel load (the file passes 31/31 in
  isolation). The same flake was present on the baseline before Phase 12.
- `pnpm exec eslint apps/web/src`: clean. `pnpm --filter @coach/web typecheck`: passes.
- `pnpm --filter @coach/web build`: succeeds.
- Legacy phase-09 F03/F04 source pins: 22/22 pass (kept `TodaySection.tsx` wrapper + translated
  heading for the historical pin).

## Open concerns

- `SettingsPage.test.tsx` parallel-load flake remains pre-existing; worth a dedicated fix.
- UpcomingSessions' Edit action currently routes to `/plan` (`window.location.assign('/plan')`);
  Phase 15 will replace it with `PlanEditorSheet`.
- No real-browser 375 px visual pass yet (layout is fluid; adoption guard enforces no fixed
  width >320 px and 44 px targets).

## Gate

Phase 13 is complete and awaiting owner approval. Phase 14 (actual averages + expected race times)
has not started.
