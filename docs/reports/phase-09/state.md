# Phase 09 State

- Phase: 09
- Title: onboarding, dashboard UI, 7E review displays
- Status: in_progress
- Current feature: none — **F01–F04 all four ACCEPT** (DR-114, DR-115, DR-116, DR-117)
- Feature order: F01, F02, F03, F04
- Accepted: F01 (ACCEPT, rework loop 0 — `features/F01-app-foundation-gate.md`, DR-114); F02 (ACCEPT,
  rework loop 0 — `features/F02-onboarding-and-fitness-gate.md`, DR-115); F03 (ACCEPT, rework loop 0
  — `features/F03-dashboard-home-advice-gate.md`, DR-116); F04 (ACCEPT, rework loop 0 —
  `features/F04-plan-activity-trends-7e-gate.md`, DR-117)
- Rework loop: 0
- Blocked: no
- Next: **Phase 09 phase-end pass (DR-111 B → `B-09-14`)** — one cross-phase guard re-pin pass
  (audit every Phase 09 re-pin exact/stricter), one fresh clone outside the repo, one full Phase
  01–09 regression; then the PM phase report + gate and stop for owner review (`OA-12`)
- Commit authorization: F01 (`B-09-06`, `b45c93f`), F02 (`B-09-08`, `dc6cd4e`) and F03 (`B-09-10`,
  `c4aa16e`) have landed; F04 commit authorized → **`B-09-12`** (uncommitted at gate time; explicit
  paths only, never `git add -A`)

## Notes

- Branch: `phase-09-ui` (from `integration`, HEAD `d3e02e3`).
- Plan: `docs/reports/phase-09/plan.md`; decisions **DR-107 … DR-117**.
- Cards: `features/F01-app-foundation.md`, `features/F02-onboarding-and-fitness.md`,
  `features/F03-dashboard-home-advice.md`, `features/F04-plan-activity-trends-7e.md`.
- No AI/Coach tab, no AI calls, no gateway URL, no Playwright, no new external dependency.
- QA pre-authorizations (DR-111): route/nav pins, removed placeholder copy pins, apps/web dependency
  allowlist, new source inventories — exact/stricter only; **DR-111 C read as the class of pin**
  (DR-114 / DR-115 / DR-116 / DR-117), audited at the DR-111 B phase-end pass.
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
- F03 gate (DR-116): QA PASS, **0 production defects**, 2 QA-owned test-code defects fixed (no
  assertion weakened), AC-F03-1…11 all PASS, F03 Vitest **47/47** (cap 50) ×2, F03 pins **17/17 ×2**
  (cap 15), full Phase 09 QA 146/146, affected guards 762/762 + remaining 587/587, root **158 files /
  2916 tests** ×2 `NODE_ENV`, lint/typecheck (8 `Done`)/format/build green (375 modules), precache 8
  entries / 1225.18 KiB (record only). **10 QA-owned pin re-pins** (exact/stricter; 6 outside DR-111
  C's named list — PM enumeration gap recorded, class reading applied). Rule notes: malformed stored
  rows incl. a bad `plans` row are **ignored** per DR-110 B (error line is for `evaluate`
  throwing/malformed result and adapter failures); unknown adjustment `type` seed is a malformed-row
  fixture (ignored), unknown advice `ruleId` renders message without `why`. `existingAdjustments` =
  accepted only, dedup date = local date of `createdAt`, `recentAdvice` cap 50 / `key: null`,
  metric-only distances accepted as-is. **`B-09-10`** = F03 commit; **`B-09-11`** opened (units:
  metric only; owner F04/later units card).
- F04 gate (DR-117): QA PASS, **0 production defects**, 0 open, AC-F04-1…12 all PASS; first-run reds
  all QA-owned, fixed with no assertion weakened, no production code changed. F04 Vitest **44/44**
  (9 files, cap 50) ×2, F04 pins **18/18 ×2** (2 files, cap 15), full Phase 09 QA **190/190** (29
  files), Phase 09 node pins **65/65**, root `tests/f0N` guards **533/533**, Phase 02–08 guards
  **805/805**, root **168 files / 2964 tests** ×2 `NODE_ENV` (web 80/906), lint/typecheck (8 `Done`)
  /format/build green (385 modules), precache 8 entries / **1283.41 KiB** (was 1225.18 — record
  only). **15 QA-owned pin re-pins** (exact/stricter; **7 outside DR-111 C's named list** — PM
  enumeration gap recorded, class reading applied). Rule notes: **perf claim is test-environment
  only** (QA jsdom median **225.5 ms**, 1316 DOM nodes, budget ≤ 1000 → PASS; dev 114.7 ms / 1752;
  real-device stays `B-09-02`); **Trends presentation** (SVG series + text summary, not a per-value
  table) recorded as an owner-overridable choice for **`OA-12`**; **pre-existing `SettingsPage`
  flake** → **`B-09-13`** (non-blocking, QA test-stability later card); `weeklyReviewDue` = Sunday
  + no live review for the ISO week, Dismiss in-memory, `weekNo` = ISO week number 1–53, dev
  assumptions 1–8 accepted as recorded. **`B-09-12`** = F04 commit; **`B-09-13`** flake;
  **`B-09-14`** = Phase 09 phase-end pass (DR-111 B). **`B-09-11`** stays open (F04 makes no units
  claim). F01/F02/F03 commits landed (`b45c93f`, `dc6cd4e`, `c4aa16e`).
- Open non-blocking: `B-09-01`…`B-09-05` (`B-09-03` stays with `B-09-05`), `B-09-09`, `B-09-11`,
  `B-09-13`, `B-02-05` (AI half), `B-08-06`, `B-08-09`, `B-08-14`. DR-113 measured at F04.
