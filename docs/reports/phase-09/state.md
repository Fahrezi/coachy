# Phase 09 State

- Phase: 09
- Title: onboarding, dashboard UI, 7E review displays
- Status: in_progress
- Current feature: F03
- Feature order: F01, F02, F03, F04
- Accepted: F01 (ACCEPT, rework loop 0 — `features/F01-app-foundation-gate.md`, DR-114); F02 (ACCEPT,
  rework loop 0 — `features/F02-onboarding-and-fitness-gate.md`, DR-115)
- Rework loop: 0
- Blocked: no
- Next: Developer F03 (Home + Advice tab + engine integration: context builder, `evaluate` → advice
  and adjustment records, Accept/Reject/Undo with diff), QA test-authoring in parallel
- Commit authorization: F01 commit authorized → `B-09-06` (run first if not yet landed); F02 commit
  authorized → `B-09-08` (both uncommitted at gate time; explicit paths only, never `git add -A`)

## Notes

- Branch: `phase-09-ui` (from `integration`, HEAD `d3e02e3`).
- Plan: `docs/reports/phase-09/plan.md`; decisions **DR-107 … DR-115**.
- Cards: `features/F01-app-foundation.md`, `features/F02-onboarding-and-fitness.md`,
  `features/F03-dashboard-home-advice.md`, `features/F04-plan-activity-trends-7e.md`.
- No AI/Coach tab, no AI calls, no gateway URL, no Playwright, no new external dependency.
- QA pre-authorizations (DR-111): route/nav pins, removed placeholder copy pins, apps/web dependency
  allowlist, new source inventories — exact/stricter only; **DR-111 C read as the class of pin**
  (DR-114 / DR-115), audited at the DR-111 B phase-end pass.
- F01 gate (DR-114): QA PASS, 0 defects, F01 Vitest 50/50, F01 source pins 19/19 ×2, root 2839 tests
  ×2 `NODE_ENV`, lint/typecheck (8 `Done`)/format/build green, precache 8 entries / 994.20 KiB.
  `B-07-07` CLOSED (`HomePage` services resolved in an effect). 26 `tests/**` pin files re-pinned in
  the working tree (uncommitted, `+706 / −156`); `B-09-06` = F01 commit; `B-09-07` opened and closed.
- F02 gate (DR-115): QA PASS, **0 production defects**, AC-F02-1…13 all PASS, F02 Vitest **49/49**
  (cap 50) ×2, F02 pins **11/11 ×2**, F01 re-pin 50/50 ×2, affected guards 510/510, root **150 files /
  2839 tests** ×2 `NODE_ENV`, lint/typecheck/format/build green, precache 8 entries / 1113.55 KiB
  (record only). **9 QA-owned pin re-pins** (exact/stricter; 4 outside DR-111 C's named list — PM
  enumeration gap recorded, class reading applied). **`B-09-09` opened** — `@coach/planner` has no
  `exports` map; F02 imports the planner barrel through a relative bridge + type-only `@coach/planner`
  under `@ts-expect-error` (no test fails; PM card gap recorded); `@coach/coach-engine` does declare
  `exports`, so F03 needs no bridge. **`B-09-08`** = F02 commit authorization.
  `B-09-01`…`B-09-05`, `B-02-05` (AI half), `B-08-06`, `B-08-09`, `B-08-14` stay open non-blocking;
  `B-09-03` stays with `B-09-05` (Playwright milestone). DR-113 is measured at F04.
