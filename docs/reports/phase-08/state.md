# Phase 08 State

- Phase: 08
- Title: rule engine, adjustment pipeline, 7D review rules
- Status: in_progress
- Current feature: **all four features ACCEPT — F01, F02, F03, F04** (**F04 ACCEPT** at rework loop 0,
  **DR-105**; F03 ACCEPT at rework loop 0, **DR-104**; F02 ACCEPT at rework loop 1 round 2, DR-102; F01
  ACCEPT, rework loop 0, DR-100). No feature remains.
- Feature order: F01, F02, F03, F04 (complete)
- Rework loop: 1 on F02 — spent and closed (`R-01`, `R-02` both closed `D-08-F02-1`/`D-08-F02-2`);
  **0 on F01, 0 on F03, 0 on F04**
- Blocked: no
- Next: **the single DR-98 phase-end pass (`B-08-12`)** — one cross-phase guard re-pin pass, one fresh
  `git clone` outside the repo at the F01–F04 HEAD, one full Phase 01–08 regression (root
  `install --frozen-lockfile`, `lint`, `format:check`, `typecheck` 8 `Done`, `test` in all four `NODE_ENV`
  values, `build`, affected guard suites, phase-08 runner), then one PM `phase-report.md` + `phase-gate.md`
  and **stop for owner review**; no milestone tag. **`B-08-11` (F04 commit) must land first**
  (`phase-08: evaluate, rule registry, final barrel [F04]`, explicit paths only, never `git add -A`).
  F01/F02/F03 commits have landed (`51dc69d`, `d6c8c29`, `89f9de7`) under `B-08-01`/`B-08-08`/`B-08-10`.
  Open non-blocking: `B-08-06`, `B-08-09` (later F01/PM config pass), `B-08-02` (optional `lib.mjs`
  consolidation in the phase-end re-pin pass); `B-08-04` **closed** at the F04 gate.

## Gate record

- **F04 ACCEPT (rework loop 0)** (`features/F04-evaluate-property-integration-gate.md`, DR-105): QA
  **PASS**, **0 blocker / 0 major / 0 minor**, **AC-F04-1…9 all PASS**; F04 acceptance **3 files / 17
  tests ×2** + **1** guard file 10/10 ×2, **10,000-case** seeded property suite (guardrails, strength
  floor in `peak`/`taper`/red/pain, 12-step sequences with undo, determinism, non-mutation); phase-08
  runner **35 files / 164 tests** (F01 50, F02 48, F03 49, F04 17); F04 source pins 10/10, F01 pins
  **11/11 ×2**, F02 pins **22/22 ×2**, F03 pins **17/17 ×2**, `tests/f01/workspace-contract` **59/59 ×2**,
  `tests/f04/dependency-contract` 9/9, `tests/f01/scope-boundary` 7/7; coach-engine colocated **32 files /
  163 tests** (was 156); root install/lint/format 0, `typecheck` **8** `Done`, `pnpm test` **143 files /
  2769 tests** ×2 `NODE_ENV`, `build` 0 (precache 8 / 973.70 KiB). Scope held: `src` **15** flat + **50**
  `src/rules`; dev wrote only F04 Allowed Files (`evaluate{,.test}.ts`, `rules/registry{,.test}.ts`,
  `index.ts`/`index.test.ts` additively); QA wrote only `tests/phase-08/f04-evaluate-integration/**`
  (7 files), the four pre-authorized guard pins (barrel **7 → 9**, flat `src` 13 → 15, `src/rules`
  48 → 50, `./rules` arm tightened to "exactly `./rules/registry` exporting only `RULES`",
  `workspace-contract` 57/59 → 59/59 — exact/stricter, before → after per arm) and its report;
  `tests/f01/lib.mjs` untouched. Rulings: REQ-F04-3 draft pass-through **ACCEPT as documented** (rule
  drafts unchanged, `validateAdjustment`/`applyAdjustment` stay the caller's step); **`B-08-04` CLOSED**
  (`repeat_week` copies keep the DR-100 A pace/intensity exemption in the property suite, every other
  guardrail still asserted, no copied target faster than the allowance shown); `B-08-06`/`B-08-09` unchanged (later config pass);
  `tests/f01/clean-clone.test.mjs` not run, no mutation testing — fresh clone and full Phase 01–08
  regression ride on the DR-98 **one** phase-end pass. **F04 commit AUTHORIZED → `B-08-11`** (`phase-08:
  evaluate, rule registry, final barrel [F04]`, explicit paths only, never `git add -A`); F01/F02/F03
  commits landed (`51dc69d`, `d6c8c29`, `89f9de7`). **New: `B-08-12`** = the DR-98 phase-end pass (one
  cross-phase guard re-pin pass + one fresh clone + one full Phase 01–08 regression + PM phase report/gate,
  then stop for owner review). **All four Phase 08 features ACCEPT; F04's rework budget unspent; next =
  `B-08-11` commit, then `B-08-12` phase-end pass.**

- **F03 ACCEPT (rework loop 0)** (`features/F03-readiness-and-r15-r22-gate.md`, DR-104): QA **PASS**,
  **0 blocker / 0 major / 0 minor**, **AC-F03-1…9 all PASS**; F03 acceptance **12 files / 49 tests ×2**
  (cap 50) + **1** guard file 17/17 ×2; phase-08 runner **32 files / 147 tests ×2** (F01 50, F02 48,
  F03 49); F01 source pins **11/11 ×2**, F02 source pins **22/22 ×2**, `tests/f01/workspace-contract`
  **59/59 ×2** (DR-103 pins applied exact/stricter, before → after per arm in the QA report, all
  `deepStrictEqual` sets kept); coach-engine colocated **30 files / 156 tests** (was 101); root
  install/lint/format 0, typecheck **8** `Done`, `pnpm test` **141 files / 2762 tests** ×2 `NODE_ENV`,
  build 0 (precache 8 / 973.70 KiB). Scope held: `src` **13** flat + **48** `src/rules`; dev wrote only
  F03 Allowed Files; QA wrote only `tests/phase-08/f03-readiness-r15-r22/**` (16 files), the two DR-103
  pins, the pre-authorized `workspace-contract` arm and its report; `tests/f01/lib.mjs` untouched.
  Rulings: dev Known Gap 1 (`LOWER_BODY_EXERCISE_PATTERN` in `rules/strength-helpers.ts`, no
  `ENGINE_CONFIG` key) **ACCEPT AS-IS → `B-08-09`** (later F01/PM config pass, same class as `B-08-06`);
  the two frozen module-local threshold objects (`REVIEW_SERIES_THRESHOLDS`, `STRENGTH_THRESHOLDS`)
  **ACCEPT AS-IS** under **`B-08-06`** extended; dev Known Gap 3 (`format:check` on 12 QA-owned files)
  **CLOSED** (QA formatted them; root `format:check` 0); `tests/f01/clean-clone.test.mjs` not run — the
  fresh clone and the Phase 01–08 regression ride on DR-98's **one** phase-end pass. **F03 commit
  AUTHORIZED → `B-08-10`** (`phase-08: readiness and rules R15-R22 [F03]`, explicit paths only, never
  `git add -A`). Open backlog: `B-08-01`/`B-08-08`/`B-08-10` (commits, explicit paths and order),
  `B-08-06` (extended, accepted as-is), `B-08-09` (new, as-is), `B-08-04` (bound note for F04 QA);
  `B-08-07` closed. **F03's rework budget unspent; next feature F04.**

- *(Superseded — F03 pre-gate amendment, DR-103; kept as history.)* **F03 pre-gate amendment — DR-103 (no gate yet; F03 in progress, QA round pending).** Two
  **phase-08** QA source pins that F03 legitimately invalidates are **QA-owned for exact/stricter
  updates only**: `tests/phase-08/f01-engine-foundation/f01-source-pins.test.mjs` and
  `tests/phase-08/f02-r01-r14/f02-source-pins.test.mjs` (neither was named in the F03 card — PM
  omission). Authorized arms: barrel runtime **6 → 7** (`computeReadiness`) + readiness types, flat
  `src` **11 → 13** (`readiness.ts`, `readiness.test.ts`), flat `src/rules` exact inventory **+18**
  (8 R15–R22 pairs + `strength-helpers{,.test}.ts`; dir 48 files). All `deepStrictEqual` exact sets
  kept; nothing deleted, lowered, skipped or regex-widened; only those two files; F02-only arms
  (R01–R14 contract, purity, threshold sourcing, no `./rules` re-export) intact. `tests/f01/
  workspace-contract.test.mjs` coach-engine `src`/import arms stay pre-authorized additively
  (DR-96/DR-98); `tests/f01/lib.mjs` untouched; no other `tests/**`, production, config or manifest
  change; no REQ/AC/threshold/cap moves. **QA instruction:** apply both pins before the F03 gates,
  report a before → after diff per arm, and confirm green F03 suite + pins + workspace-contract +
  root gauntlet. Carried to the F03 gate: dev Known Gap 1 (`LOWER_BODY_EXERCISE_PATTERN` in
  `strength-helpers.ts`, no `ENGINE_CONFIG` key) and gap 3 (`format:check` on 12 untracked QA-owned
  F03 test files). Open backlog unchanged: `B-08-01`/`B-08-08` (commits), `B-08-06` (accepted as-is).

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
- Decisions **DR-100 … DR-103** recorded at the gates/amendments: DR-100 F01 ACCEPT, DR-101 F02 SEND BACK
  (rework loop 1), DR-102 F02 ACCEPT at round 2 (commit `B-08-08`), **DR-103** F03 pre-gate amendment
  (the two phase-08 QA source pins QA-owned for exact/stricter F03 updates); **DR-104** F03 ACCEPT
  (rework loop 0, `B-08-09` as-is config gap, `B-08-10` F03 commit); **DR-105** F04 ACCEPT (rework loop
  0, all four features ACCEPT, `B-08-04` closed, REQ-F04-3 draft pass-through accepted as documented,
  `B-08-11` F04 commit, `B-08-12` the DR-98 phase-end pass).
- Phase-end (DR-98, `B-08-12`): one cross-phase guard re-pin pass, one fresh clone, one full Phase 01–08
  regression, then one PM phase report/gate and stop for owner review. **No phase-end item was claimed at
  any feature gate; the whole pass sits here.**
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
