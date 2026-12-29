# UI/UX Audit and Flow Repair — Phase D / Final Report

Date: 2026-12-29
Branch: `phase-11-m1-hardening`
Plan: `C:\Users\luthf\.commandcode\plans\2026-12-27-ui-ux-flow-repair-shadcn-dark-mode.md`

## Outcome

The approved UI/UX plan's remaining Phase C2 guard work and Phase D verification are complete.
The legacy Phase 09/10/11 acceptance suites and Phase 09 Node source-pin family are green,
shell controls and the last onboarding form are on shadcn primitives, Plan/Trends expose URL
state, and the remaining native select controls are recorded as an intentional exception.

## Completed

### Guard re-pin (Phase 09/10/11)

- Phase 09 routes/nav/settings/home/F04 guards re-pinned to the five-slot dock, Settings health
  probe, tabs-based Trends, token-only dark mode, Radix roving tabindex and `/plan/update` link.
- Phase 10 a11y/offline guard allows the Settings health probe and Plan update link while keeping
  no-network, no-storage and no-console assertions intact.
- Phase 11 charts/button/settings/perf guards re-pinned to Trends tabs, semantic tokens and the
  Settings Appearance radiogroup; 2-year Trends perf now measures across all three tabs.
- Phase 09 Node source-pin probes (7 files, 65 tests) re-pinned for deterministic `Date.UTC`
  formatting in the friendly-date formatter, the theme preference module exception, map
  `delete()` vs storage deletion, and semantic-token assertions.

### Remaining C2 migration + exceptions

- `AppShell`, `BottomNav`, `MoreSheet` and `InfoTip` use shadcn `Button`/`buttonVariants`.
- `StepTemplate` uses shadcn `Label`/`Input`; its built-in template picker remains a token-styled
  native `<select>`.
- Native selects remain in `ProfileEditor`, `WeeklyReviewCard`, `AddSessionSheet`,
  `StepTemplate`, `StepGoal`, `PainBlock` and `ExerciseCard`; documented as an intentional native
  picker/accessibility exception (DR-145).

### URL state

- `PlanPage`/`PlanView`: reads and writes `?week=`, `?session=` and `?edit=1`; deep links expand
  the session and focus/scroll its week; selecting/editing/completing sessions updates the query.
- `TrendsPage`/`TrendsScreen`: reads and writes `?tab=` (`training | fitness | recovery`) while
  keeping standalone screen rendering without a Router.
- Regression tests added for Plan deep-link/toggle query updates and Trends initial tab / callback.

## Verification

- Full workspace Vitest: **223 files / 3,342 tests passed**.
- Legacy isolated suites: phase-09 **29 files / 190 tests**, phase-10 **15 / 91**, phase-11
  **19 / 161** — all passed.
- Phase-09 Node source pins: **65 / 65 passed**.
- Typecheck: **8 / 8 projects clean**.
- ESLint: **0 errors**.
- Web production build: passed (**2753 modules**, precache 8 entries / 1616.04 KiB).
- Hallmark sloplint (`--scope app`) on changed production files: clean on 8/9; the single
  `routes/TrendsPage.tsx` wrapper reports only the recorded 26a/26b false positive (no
  interactive markup in that file; controls live in `TrendsScreen`, matching the DR-144 wrapper
  waiver class). No new sloplint warnings.
- Dev server smoke: Vite dev server returned HTTP 200 on `/`; dev server stopped after testing.
- Manual/test coverage: 375 px, 44 px targets, dark/light token surfaces, Home complete flow,
  future-session edit, Plan current-week focus, Plan Update apply, Trends tabs, theme persistence
  and Help/More active states remain covered by the root and legacy suites.

### Pre-existing broader guard drift

The older Phase 02–08 Node source-pin families (and a few Phase 10/11 Node source pins) still
contain exact pins from earlier rework phases (dependency allowlists, old seven-link nav,
native-button/dark-class literals, package file inventories, and `pnpm`-based probe commands).
Those are pre-existing drift outside this UI/UX plan's guard scope and were not papered over.
No production or test change in this pass introduced them.

## Decisions

- DR-145 in `docs/reports/decisions.md`.

## Not pushed

Local branch only; no push, merge or tag performed.
