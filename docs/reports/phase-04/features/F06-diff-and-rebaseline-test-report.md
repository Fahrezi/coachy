# F06 Test Report — `diffPlans(a, b)` and `rebaselinePlan(plan, newVdot, now)`

## Scope

Phase 04 **F06** — `diffPlans(a, b)` and `rebaselinePlan(plan, newVdot, now)`
(`docs/reports/phase-04/features/F06-diff-and-rebaseline.md`, REQ-F06-1 … REQ-F06-10, AC-F06-1 …
AC-F06-10; `COACH_APP_BUILD_PLAN_V2.md` §4.3 / §4.2 item 6; DR-50 §A9-§A10, DR-49, DR-51, DR-52 G,
DR-55 C, DR-60 A, DR-61 N-05).

Acceptance tests were written **before** reading `packages/planner/src/{diff,rebaseline}.ts`, from the
card's requirements, ACs and DR-50 §A9/§A10 only. The implementation was read afterwards, only to look
for coverage gaps; that produced three additive test groups (see §"Post-read additions").

New suite: `tests/phase-04/f06-diff-and-rebaseline/**` — 8 files / **156** tests
(`helpers.ts`, `f06-diff`, `f06-rebaseline-frozen`, `f06-rebaseline-future`, `f06-envelope`,
`f06-input-contract`, `f06-determinism-purity`, `f06-barrel`, `f06-bite-controls`).

## Environment

- clean clone: **no** (F06 is uncommitted at HEAD `cef4551`; working tree carries the delivery + this QA
  pass, exactly as at the F01–F05 gates)
- branch/commit: `phase-04-planner` @ `cef4551` + F06 working tree
- runner: `pnpm vitest run --config tests/phase-04/vitest.config.ts` (isolated, DR-51 A); root gates from
  the repo root; `node --test` suites as listed
- `packages/planner/src` = exactly **17** files; barrel runtime surface = exactly **9** names
- tool chain as pinned (`pnpm` 10.18.0 / vitest 3.2.7 / TypeScript from the root dev dependency)

## Acceptance Evidence

All commands were run by QA in this pass; every number is **as measured**.

| Criterion | Test or command | Result | Evidence |
|---|---|---|---|
| AC-F06-1 — `diffPlans`: identical, changed pace/distance/week field, added/removed session, correct `null` side | `f06-diff.test.ts` (26 tests) | PASS | `diffPlans(a, deepCopy(a))` → `{identical: true, changedWeeks: []}`; a +1 s/km pace → one week `3`, `change: 'changed'`, `sessions: [ {sessionId, day, change: 'changed', changedFields: ['targets'], before/after deep copies} ]`; `plannedDistanceM` → `['plannedDistanceM']`; `date`/`kind`/`title`/`targets`/`strengthTemplate` → exactly that one field; two-field change → `['plannedDistanceM','targets']` (sorted); week `phase`/`startDate`/`plannedKm`/`isRecovery` → week `changedFields: [field]` with `sessions: []`; added session → `change 'added'`, `before null`; removed → `after null`; **added/removed week** → `change 'added'/'removed'`, `before/after null`, sessions listed, `startDate` from the present side; a session moved to another day → `removed` + `added` (identity is `(day, slot, id)`). |
| AC-F06-2 — determinism, order (`weekNo`; `(day, slot, id)`), deep copies, inputs never mutated | `f06-diff.test.ts` | PASS | changed weeks `[3, 17, 28]` from changes applied 28 → 3 → 17; sessions ordered `mon, tue, wed` and by ascending id within one day/slot (fixture ids ascend with the day so both keys are pinned at once); two calls → identical `JSON`; mutating `weekDiff.before/after` down to `targets[0].label`/`paceSecPerKm` leaves both plans byte-identical; a **deeply frozen** pair is accepted and unchanged. |
| **AC-F06-3 — the headline test: `rebaselinePlan` never changes past weeks** | `f06-rebaseline-frozen.test.ts` (16 tests) | PASS | built-in template + Appendix A owner profile + `now = '2026-11-23'` → 30-week plan; `now` = week 15 start (mid-plan), `newVdot = 32`: every week with `startDate <= now` (15 weeks) `JSON`-identical (ids, order, `plannedKm`, `isRecovery`, targets) and absent from `diff.changedWeeks`; `diff.changedWeeks` equals an independently computed "future weeks whose paces actually move" list; `diff` `JSON`-equals `diffPlans(plan, newPlan)`; the same with `newVdot = 27` (past frozen, future strictly slower). `now` inside a week (start + 2 days) freezes the whole week. |
| AC-F06-4 — future weeks move: six VDOT tokens re-resolved, `goal`/`current_race` untouched, nothing else moves | `f06-rebaseline-future.test.ts` (14 tests) | PASS | every future target equals `trainingPaces(32)[field] + offset` (offsets `+5 s`, `-10 s`, `-30 s` proven: `threshold+5s` = `threshold` + 5, `marathon-10s` = `marathon` − 10); `goal` `{343}` and `current_race` `{300}` come back byte-equal; `plannedDistanceM`, `kind`, `title`, `date`, `day`, `slot`, `templateSessionId`, `strengthTemplate`, `plannedKm`, `phase`, `isRecovery`, ids and week order unchanged over all 30 weeks; strength sessions byte-identical; a future week whose only targets are `goal` is reported unchanged; fixed test sessions keep distance/kind/title/labels. |
| AC-F06-5 — envelope | `f06-envelope.test.ts` (7 tests) | PASS | `id`, `schemaVersion`, `createdAt`, `deletedAt`, `templateId`, `inputHash` verbatim; `version === plan.version + 1`; `updatedAt === `${now}T00:00:00.000Z``; same week count/order; `planSchema.safeParse(newPlan).success === true`; `diff` deep-equals `diffPlans(plan, newPlan)`; result graph shares no object with the input (mutating it writes nothing through); `version 1_000_000 → 1_000_001`, `MAX_SAFE_INTEGER − 1 → MAX_SAFE_INTEGER`, `MAX_SAFE_INTEGER` throws; a non-number `version` is a `RangeError`, never `TypeError`. |
| AC-F06-6 — after the race nothing changes; before the first week all weeks re-pace | `f06-rebaseline-frozen.test.ts` | PASS | `now` = last week's Sunday → `diff.identical === true`, `changedWeeks === []`, `newPlan.weeks` byte-equal, `version + 1`, `updatedAt` set; `now = '2030-01-01'` (after the race) → same; `now` = plan start − 1 day → no past weeks, every week re-paced, `futurePaceViolations ≡ []`, `diff` = the computed future list. `now` = a week start date → that week frozen, the next one future; `now` = start ± 1 day → future / frozen respectively. |
| AC-F06-7 — labels are self-describing pace tokens; unparseable label → `RangeError` naming it | `f06-rebaseline-future.test.ts` | PASS | every label of the owner plan parses via `parsePaceToken` and is ≤ 50 chars; every template-derived label's base is one of the template's own pace tokens (offset form preserved); round-trip through `rebaselinePlan` re-resolves each future label; hand-edited `qa-bogus-label` → `RangeError` whose message contains the label; empty label → `RangeError`; `<script>alert(1)</script>` → `RangeError` carrying the payload as plain text (`parsePaceToken` → `null`); no `new RegExp` / `eval` / `Function` in either new module. |
| AC-F06-8 — fail-closed inputs, `RangeError` never `TypeError`, model `RangeError` propagates, inputs not mutated | `f06-input-contract.test.ts` (56 tests) | PASS | 11 invalid `now` values (`''`, `'not-a-date'`, `'2026-13-01'`, `'2026-02-30'`, ISO instant, padded, number, `null`, `undefined`, `Symbol`, object) → `RangeError` matching `/now/i`; 11 invalid `newVdot` (`0`, `-1`, `NaN`, `±Infinity`, `'32'`, `null`, `undefined`, `Symbol`, `true`, `[32]`) → `RangeError` matching `/vdot/i`; 9 non-Plan plans (`null`, `undefined`, `42`, `'plan'`, `{}`, missing/non-array/empty `weeks`) → `RangeError` matching `/plan/i`; 5 schema-invalid plans (`version 0`, `plannedKm -1`, `paceSecPerKm 0`, strength session without template, missing `templateId`) → `RangeError` `/plan/i`; 3 invalid week `startDate` → `RangeError` `/startDate/i`; `diffPlans` with `a`/`b` = `null`/`undefined`/`42`, missing `weeks`, week without `sessions` → `RangeError` naming `a`/`b`; `newVdot 1e9`/`1e12` → the model's `RangeError` propagates untouched (no clamp); `rep-600s` at VDOT 85 (negative pace) → `RangeError` (lower bound of the `[1, 3600]` guard is reachable); 6 hostile labels (`<script>`, `eval("1")`, `easy_slow\u0000`, `threshold+601s`, `sprint`, `''`) → `RangeError`, `parsePaceToken` `null`, input byte-identical; every failure path leaves the plan byte-identical; **no case raised a `TypeError`**. |
| AC-F06-9 — determinism, 8 `NODE_ENV × TZ` combinations, purity, no `any` | `f06-determinism-purity.test.ts` (21 tests) | PASS | two calls with the same `newVdot`/`now` → byte-identical `newPlan` **and** `diff`; `rebaseline.ts` compiled out of tree with the repo `tsc` and evaluated in **8** child processes (4 `NODE_ENV` × 2 `TZ`) → identical payloads, each child echoing the `TZ`/`NODE_ENV` it saw (matrix not vacuous), equal to the in-process result; exact flat **17**-file `src` set with the **8** production / **9** colocated split; the 19-pattern purity table (18 F01 patterns + dynamic `RegExp`) clean as raw text on all 8 modules, clean on the 9 tests after literal/comment stripping, with 10 planted-code bite controls still firing; `diff.ts`/`rebaseline.ts` never mention `Date`; AST import allowlist (`@coach/shared`, `@coach/fitness`, relative, `vitest` in tests, the one `node:fs` seam) clean, `zod`/`dexie`/`hono`/`node:` rejected with bite control; no `: any`/`as any`/`<any>`/`any[]` in the four new files. |
| AC-F06-10 — barrel gains exactly `diffPlans` + `rebaselinePlan` + the three types | `f06-barrel.test.ts` (8 tests) + `tests/f01` + `packages/planner/src/index.test.ts` | PASS | `Object.keys(barrel).sort()` = exactly `['PLANNER_LIMITS','TemplateValidationError','diffPlans','evaluateExpression','generatePlan','parseExpression','parsePaceToken','parseTemplate','rebaselinePlan']` (9, `toHaveLength(9)`); both functions identical references to the module exports; barrel lines all relative re-exports of `./diff`/`./rebaseline` including `PlanDiff`/`WeekDiff`/`SessionDiff`; the dev-owned `index.test.ts` carries the same exact 9-name array; `WeekDiff`/`SessionDiff` key sets exactly as contracted; `tests/f01` **78/78** (measured, zero `not ok`) with the exact flat **17**-file `src` set and surface **9**. |
| Rebaseline safety-critical — mutation evidence (not part of an AC) | throwaway copy of the tree in the session scratchpad, one source mutant at a time, F06 suite re-run | PASS (suite kills each mutant) | base copy (unmutated) **156/156**; **M1** `week.startDate <= now` → `<` (in-progress week re-priced): **7 failed / 149 passed** (AC-F06-3 headline, the boundary arm, the "unchanged future week" arm, the diff-equality arm, 3 bite controls); **M2** `version: nextVersion` → `plan.version`: **6 failed / 150 passed** (AC-F06-5 ×2, AC-F06-6 ×2, idempotency, bite control); **M3** drop the label offset (`lookup(field) + token.offsetSeconds` → `lookup(field)`): **4 failed / 152 passed** (offset-label arm, both boundary "future re-priced" arms, the guard arm); restored copy green **156/156**. The repository itself was never mutated. |

### Additional F06-side checks in the suite

| Check | Result | Evidence |
|---|---|---|
| `generatePlan` output-neutral — no F05 snapshot regeneration | PASS | the F05 owner snapshot (`tests/phase-04/f05-builtin-template/owner-plan.snapshot.json`, 75 222 B, untouched: absent from `git status`) equals the freshly generated owner plan byte for byte; `f05-owner-snapshot.test.ts` 22/22 |
| Purity of the rebaseline call (no hidden state) | PASS | a deeply frozen plan is accepted; the input is byte-identical after the call; a second call is idempotent in paces with only `version`/`updatedAt` moving; `generatePlan` regenerates byte-identically after a rebaseline |
| Checker bite controls (frozen / non-pace / future-pace / envelope) | PASS | 8 tests: the clean pair is reported clean, then a 1 s/km past-week move, past `plannedKm`/id move, a future week kept at the old pace, a "helpfully" re-priced `goal`, a moved distance/title/date/phase/isRecovery, and version/updatedAt/id/inputHash/week-count/week-order mutants are each reported; the mutants are in-memory only |

## Post-read additions (coverage gaps found by reading the implementation)

Written **after** the delivered code was read, purely additive, still from the card's contract:

1. `diffPlans` fail-closed arms (REQ-F06-9 "plan not a `Plan` shape"; card Interface Contract) — the
   implementation does guard `a`/`b` with a `typeof`/shape check, so the contract is now pinned
   (`RangeError` naming `a`/`b`, never `TypeError`, inputs untouched).
2. Whole-week `added` / `removed` diffs (REQ-F06-2's `WeekDiff.change` union) and the
   "session moved to another day = removed + added" identity rule.
3. `planSchema`-invalid plans (`version 0`, negative `plannedKm`, `paceSecPerKm 0`, a strength session
   without a template, a missing `templateId`) → `RangeError` naming `plan`.

These change no earlier assertion and add no tolerance.

## Adaptations — DR-55 C authorized QA-only pin updates (before → after)

Five conditions of DR-55 C: **(1) exact sets** — every edited array is still a flat exact
`toEqual`/`deepStrictEqual`/`length` pin (no wildcard, no `>=`, no "contains at least", nothing derived
from the filesystem or from the module's own exports); **(2) no deletions/skips/loosening** — no
assertion deleted, commented out, `skip`/`todo`/`only`, early-returned or swallowed, no
tolerance/threshold/timeout changed, no allowlist widened beyond this card's enumerated paths, and no
assertion that is not a point-in-time fact touched (the only non-value edits are title/comment text,
reported below); **(3) new symbols pinned** — `diffPlans`, `rebaselinePlan` added to **every** exact
runtime-surface/barrel array (`f01`, `f02`, `f03`, `f04`; `f05` carries none) and `diff{,.test}.ts` +
`rebaseline{,.test}.ts` to **every** exact file set; **(4) bite controls preserved and still biting** —
the planted `packages/planner/src/extra.ts` mutant, the `node:path`-in-seam / `node:fs`-in-module
proofs, the 19-pattern purity controls and the AST-import controls all still fire (measured green in
`f01-guard-bite` 8/8, `f05-scope-seam` 19/19, `f01-package-and-purity` 17/17); **(5) diffs reported**
below for PM review.

| File | Assertion | Before → after |
|---|---|---|
| `tests/f01/workspace-contract.test.mjs` | planner exact `src` `deepStrictEqual` (flat, no subdirectories) | 13 names → **17** (`+diff.test.ts`, `+diff.ts`, `+rebaseline.test.ts`, `+rebaseline.ts`) |
| same | title / flat-message text | "src contains exactly the thirteen F05 files" → "… seventeen F06 files"; "must stay flat at F05" → "… at F06"; F06 comment added |
| `tests/phase-04/f01-…/f01-package-and-purity.test.ts` | `SRC_FILES` (both arms: `readdirSync`, `listFiles`, virtual-probe arm) | 13 → **17** (same four names) |
| same | `PRODUCTION_MODULES` (exact) | 6 → **8** (`+diff.ts`, `+rebaseline.ts`) |
| same | `COLOCATED_TEST_FILES` (exact) | 7 → **9** (`+diff.test.ts`, `+rebaseline.test.ts`) |
| same | describe/it text only | "thirteen-file Phase 04 set" → "seventeen-file Phase 04 set"; "exactly the thirteen F05 files" → "exactly the seventeen F06 files"; "six production modules and the six colocated tests" → "eight production modules and the nine colocated tests"; two module-count titles |
| `tests/phase-04/f01-…/f01-barrel.test.ts` | exact runtime surface array | 7 → **9** (`+diffPlans`, `+rebaselinePlan`); title "seven … after F04 (1 → 7)" → "nine … after F06 (1 → 9)" |
| `tests/phase-04/f01-…/f01-guard-bite.test.ts` | **title text only** ("an extra src file … fails the exact thirteen-file pin") | 13 → **17** in the title; assertions unchanged |
| `tests/phase-04/f02-…/f02-barrel.test.ts` | `RUNTIME_SURFACE` (identity arm + dev-owned `index.test.ts` array arm) | 7 → **9**; the dev-array name list gains `diffPlans`, `rebaselinePlan`; two titles |
| `tests/phase-04/f02-…/f02-scope-boundary.test.ts` | `SRC_FILES` | 13 → **17** |
| same | `ALLOWED_PRODUCTION_PATHS` | 14 → **18** (`+packages/planner/src/diff.ts`, `+…/diff.test.ts`, `+…/rebaseline.ts`, `+…/rebaseline.test.ts` — all four are F06's own Scope In) |
| same | title | "exact flat 13-file Phase 04 set (F02 + F03 + F04 + F05)" → "exact flat 17-file Phase 04 set (F02 … F06)"; "exactly the thirteen files" → "seventeen" |
| `tests/phase-04/f03-…/f03-barrel.test.ts` | exact runtime surface array + `toHaveLength(7)` | 7 → **9** / `toHaveLength(7)` → `toHaveLength(9)`; two titles |
| `tests/phase-04/f03-…/f03-purity.test.ts` | `PRODUCTION_MODULES` / `SRC_FILES` / `COLOCATED_TEST_FILES` | 6 → **8** / 13 → **17** / 7 → **9**; three comments/titles |
| `tests/phase-04/f03-…/f03-scope-boundary.test.ts` | `SRC_FILES` / `ALLOWED_PRODUCTION_PATHS` | 13 → **17** / 9 → **13** (same four F06 paths); two titles |
| `tests/phase-04/f04-…/f04-barrel.test.ts` | exact runtime surface array + `toHaveLength(7)` | 7 → **9** / `toHaveLength(7)` → `toHaveLength(9)`; two titles |
| `tests/phase-04/f04-…/f04-determinism-purity.test.ts` | `SRC_FILES` / `PRODUCTION_MODULES` / `COLOCATED_TEST_FILES` | 13 → **17** / 6 → **8** / 7 → **9**; comment + title |
| `tests/phase-04/f05-…/f05-scope-seam.test.ts` | `plannerFiles` length pin (point-in-time) | `toHaveLength(13)` → `toHaveLength(17)`; title "exactly 13 files" → "exactly 17 files" |

**Not edited (out of scope):** production code, `templates/**`, root configs, `tests/f01`'s other files,
`tests/f02…f07/**`, `tests/f04/**`, `tests/phase-02/**`, `tests/phase-03/**`, every AC, tolerance,
threshold and guardrail. **The F05 owner snapshot was NOT regenerated** — REQ-F06-7's label form is
already the delivered behaviour (`generate-plan.ts` untouched) and the snapshot still matches byte for
byte, which is the F06-side finding the snapshot rule (DR-61 N-05) asks for.

## Extra Checks

- **security/XSS:** labels are data only — `<script>alert(1)</script>`, `eval("1")`, `easy_slow\u0000`,
  `threshold+601s`, `sprint` and `''` are all rejected by `parsePaceToken` and surface as a `RangeError`
  carrying the payload as plain truncated text; no dynamic `RegExp`, no `eval`, no `Function`, no
  `dangerouslySetInnerHTML`/`innerHTML`/`window.`/`document.` anywhere in `packages/planner/src`
  (19-pattern table with bite controls). Input echo is bounded (120 chars, control characters masked).
- **offline / 375 px:** not applicable — no UI, no network, no I/O in either module (no `fetch`,
  `XMLHttpRequest`, `node:` import, `console.`).
- **privacy invariants:** no logging, no clock (`now` is the only date input; `diff.ts`/`rebaseline.ts`
  never mention `Date`), no randomness, no storage, no network; the plan carries no health record
  (unchanged contract), and the only identity field (`inputHash`) is preserved verbatim, never recomputed.
- **regression** (see §"Measured runs"): `tests/f01` 78/78, `tests/f04` 121/121, `tests/f05` 89/89,
  `tests/f06` 56/56, `tests/f07` 56/56, phase-02 node 265/265 + isolated Vitest 47/2371, phase-03
  isolated 44/742 + node 71 suites / 207 tests, planner project 9/466, root gates green.
- **red-first / mutation:** the delivered code already existed when QA ran, so red-first is shown by
  source mutation instead (§AC table "mutation evidence"): three delivered-code mutants are each killed
  by the suite, and the restored copy is green. Disclosed honestly: the very first suite run had **6**
  reds — all six were **QA fixture bugs of my own** (a date mutation that happened to equal the natural
  date, a stripped-text `node:` control that cannot match by construction, an env-matrix expectation
  compared as an object instead of its serialization, an id/day pairing in the ordering fixture, a
  deep-copy arm mutating a strength session that has no targets, and a `toHaveLength(30)` expectation
  where one week's targets are all `goal` and therefore legitimately unchanged). All six were fixed in
  QA-owned test code only; **no delivered-code defect was found by any arm at any point.**
- **flakiness classification:** see `D-04-F06-1` (pre-existing F01 QA arm, intermittent under the full
  parallel runner, green isolated 3/3 and green in 19 subsequent full runs).

## Measured runs

| Command | Result |
|---|---|
| `pnpm vitest run --config tests/phase-04/vitest.config.ts f06-diff-and-rebaseline` ×**3** (isolated) | **8 files / 156 tests, 156/156 green, 3/3 runs, zero flakes** |
| `pnpm vitest run --config tests/phase-04/vitest.config.ts` (full, isolated) ×**22** | **47 files / 1085 tests**; 20 runs **1085/1085**; 2 runs **1084/1085** — one red on the pre-existing `f01-package-and-purity › typechecks a virtual planner module` arm (`D-04-F06-1`); that file isolated 17/17 ×3 |
| `node --test tests/f01/*.test.mjs` | 78 tests, **78/78**, 0 `not ok` |
| `node --test tests/f04/*.test.mjs` | 121 tests, **121/121**, 0 `not ok` |
| `node --test tests/f05/*.test.mjs` | 89 tests, **89/89**, 0 `not ok` |
| `node --test --test-concurrency=1 tests/f06/*.test.mjs` / `tests/f07/*.test.mjs` | 56/56 and 56/56, 0 `not ok` |
| `node --test tests/phase-02/**/*.test.mjs` | 69 suites / 265 tests, **265/265**, 0 `not ok` |
| `pnpm vitest run --config tests/phase-02/vitest.config.ts` (isolated) ×4 | 47 files / **2371/2371** in the 3 serial runs; one run executed concurrently with the phase-03 property suite measured 2369/2371 (load-sensitive, `B-02-22` class, not reproducible serially — disclosed) |
| `pnpm vitest run --config tests/phase-03/vitest.config.ts` (isolated) | 44 files / **742/742** |
| `node --test tests/phase-03/**/*.test.mjs` | 71 suites / **207/207**, 0 `not ok` |
| `pnpm vitest run --config vitest.config.ts packages/planner` | 9 files / **466/466** (diff 27, rebaseline 66 included) |
| `pnpm install --frozen-lockfile` | 0 (`Lockfile is up to date … Already up to date`, `Done in 504ms`) |
| `pnpm lint` | 0 (`> eslint .`, no findings) |
| `pnpm typecheck` | 0 — **8** `Done` (`apps/api`, `apps/web`, `packages/{agent,coach-engine,shared,storage,fitness,planner}`) |
| `pnpm test` ×4 `NODE_ENV` (unset / `development` / `test` / `production`) | **64 files / 1951 tests** passed in all four |
| `pnpm format:check` | 0 (`All matched files use Prettier code style!`; the new F06 QA files were formatted with `prettier --write` on QA-owned paths only) |
| `pnpm build` | pinned baseline: `dist/index.html 0.57 kB │ gzip 0.34 kB`, `dist/assets/index-By-q5NCC.css 7.22 kB`, `dist/assets/index-CT6Zp-1k.js 348.14 kB │ gzip 108.18 kB`, precache 7 entries (347.71 KiB) |
| `git status --porcelain` (production roots) | only the card's allowed files: `M packages/planner/src/index.ts`, `M packages/planner/src/index.test.ts`, `?? …/diff{,.test}.ts`, `?? …/rebaseline{,.test}.ts`; **no** `generate-plan.ts`, `config.ts`, manifest, lockfile, template or root config change |

## Defects

| Id | Severity | Spec ref | Repro | Expected vs actual |
|---|---|---|---|---|
| `D-04-F06-1` | minor (QA-owned, **pre-existing**, not F06 code) | DR-57 D(2)-(3) / `B-02-22` class | `pnpm vitest run --config tests/phase-04/vitest.config.ts` (full, isolated). Observed **2 of 22** invocations: `f01-planner-skeleton-and-workspace-links/f01-package-and-purity.test.ts › AC-F01-1 / DR-49 B — … › typechecks a virtual planner module importing both workspace packages (strict)` fails (1084/1085). Isolated (`… f01-package-and-purity`) **17/17 ×3 green**; the fetched-from-disk arm is **byte-unchanged** by this pass (`git diff` touches only `SRC_FILES`/`PRODUCTION_MODULES`/`COLOCATED_TEST_FILES` and titles); the same arm was green at the F01–F05 gates and in the **19** subsequent full runs. | Expected: the arm is green in every isolated run (it is). Actual: intermittently red under the full parallel runner (a `ts.createProgram` diagnostic under load). The two red runs were not captured with their assertion text — disclosed as measured. No assertion, timeout or pin was changed to make it go away (forbidden by DR-55 C(2)); it is reported for a PM ruling (`B-` item: headroom/serialization of that arm at the phase-regression pass, DR-57 D(4) form). |

**Notes (no defect, no action requested):**

- **N-01** — Dev assumption 6 refinement: the `[1, 3600]` s/km guard **is** reachable from below
  (`rep-600s` re-resolved at VDOT 85 gives a negative pace → `RangeError`, pinned in AC-F06-8); only the
  *upper* bound (3600) is unreachable through the delivered model. Mastered as measured, no criterion
  changed.
- **N-02** — An **empty** label reaches `planSchema` first, so its message names `plan` (schema path)
  rather than the label; AC-F06-7's "naming the label" arm is proven with a parseable-but-unknown label
  (`qa-bogus-label`) and the hostile payloads, all of which name the label. Both are `RangeError`s,
  fail-closed either way; recorded so the PM can decide whether the card wants the schema path
  distinguished.
- **N-03** — Session ordering: the delivered comparator compares `day`/`slot`/`id` as **strings**
  (`mon < sat < sun`), matching the card's literal `(day, slot, id)`. QA's ordering fixtures use
  weekdays where the string and chronological orders coincide (`mon < tue < wed`), so the pin does not
  depend on that reading; the delivered reading is consistent with the card.
- **N-04** — `diffPlans` does not run `planSchema` (deep validation belongs to `rebaselinePlan`), which
  the card leaves to REQ-F06-9's shape rule; QA pinned the shape rule it does implement (`RangeError`
  naming `a`/`b`) and no more.
- **N-05** — F06 is **output-neutral for `generatePlan`**: the F05 owner snapshot was **not** regenerated
  and still matches byte for byte. Nothing to record in the F06 gate beyond this sentence (DR-61 N-05).
- **N-06** — Cannot reproduce the developer's F05-snapshot / `tests/f01` red baseline because this QA
  pass already applied the authorized pin extensions; the measured post-pass numbers are above. The
  developer's other numbers reproduce exactly (planner project 466, `tests/f04` 121, `tests/f05` 89,
  phase-02 2371, phase-03 742, `pnpm test` 64/1951 ×4, build baseline).

## Verdict

**PASS WITH NOTES**

- **0 blocker / 0 major** / **1 minor** (`D-04-F06-1`, QA-owned pre-existing intermittent arm, not
  delivered F06 code).
- **AC-F06-1 … AC-F06-10 all PASS**; the headline test ("`rebaselinePlan` never changes past weeks",
  byte-identical `startDate <= now`, in-progress week included) passes at the mid-plan, week-start,
  ±1-day, all-future and all-past boundaries, with three delivered-code mutants killed.
- The DR-55 authorized pin extensions are applied to all **12** earlier files under conditions (1)-(5);
  no acceptance criterion, tolerance, threshold, guardrail or test count was lowered, no `skip`/`todo`/
  `only` exists in any QA file, and the F05 snapshot was not regenerated.
