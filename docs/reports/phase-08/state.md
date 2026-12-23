# Phase 08 State

- Phase: 08
- Title: rule engine, adjustment pipeline, 7D review rules
- Status: in_progress
- Current feature: F03 — not opened yet, next for the developer (**F02 ACCEPT** at rework loop 1
  round 2; F01 **ACCEPT**, rework loop 0)
- Feature order: F01, F02, F03, F04
- Rework loop: 1 on F02 — spent and closed (`R-01`, `R-02` both closed `D-08-F02-1`/`D-08-F02-2`)
- Blocked: no
- Next: **developer builds F03 — readiness §6.1 + R15–R22** (`features/F03-readiness-and-r15-r22.md`)
  while QA authors `tests/phase-08/f03-*/**` in parallel, then QA verifies and PM gates F03. Also:
  orchestrator **commits F02** under `B-08-08` (explicit paths only, never `git add -A`).
  **F01 commit authorization `B-08-01` and F02 commit authorization `B-08-08` stand; F02 commit
  authorized at the F02 gate ACCEPT.**

## Gate record

- **F02 ACCEPT (round 2 — rework loop 1 spent and closed)** (`features/F02-rules-r01-r14-gate.md`,
  DR-102): QA **PASS**, **0 blocker / 0 major / 0 minor**, **AC-F02-1…7 all PASS**; both majors
  **CLOSED** by rework 1 inside the allowed files (`rule-helpers.ts` + the 8 allowed dev colocated
  test files, **all 14 rule modules untouched**, no threshold/barrel/config move). R-01 = kind-first
  `classifySession` (strength → long → quality → easy; `slot` fallback only for unrecognised kinds)
  + `classifyActivity` strength fall-through; R-02 = `followUpsForStrengthSession` links by equal
  non-null `plannedSessionId`, else `null` + same date + template, `session.id` clause removed.
  **The 5 red QA tests flipped PASS unedited**: F02 acceptance **48/48** (15 files, cap 50) + 1
  guard file 22/22; phase-08 runner **20 files / 98 ×2** (F01 50, F02 48); workspace-contract
  **59/59 ×2**; coach-engine colocated **20 files / 101** (was 90); root install/lint/format 0,
  typecheck **8** `Done`, `pnpm test` **131 files / 2707** ×2 `NODE_ENV`, build 0 (precache 8 /
  973.70 KiB). QA's applied pre-authorized pins accepted. **F02 commit AUTHORIZED → `B-08-08`**
  (explicit paths only; fresh-clone re-check rides on DR-98's one phase-end pass). Open backlog:
  `B-08-06` (`ENGINE_CONFIG` threshold gap, accepted as-is), `B-08-08` (commit); `B-08-05` (rework)
  and `B-08-07` closed. F02's rework budget is spent; **next feature F03**.

- *(Superseded — F02 SEND BACK, rework loop 1, DR-101; kept as history.)* **F02 SEND BACK, rework loop 1** (`features/F02-rules-r01-r14-gate.md`, DR-101): QA **FAIL**,
  **0 blocker / 2 major** (`D-08-F02-1` classification slot-first so matched easy/strides classifies
  quality — R04/R06/R12 silent, R02/R05/R10/R13 same root; `D-08-F02-2` R10 follow-up link compares
  `review.plannedSessionId` with the logged session `id` instead of the planned session id — leg
  soreness < 2 ignored). 5 deterministic red QA tests (48-test F02 suite: R04 triggers + edge, R06
  triggers, R12 triggers, R10 soreness-1; runner 20 files / 98 tests, 93 passed / 5 failed ×2);
  F02 guard 22/22 ×2 and workspace-contract 59/59 ×2 after QA's applied pre-authorized pins
  (`stripComments` in `f02-source-pins.test.mjs`; additive 30-file `src/rules` arm in
  `workspace-contract.test.mjs`); root install/lint/format 0, typecheck 8 `Done`, `pnpm test` 131
  files / 2696 ×2 `NODE_ENV`, build 0 (precache 8 / 973.70 KiB). Rework instructions **R-01**
  (classify by `kind` first: strength/long/quality/easy, `slot` only fallback for unrecognised
  kinds; `{slot:'quality', kind:'easy'}` is easy) and **R-02** (link review to logged strength
  session by equal non-null `plannedSessionId`, or `review.plannedSessionId === null` + same
  date + template; never `review.plannedSessionId === session.id`; dev fixture fixed). Allowed
  files: `packages/coach-engine/src/rules/rule-helpers.ts`, `rule-helpers.test.ts`,
  `r02/r04/r05/r06/r10/r12/r13-*.test.ts`, F02 dev report — no rule module, no `tests/**`, no
  config/barrel change. **No commit** while SEND BACK. Open backlog: `B-08-05` (rework),
  `B-08-06` (`ENGINE_CONFIG` threshold gap, accepted as-is); `B-08-07` closed.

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
