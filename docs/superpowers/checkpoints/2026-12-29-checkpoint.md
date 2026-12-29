# Checkpoint — 2026-12-29

## Repo state

- Repo: `/Users/user/Documents/Latihan/coachy`
- Branch: `phase-11-m1-hardening` (local; origin `phase-11-m1-hardening` is at `b186534`)
- Base commit before this pass: `b186534` (`refactor: remove legacy glass layer and group trends into tabs`)
- Pre-existing local-only files to leave untouched: `.commandcode/taste/taste.md` (modified),
  `.openidea/` (untracked).
- This pass commits: Phase B carryover code, tests, docs and decision DR-143.

## Current state

- Roadmap Phase 11 / M1 is complete and `awaiting_owner` (`OA-15`); no `OWNER_APPROVED.md`,
  no merge, no `m1-ready` tag. The UI/UX rework proceeds on the same branch as approved by the
  owner.
- UI/UX flow repair phases: A complete, B core complete, C1 complete (legacy glass removed,
  Trends tabs), **Phase B carryover COMPLETE (2026-12-29)**.
- Report: `docs/superpowers/plans/2026-12-27-ui-ux-flow-repair-phase-b-carryover-report.md`.
- Ledger: `docs/superpowers/plans/2026-12-27-ui-ux-flow-repair-progress.md`.
- Decision record: `DR-143` in `docs/reports/decisions.md`.

## Completed in this pass

- Plan: current week first + "This week" badge + friendly date range; Complete/Update in session
  detail wired through `PlanPage`; `AddSessionSheet` + `newSessionId`.
- Home: `WeekPlanSummary` ("This week vs plan") and `WeekStrip` session hints.
- Health probe moved from `HomePage` to `SettingsPage` via `components/HealthProbe.tsx`; tests
  moved to `components/HealthProbe.test.tsx`; four node pins updated.
- Units: `AppServices.units` + `useDistanceUnits` + `setBrowserAppServicesUnits`, applied across
  all distance displays and diff rows; Settings syncs load/save/reset.
- `SessionActualSummary` uses shared `summarizeActuals`, no-silent-hide rows, distance line.
- `regenerateFutureWeeks` preserves manually edited future sessions (`editedSessionIds`).

## Verification

- `npx vitest run`: 223 files / 3340 tests passed.
- `pnpm typecheck`: 8 Done.
- `pnpm lint`: 0. `pnpm --filter @coach/web build`: passed. `pnpm test:e2e`: placeholder 0.
- Hallmark sloplint (`--scope app`) on 10 changed screens: 0 FAIL / 0 REFLEX / 0 WARN.
- Updated node pins pass; legacy isolated phase-09/10/11 vitest suites and several phase-01..09
  node acceptance probes remain stale from the earlier rework commits (pre-existing) — owned by
  the Phase C2 / guard re-pin pass.

## Next steps on resume

1. Stop for owner review of Phase C2 (owner gate).
2. After approval: finish the remaining feature-screen shadcn migration (Fitness/ProfileEditor,
   onboarding selects, review screens, shell controls), then the cross-suite guard re-pin pass
   for the stale legacy acceptance tests.
3. Do not push without owner request. Leave `.commandcode/taste/taste.md` and `.openidea/` out
   of commits.

## Phase C2 update (2026-12-29, committed after this checkpoint)

- Phase B carryover owner-approved; Phase C2 implemented and committed (`refactor: phase c2
  shadcn forms, colour and copy cleanup`): semantic-only dark tokens (no `dark:` pairs), palette
  colours replaced by tokens, middle-dot meta copy removed, shadcn Button/Input/Textarea/Label/
  Card migration for shared wrappers, Settings, Import forms, Onboarding, Activity detail and
  WeekStrip.
- Report: `docs/superpowers/plans/2026-12-27-ui-ux-flow-repair-phase-c2-report.md`; decisions
  DR-143 (Phase B carryover) and DR-144 (Phase C2).
- Verification: root vitest 223 files / 3340 tests, typecheck 8 Done, lint 0, web build passed,
  sloplint 0 FAIL/0 WARN on 51/53 changed files (2 no-interactive wrappers report 26a/26b).

## Phase C2 completion + Phase D (2026-12-29)

- Legacy Phase 09/10/11 Vitest guards re-pinned and green (190 + 91 + 161 = 442); Phase 09 Node
  source pins 65/65 green.
- Shell controls (`AppShell`, `BottomNav`, `MoreSheet`, `InfoTip`) on shadcn Button/variants;
  `StepTemplate` on Label/Input; native selects documented as DR-145 exception.
- Plan `?week=` / `?session=` / `?edit=1` and Trends `?tab=` URL state implemented with tests.
- Full root suite 223 files / 3,342 tests; typecheck 8/8; eslint 0; web build green; changed
  production files sloplint clean except recorded `TrendsPage` no-interactive-wrapper waiver.
- Report: `docs/superpowers/plans/2026-12-27-ui-ux-flow-repair-phase-d-report.md`; decisions DR-145.
- Pre-existing Phase 02–08 (and some Phase 10/11) Node source-pin drift remains out of scope.
- Next: owner report review; no push performed.

## Useful commands

- Focused: `pnpm vitest run apps/web/src/dashboard apps/web/src/routes apps/web/src/app`
- Planner: `pnpm vitest run packages/planner`
- Full: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm --filter @coach/web build`
