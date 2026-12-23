# Phase 08 State

- Phase: 08
- Title: rule engine, adjustment pipeline, 7D review rules
- Status: in_progress
- Current feature: F02 (F01 **ACCEPT**, rework loop 0)
- Feature order: F01, F02, F03, F04
- Rework loop: 0
- Blocked: no
- Next: F02 — R01–R14 (`features/F02-rules-r01-r14.md`): developer builds R01–R14 one file each,
  QA authors `tests/phase-08/f02-rules/**` in parallel, then QA verifies and PM gates F02

## Gate record

- **F01 ACCEPT, rework loop 0** (`features/F01-engine-foundation-adjustment-pipeline-gate.md`, DR-100):
  QA **PASS**, 0 blocker / 0 major / 0 minor, AC-F01-1…11 all PASS; F01 Vitest 50/50 ×2 (cap 50/50) +
  1 guard file 11/11 ×2; root `pnpm test` 116 files / 2649 ×2 `NODE_ENV`, typecheck 8 `Done`, lint /
  format / build 0 (precache 8 / 973.70 KiB). Pins updated exact/additive (workspace-contract 59/59,
  dependency-contract 9/9, phase-02 f01 13/13, phase-02 f06 132/132, phase-02 f11 19/19, phase-04 f07
  15/15); `tests/f01/lib.mjs` untouched. DR-99 A applied by the developer (A closed); DR-99 B scope read
  as "the pick lists naming now-valid ids" (4, not 2) — PM omission recorded. `repeat_week` pace/intensity
  exemption accepted as-is, bound to the F04 property suite. F01 commit **AUTHORIZED** → `B-08-01`
  (explicit paths only). No phase-end item claimed.

## Planning record

- Branch `phase-08-engine`, created after `docs/reports/phase-07/OWNER_APPROVED.md`.
- Plan `docs/reports/phase-08/plan.md`; cards `features/F01-engine-foundation-adjustment-pipeline.md`,
  `F02-rules-r01-r14.md`, `F03-readiness-and-r15-r22.md`, `F04-evaluate-property-integration.md`.
- Decisions **DR-95 … DR-99** (DR-95 scope/cards, DR-96 dependencies + pre-authorized pins, DR-97
  contract defaults, DR-98 test layout/caps/pins/phase-end pass, DR-99 = F01 amendments:
  `packages/shared/src/domain/agent.test.ts` stale four-type assertions authorized for the developer in
  Allowed Files; `tests/phase-02/f06-.../f06-property.test.ts` QA-only exact pin extension).
- F01 developer report received: 44 colocated coach-engine tests + 35 shared tests green, lint/typecheck
  (8 `Done`)/format/build green, root `pnpm test` 2646/2649 with only the 3 stale shared `agent.test.ts`
  assertion groups; remaining failures are the pre-authorized QA pins plus the DR-99 B property pin.
- Scope: `packages/coach-engine` (R01–R14, adjustment pipeline + guardrails, readiness §6.1, R15–R22,
  `evaluate`) + shared `adjustmentTypeSchema` extension + narrow README refresh. No AI, no UI, no network,
  no new external dependency.
- QA caps: ≤ 50 Vitest acceptance tests and ≤ 15 `node --test` guard files per feature; no mutation
  testing, no timezone matrix, no per-feature clone/full gauntlet. Parallel dev + QA test authoring.
- Phase-end (DR-98): one cross-phase guard re-pin pass, one fresh clone, one full Phase 01–08 regression,
  then one PM phase report/gate and stop for owner review.
- Carried process item: `B-07-16` time-log discipline is enforced by `execution-rules.md` for this phase.
