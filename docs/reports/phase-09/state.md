# Phase 09 State

- Phase: 09
- Title: onboarding, dashboard UI, 7E review displays
- Status: in_progress
- Current feature: F02
- Feature order: F01, F02, F03, F04
- Accepted: F01 (ACCEPT, rework loop 0 — `features/F01-app-foundation-gate.md`, DR-114)
- Rework loop: 0
- Blocked: no
- Next: Developer F02 (onboarding wizard 1-6 + Fitness screen + labelled demo profile), QA test-authoring in parallel
- Commit authorization: F01 commit authorized → `B-09-06` (F01 uncommitted at gate time)

## Notes

- Branch: `phase-09-ui` (from `integration`, HEAD `d3e02e3`).
- Plan: `docs/reports/phase-09/plan.md`; decisions **DR-107 … DR-113**.
- Cards: `features/F01-app-foundation.md`, `features/F02-onboarding-and-fitness.md`,
  `features/F03-dashboard-home-advice.md`, `features/F04-plan-activity-trends-7e.md`.
- No AI/Coach tab, no AI calls, no gateway URL, no Playwright, no new external dependency.
- QA pre-authorizations (DR-111): route/nav pins, removed placeholder copy pins, apps/web dependency
  allowlist, new source inventories — exact/stricter only.
- F01 gate (DR-114): QA PASS, 0 defects, F01 Vitest 50/50, F01 source pins 19/19 ×2, root 2839 tests
  ×2 `NODE_ENV`, lint/typecheck (8 `Done`)/format/build green, precache 8 entries / 994.20 KiB.
  `B-07-07` CLOSED (`HomePage` services resolved in an effect). Notes ruled as-is. 26 `tests/**` pin
  files are re-pinned in the working tree (uncommitted, `+706 / −156`; QA's "no adaptations" = they were
  already current and measured green). Dev report's "no `tests/**` file modified" is wrong and twelve
  of the 26 sit outside DR-111 C's named list — PM omission recorded, DR-111 C read as the class of pin,
  audited at the DR-111 B phase-end pass (`B-09-07`, closed).
  `B-06-11`/`B-07-02`/`B-09-03` ride on `B-09-05` (Playwright milestone). DR-113 measured at F04.
