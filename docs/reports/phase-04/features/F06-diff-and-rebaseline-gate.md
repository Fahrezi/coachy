# F06 Gate — `diffPlans(a, b)` and `rebaselinePlan(plan, newVdot, now)`

- Result: **ACCEPT**
- Rework loop: **0/3** (F06's loop is unspent; F04's loop 1 and F05's loop 0 stay closed)
- Evidence checked: `F06-diff-and-rebaseline-dev-report.md`, `F06-diff-and-rebaseline-test-report.md`
  (QA verdict **PASS WITH NOTES**), the QA-measured command table, and **PM source reads of the
  repository** (§2), not the reports alone
- Open defects: **none in the delivery.** `D-04-F06-1` (minor, **QA-owned, pre-existing**, not F06
  code) → **backlog `B-04-19`**, non-blocking (§3)
- Next: **F07 — `README.md` Phase 4 refresh (`B-03-01`)** — the last Phase 04 feature
- Records: **DR-62**

## 1. Decision

ACCEPT at rework loop 0. QA verdict **PASS WITH NOTES**, **0 blocker / 0 major / 1 minor**, and the
minor is a pre-existing QA-owned F01 arm, not delivered F06 code — the workflow rule for ACCEPT
(`PASS`/`PASS WITH NOTES` with no blocker/major; minors to `docs/reports/backlog.md`) holds, so
nothing is sent back and no rework round is consumed. Nothing is waived: **AC-F06-1 … AC-F06-10 all
PASS**, no criterion, tolerance, threshold, guardrail or test was lowered, and the two headline
contracts are proven behaviourally —

- **the frozen past (REQ-F06-4 / AC-F06-3):** every week with `startDate <= now` is `JSON`-byte
  identical (ids, order, `plannedKm`, `isRecovery`, targets) and absent from `diff.changedWeeks`, at
  the mid-plan, week-start, ±1-day, all-future and all-past boundaries, including the in-progress
  week and the recovery week the +10 %/recovery machinery would otherwise rewrite; the real owner
  plan (built-in template + Appendix A profile) shows **17 of 30 weeks frozen and byte-identical**
  with `changedWeeks` exactly `18…30`;
- **only paces move (REQ-F06-5/§4.3):** every future target equals `trainingPaces(newVdot)[field] +
  offset` for the six VDOT tokens (offsets `+5 / −10 / −30 s` proven), while `goal` and
  `current_race` come back byte-equal and distances, `kind`, `title`, `date`, `day`, `slot`,
  `templateSessionId`, `plannedKm`, `phase`, `isRecovery`, ids and week order are untouched over all
  30 weeks.

Three delivered-code mutants are killed by the suite (**M1** `<=` → `<` on the frozen-week rule:
7 failed / 149 passed; **M2** the version bump dropped: 6 failed / 150 passed; **M3** the label
offset dropped: 4 failed / 152 passed) and the restored copy is green **156/156** — the safety
boundary of this feature is guarded by tests, not by assertion.

## 2. Evidence checked (PM-read, not report-only)

| Fact | PM verification in the repository |
|---|---|
| `packages/planner/src` is exactly **17** files (13 → 17, DR-51 B) | Directory listing: config, pace-token, expression, parse-template, generate-plan, builtin-template.test, index + the four new `diff{,.test}.ts` / `rebaseline{,.test}.ts` = **17** `*.ts` |
| Barrel runtime surface is exactly **9** names (7 → 9) | `packages/planner/src/index.ts` value exports = `PLANNER_LIMITS`, `diffPlans`, `evaluateExpression`, `parseExpression`, `generatePlan`, `parsePaceToken`, `TemplateValidationError`, `parseTemplate`, `rebaselinePlan` — **9**; the three F06 types are type-only (`PlanDiff`, `SessionDiff`, `WeekDiff` on `./diff`) |
| Purity of the two new modules (REQ-F06-10) | `grep` over `diff.ts`/`rebaseline.ts` for `new Date`, `Date.now`, `Math.random`, `console.`, `from 'node:`, `performance.now`, `process.` → **no matches**; `rebaseline.ts` imports only `@coach/fitness` (`trainingPaces`, type), `@coach/shared` (`isValidLocalDate`, `planSchema`, types), `./diff`, `./pace-token` |
| `generatePlan` labels already carry the token **and** its offset (REQ-F06-7 needed no edit) | `generate-plan.ts:1118` `resolveTargets(session, paceSource)` → `:1123` `const label = segment.pace;` (the source token string, not a re-derived value); the test/TT branch at `:1498` supplies `goal`/`current_race` |
| F06 is **output-neutral for `generatePlan`** (DR-61 N-05) — no snapshot regeneration | `tests/phase-04/f05-builtin-template/owner-plan.snapshot.json` is present and the QA `f05-owner-snapshot` suite is **22/22** byte-equal greens; the dev report and the QA report both record that the file is absent from `git status`, and its 75 222 B content is unmoved. **No before → after report is owed** because nothing changed |
| QA suite shape | `tests/phase-04/f06-diff-and-rebaseline/` = `helpers.ts` + **8** test files (`f06-diff`, `f06-rebaseline-frozen`, `f06-rebaseline-future`, `f06-envelope`, `f06-input-contract`, `f06-determinism-purity`, `f06-barrel`, `f06-bite-controls`) — the report's "8 files / 156 tests" counts suite files (helpers excluded) |
| DR-55 pin extensions landed with the values claimed | `tests/f01/workspace-contract.test.mjs:526` `it('src contains exactly the seventeen F06 files', …)` (+ the `13 -> 17` comments at `:499/:524`); `f01-package-and-purity.test.ts:34` `SRC_FILES` extended to the 17 names (comment `:28-33` cites the card + DR-55 condition 1, "no wildcard, no prefix match, no `>=`, no length-only check"); `f06-barrel.test.ts:21-36` exact 9-name `RUNTIME_SURFACE` + `toHaveLength(9)` + the dev-owned `index.test.ts` array arm at `:131-134` |
| `D-04-F06-1` is **not** F06 code | `f01-package-and-purity.test.ts:519-543` is the F01 `typechecks a virtual planner module…` arm: `ts.createCompilerHost` + virtual `getSourceFile`/`fileExists`/`readFile` + `ts.createProgram` + `getPreEmitDiagnostics` → `expect(diagnostics).toEqual([])`. Its body is untouched by this pass (the edit is the `SRC_FILES`/`PRODUCTION_MODULES`/`COLOCATED_TEST_FILES` values and title text) |

**QA-measured numbers accepted as written** (already independently reproduced by QA from the card,
not taken from the dev report): F06 suite **8 files / 156 tests ×3 isolated, zero flakes**; the
isolated phase-04 runner **47 files / 1085 tests**, **20 of 22** runs `1085/1085` and **2 of 22**
`1084/1085` (only `D-04-F06-1`), that file isolated **17/17 ×3**; `pnpm test` **64 files / 1951
tests** ×4 `NODE_ENV` (planner **9 / 466**); `tests/f01` **78/78**, `tests/f04` **121/121**,
`tests/f05` **89/89**, `tests/f06` **56/56**, `tests/f07` **56/56**; `tests/phase-02`
**265/265** zero `not ok` + isolated **47 / 2371**; isolated Phase 03 **44 / 742** +
`node --test` **71 suites / 207 tests** zero `not ok`; install/lint/format 0, `pnpm typecheck`
**8** `Done`, `pnpm build` = pinned baseline. The one Phase 02 run at `2369/2371` was measured
concurrently with the Phase 03 property suite and is the recorded `B-02-22` load class — disclosed,
reproduced green serially, not a regression of this feature.

## 3. Rule on `D-04-F06-1` — backlog `B-04-19`, **not** a stabilization round now

**The defect.** `f01-package-and-purity › AC-F01-1 / DR-49 B … › typechecks a virtual planner module
importing both workspace packages (strict)` failed in **2 of 22** exhaustive-isolated phase-04 runner
invocations (`1084/1085`), green when isolated (**17/17 ×3**) and green in the **19** other full
runs. QA-owned file, pre-existing since F01, byte-unchanged by this pass, and no assertion, timeout
or pin was touched to make it go away.

**Ruling: ACCEPT F06 with the defect on the backlog, under the Phase 04 load-sensitive-guard policy
(F03 gate §4 / DR-57 D, `B-04-08`; `B-02-22` class).** Reasons, all evidenced:

1. **Not delivered code.** The arm is F01's `ts.createProgram` virtual-module probe; F06 touched only
   the three exact value arrays and title text in that file. A red there is a harness fact, not an
   F06 behaviour, and the same class is already recorded twice (`B-04-08`, `B-02-22`) with a policy.
2. **Non-deterministic and low-rate.** 2/22 ≈ 9 % under the full parallel runner, 0/19 in the runs
   that followed, 0/3 isolated. A stabilization round would have to reproduce it first; a fix
   applied blind (timeout bump, serialization, retry) is exactly what DR-55 C(2) and the DR-57 D
   policy forbid inside a feature pass.
3. **The gate is green in the form it was run** — the F06-owned suite ×3 and the file itself ×3; the
   two red runs are the pre-existing arm only, with the assertion text disclosed as not captured.
4. **No criterion depends on it.** AC-F06-9's purity/determinism evidence is the 19-pattern scan,
   the AST import allowlist and the 8-combination `NODE_ENV × TZ` matrix — all green — not this arm.

**Conditions (`B-04-19`, in force until closed):** the arm keeps its real assertion
(`expect(diagnostics).toEqual([])`, strict) and its bite control; **no** `skip`/`todo`/`only`, no
retry-to-green, no deletion, no assertion removed or lowered. Every subsequent phase-04 runner claim
is reported **as measured in both forms** (aggregate + the isolated per-file re-run of any red). The
**Phase 04 phase regression runs the phase-04 runner isolated** and, **if this arm reproduces there**,
QA may apply a **QA-only load-headroom fix to that one arm** — a `testTimeout` raise and/or
serialization of that file — with the real assertion kept, the bite control still biting, and the
before → after value reported; anything beyond that, QA stops and reports. If it does not reproduce
at the phase regression, the item closes on the recorded counts with no test edit.

## 4. Notes and dev assumptions ruled

**QA notes**

- **N-01** (the `[1, 3600]` s/km guard is reachable from below — `rep-600s` at VDOT 85 resolves
  negative → `RangeError`; only the *upper* bound is unreachable through the delivered model):
  **confirmed as measured.** REQ-F06-5 mandates the guard as written and the card forbids a clamp;
  the guard stays, and the dev report's Assumption 6 is narrowed to "the upper bound only". No
  criterion changes.
- **N-02** (an **empty** label is rejected by `planSchema` first, so the message names `plan`/the
  schema path rather than the label): **accepted, not a defect.** Fail-closed either way, and the
  validation order `plan → newVdot → now` is the declared contract (Assumption 5). AC-F06-7's
  "naming the label" arm is proven where it is meaningful — a parseable-but-unknown label
  (`qa-bogus-label`) and the hostile payloads (`<script>alert(1)</script>`, `eval("1")`,
  `easy_slow\u0000`, `threshold+601s`, `sprint`) all raise a `RangeError` naming the label, and none
  is echoed as HTML or executed. No card change; the ordering is recorded here as the contract.
- **N-03** (session ordering compares `day`/`slot`/`id` as **strings**, so `mon < sat < sun`): the
  literal reading of REQ-F06-2, **accepted as the contract**. The QA fixture deliberately avoids
  depending on the reading (weekdays whose string and chronological orders coincide). Forward note →
  **`B-04-20`** (a display card that wants weekday order must sort for display only).
- **N-04** (`diffPlans` guards the shape but does not run `planSchema`; deep validation belongs to
  `rebaselinePlan`): **accepted** — REQ-F06-9 assigns the deep parse to `rebaselinePlan`, and QA
  pinned exactly the shape rule that is implemented (`RangeError` naming `a`/`b`, never `TypeError`).
- **N-05** (output-neutral, snapshot not regenerated): **confirmed**, see §2. DR-61 N-05's standing
  rule is satisfied with no before → after because no legitimate change occurred; a silent
  regeneration did not happen either.
- **N-06** (QA cannot reproduce the dev's pre-pass red baseline because the authorized pin
  extensions are already applied): **accepted as the normal point-in-time effect**; QA reproduced
  every other dev number independently (planner project 466, `tests/f04` 121, `tests/f05` 89,
  phase-02 2371, phase-03 742, `pnpm test` 64/1951 ×4, build baseline).

**Dev assumptions 1-10** — all confirmed, none a card change:

1. `changedFields: readonly string[]` exactly as the printed Interface Contract, with REQ-F06-2's
   enumerations as the closed **value** sets (documented and pinned by both suites). *Accepted as
   the contract*; the narrower union suggested in Dev Known Gaps 4 is **not** required (the planner
   is a pure library whose consumers are Phase 8/9; the value sets are pinned by `toEqual`).
2. Session identity `(day, slot, id)` with a string comparison; a session moved to another day is
   `removed` + `added`; duplicate identities (unreachable from a schema-valid plan) pair one-to-one.
   *Accepted* (REQ-F06-1/2 verbatim; see N-03).
3. A whole-week add/remove reports `changedFields: []` and lists every session as `added`/`removed`,
   `startDate` taken from the present side. *Accepted as the PM default* for a case the card does
   not state (there is no second side to compare); recorded here so later consumers rely on it.
4. `diffPlans` type/shape guard only, no `planSchema` — *accepted* (see N-04).
5. Validation order `plan → newVdot → now`, `trainingPaces(newVdot)` resolved lazily and at most
   once, a model `RangeError` propagating untouched. *Accepted* (`B-03-03` "no clamp on the model's
   behalf" preserved; an all-past plan never touches the model).
6. The `[1, 3600]` guard stays even though only its lower bound is reachable today — *accepted* as
   the fail-closed rule REQ-F06-5 states (see N-01); it must not be dropped, and a future fitness
   model change is the only way it fires.
7. `version + 1` must stay a safe integer: `Number.MAX_SAFE_INTEGER` → `RangeError` naming
   `plan.version`, `MAX_SAFE_INTEGER − 1` increments, `-1` increments. *Accepted* — this is
   REQ-F06-9's own clause inside the planner and **not** a shared-schema ceiling, so **`B-02-10`
   stays discharged with no schema change**.
8. Idempotent in paces for the same `newVdot`/`now`, with `version`/`updatedAt` still moving —
   *accepted* (REQ-F06-8 documents the consequence explicitly).
9. `updatedAt = ${now}T00:00:00.000Z`, `createdAt` never moves, past weeks returned as schema-parsed
   copies, `newPlan` sharing no mutable object with the input — *accepted*.
10. `generate-plan.ts` untouched because the label already is the source token — *confirmed by PM
    read* (§2) and by the byte-locked F05 snapshot (22/22).

## 5. QA pin extensions (`DR-55` conditions (1)-(5)) — confirmed in writing

Twelve earlier QA files were extended for this feature (before → after per assertion is in the test
report; PM spot-read the two load-bearing ones, §2). **Condition (1) exact sets:** every edited array
stays a flat exact `toEqual`/`deepStrictEqual`/`length` pin — planner exact `src` **13 → 17**
(`+diff.test.ts`, `+diff.ts`, `+rebaseline.test.ts`, `+rebaseline.ts`), `PRODUCTION_MODULES` **6 → 8**,
`COLOCATED_TEST_FILES` **7 → 9**, `ALLOWED_PRODUCTION_PATHS` `+4` in the two scope-boundary suites
(all four paths are F06 Scope In), runtime surface **7 → 9** in the four barrel suites, the F05
scope-seam length pin **13 → 17**. **Condition (2) no deletions/skips/loosening:** no `skip`/`todo`/
`only`, no early return, no swallow, no tolerance/threshold/timeout change, no allowlist widened
beyond this card's paths; the only non-value edits are titles/comments, all reported. **Condition
(3) new symbols pinned:** `diffPlans` + `rebaselinePlan` in **every** exact barrel array (`f01`,
`f02`, `f03`, `f04`; `f05` carries none — correct, F05 added no runtime name) and the four new files
in **every** exact file set. **Condition (4) bite controls:** the planted `extra.ts` mutant, the
`node:path`-in-seam / `node:fs`-in-module proofs, the 19-pattern purity controls (10 planted-code
bites) and the AST-import controls all still fire (`f01-guard-bite` 8/8, `f05-scope-seam` 19/19,
`f01-package-and-purity` 17/17). **Condition (5):** the diffs are reported per assertion.

**Accepted QA test-code corrections:** the six self-inflicted first-run reds (date mutation equal to
the natural date, a stripped-text `node:` control that cannot match by construction, an env-matrix
comparison of an object instead of its serialization, an id/day pairing, a deep-copy arm mutating a
target-less strength session, a `toHaveLength(30)` expectation over a legitimately unchanged
`goal`-only week) were fixed **in QA's own files only**, self-disclosed, and no delivered-code
defect was found by any arm. This is the `D-04-F03-2` / N-12 class and is accepted.

## 6. Backlog changes at this gate

- **`B-04-19` (new, non-blocking)** — `D-04-F06-1`, above, with the load-headroom policy and the
  phase-regression escalation rule.
- **`B-04-20` (new, non-blocking)** — forward note: `PlanDiff` session ordering is string-lexicographic
  `(day, slot, id)` per REQ-F06-2 (`mon < sat < sun`); a Phase 9 diff-display card that wants weekday
  order must sort **for display only** and must not alter the diff contract.
- **`B-04-18` (new — F06 commit + fresh-clone re-check, AUTHORIZED)** — see §7.
- **Unchanged and non-blocking:** `B-04-05`, `B-04-06`, `B-04-08`, `B-04-09`, `B-04-11`, `B-04-12`,
  `B-04-13`, `B-04-14`, `B-04-15`, `B-04-16`. **Still due before the Phase 04 phase gate:**
  `B-04-01`, `B-04-02` (clone half), `B-04-03`, `B-04-04` (clone half), `B-04-07`, `B-04-10`,
  `B-04-17` **and `B-04-18`** — **one clone at the F06 HEAD closes all of them.** `B-02-08`'s Phase 4
  half stays **CLOSED**; `B-02-10` and `B-03-11` stay **discharged** (see Assumption 7).

## 7. `B-04-18` — F06 commit + fresh-clone re-check (AUTHORIZED)

F06 is **uncommitted** (QA Environment: "clean clone: no", HEAD `cef4551`). The orchestrator commits
**`phase-04: diff and rebaseline [F06]`** with **explicit paths only, never `git add -A`**
(`apps/web/.vite/`, `.openidea/` and the pre-existing `.commandcode/taste/taste.md` modification stay
out):

- `packages/planner/src/diff.ts`, `packages/planner/src/diff.test.ts`,
  `packages/planner/src/rebaseline.ts`, `packages/planner/src/rebaseline.test.ts`
- `packages/planner/src/index.ts`, `packages/planner/src/index.test.ts` (the additive 9-name array +
  the three type re-exports)
- the twelve extended QA pin files: `tests/f01/workspace-contract.test.mjs`,
  `tests/phase-04/f01-planner-skeleton-and-workspace-links/{f01-package-and-purity,f01-barrel,f01-guard-bite}.test.ts`,
  `tests/phase-04/f02-pace-tokens-and-expressions/{f02-barrel,f02-scope-boundary}.test.ts`,
  `tests/phase-04/f03-parse-template/{f03-barrel,f03-purity,f03-scope-boundary}.test.ts`,
  `tests/phase-04/f04-generate-plan/{f04-barrel,f04-determinism-purity}.test.ts`,
  `tests/phase-04/f05-builtin-template/f05-scope-seam.test.ts`
- `tests/phase-04/f06-diff-and-rebaseline/**` (QA's suite, incl. `helpers.ts`)
- the F06 reports (card, dev report, test report, this gate) and the PM doc updates

**Not in the commit (unchanged):** `packages/planner/src/{config,config.test,pace-token,pace-token.test,
expression,expression.test,parse-template,parse-template.test,generate-plan,generate-plan.test,builtin-template.test}.ts`,
`templates/**`, `packages/planner/{package,tsconfig}.json`, `pnpm-lock.yaml`, `packages/shared/**`,
`packages/fitness/**`, root configs.

Then QA's fresh `git clone` re-check at that HEAD — **one clone closes `B-04-01`, `B-04-02` (clone
half), `B-04-03`, `B-04-04` (clone half), `B-04-07`, `B-04-10`, `B-04-17` and `B-04-18`.** Expected
(F06-era, **these supersede the F05-era expectations** in the earlier rows — do not fail the clone
against a stale number): clone `git status --porcelain` empty before and after; `pnpm install
--frozen-lockfile` 0; `pnpm lint` 0; `pnpm format:check` 0; `pnpm typecheck` **8** `Done`; `pnpm test`
**64 files / 1951 tests** ×4 `NODE_ENV` (`packages/planner` **9 / 466**); `pnpm build` = pinned
baseline; `pnpm test:e2e` 0 (Phase 9 notice); `tests/f01` **78/78** (exact flat **17**-file planner
`src`, runtime surface **9**), `tests/f02` 38/38, `tests/f03…f07` **398/398** sequential
(`--test-concurrency=1`) → Phase 01 **514/514**, `tests/f04` **121/121**, `tests/f05` **89/89**;
`tests/phase-02` **265/265** zero `not ok` + isolated Vitest **47 / 2371**; isolated Phase 03
**44 / 742** + `node --test` **71 suites / 207 tests** zero `not ok`; isolated phase-04 runner
**47 files / 1085 tests** ×3, with `D-04-F06-1` reported in both forms if it reproduces
(`B-04-19`).

## 8. What did not move

No acceptance criterion, tolerance, threshold, guardrail, warning code or grammar changed at this
gate. `packages/planner` gains **exactly** the two runtime names and the three types the card
enumerates. `generatePlan` output is unchanged and the F05 snapshot is **not** regenerated. No
production code, test, config or git command was run by PM; no `OWNER_APPROVED.md` exists for Phase
04, nothing is merged, no milestone tag (`m1-ready` is only eligible after the Phase 11 owner
approval), and no escalation is open.
