# Phase 04 State

- Phase: 04
- Title: planner
- Branch: `phase-04-planner` (created from `integration` after the Phase 03 owner approval,
  `docs/reports/phase-03/OWNER_APPROVED.md`, 2026-12-17, "Approved. Continue to next phase. Recorded
  defaults accepted as documented.", authorized phase 04)
- Status: in_progress
- Current feature: **F05** — built-in `templates/marathon-2day-v1.{json,csv}` + owner plan snapshot
  (`features/F05-builtin-marathon-template.md`), **pending dev**. **F04 is ACCEPT** at rework loop 1
  (round 2, `features/F04-generate-plan-gate.md` §R2, **DR-59**): QA **PASS WITH NOTES**, 0 blocker /
  0 major, `D-04-F04-1` + `D-04-F04-2` **CLOSED**, `D-04-F04-3` **closed as a card clarification**
  (§R2.2). F03 is **ACCEPT** (round 2, its loop 1 closed).
- Feature order: F01, F02, F03, F04, F05, F06, F07
- Rework loop: **1/3 for F04 — spent and CLOSED at the round-2 ACCEPT.** F05 starts at loop **0**.
- Blocked: no
- Next: **orchestrator commits F04** (`phase-04: generate plan [F04]`, **`B-04-10` AUTHORIZED**,
  explicit paths only, **never `git add -A`**) and QA runs the fresh-clone re-check (expected numbers
  in §R2.4 of the F04 gate and in the `B-04-10` backlog row; **one clone closes `B-04-01`, `B-04-02`
  (clone half), `B-04-03`, `B-04-04` (clone half), `B-04-07` and `B-04-10`**). Then **F05 dev** from
  `features/F05-builtin-marathon-template.md`: expected planner `src` **12 → 13**
  (`packages/planner/src/builtin-template.test.ts`), runtime surface stays **7** names, `templates/**`
  is new and unpinned, and **`B-04-06` constrains the CSV** (no comma inside a cell, no quoting, no
  CRLF, no padding, exact header `week,day,kind,distance_km,segments`). Still open and due before the
  **Phase 04 phase gate**: `B-04-01`, `B-04-02` (clone half), `B-04-03`, `B-04-04` (clone half),
  `B-04-07` and `B-04-10` — **one clone closes all of them.** `B-04-08` (`D-04-F03-2`, the
  load-sensitive F01 guard-bite timeout) is **non-blocking** and its policy (isolated phase-04 runner,
  timeout unchanged, QA-only headroom raise authorized at the phase regression if it reproduces) is
  recorded in the F03 gate §4. `B-04-09` (no user-facing spike-week warning; Phase 8 R01 owner) and
  **`B-04-11`** (the `shrinkWeekToCap` retained class, accepted as clarified) stay **non-blocking**.

## F04 gate record round 2 (ACCEPT, rework loop 1 closed — DR-59, 2026-12-17)

- Gate `features/F04-generate-plan-gate.md` §R2 (+ §1-§7 as the round-1 record). QA verdict **PASS
  WITH NOTES**: **0 blocker / 0 major / 1 minor** (`D-04-F04-3`), **AC-F04-1 … AC-F04-14 PASS**;
  **`D-04-F04-1` and `D-04-F04-2` CLOSED**; F04 suite **11 files / 217 tests** green ×3; phase-04
  runner **34 files / 837 tests** green ×3; `pnpm test` **61 files / 1844 tests** ×4 `NODE_ENV`
  (planner **6 / 359**); `tests/f01` **78/78**, `tests/f04` **121/121**, `tests/f05` **89/89**,
  `tests/f02` 38/38, `tests/f03…f07` **398/398** sequential; phase-02 **265/265** zero `not ok` +
  isolated **47 / 2371**; isolated Phase 03 **44 / 742** + **71 suites / 207 tests** zero `not ok`;
  install/lint/format 0, `pnpm typecheck` **8** `Done`, build = pinned baseline.
- **`D-04-F04-3` ruling (the one decision):** the retained class of `shrinkWeekToCap` (a template
  session whose **own fixed segments** hold it above 0.1 km keeps the template targets when the floor
  build still exceeds the cap — `stepKm = 0` week 17 **34.1 / long 13.0**, `40 km test` week 17
  **69.0 / long 29.0**) is **ACCEPTED as a clarification, not fixed**: AC-F04-14's floor clause means
  the **reachable** minimum and the shrink **stops at the first point where (c1) holds**, so
  template-authored volume that already satisfies (c1)/(c2) is not shrunk further. Reasons: the
  clause would otherwise contradict its own stop rule; the 0.1 km floor is arithmetically unreachable
  for that class (the card's own Stop-and-report case); AC-F04-13's pinned default-plan week 17
  (long **15.2**) is the same fixture shape, so a literal reading would make AC-F04-13 and AC-F04-14
  mutually unsatisfiable; and both bounds hold in the class, with a planner-caused overshoot still a
  violation (QA `56.3` control). The "unconditional floor build" alternative reds `f04-warnings:101`
  (1 of 835) with **no** authorized re-baseline and no guardrail gain → rejected. **Nothing binding
  moved** (cap, c1, c2, 0.11 km tolerance, floors, the two original exceptions, four warning codes,
  the 26 km arm's `26.1` / floor list / `≤ 26.2` / both bite controls byte-unchanged); **no code
  change and no test change** at this gate. Residual scope → **`B-04-11`**.
- **`B-04-10` (commit) AUTHORIZED** — F04 commit `phase-04: generate plan [F04]`, explicit paths
  only, never `git add -A`; path list and expected fresh-clone numbers in gate §R2.4. **`B-04-11`**
  opened non-blocking. **Not blocked, no escalation open, no rework loop 2.** Nothing merged, no tag,
  no `OWNER_APPROVED.md`; PM wrote no code, no test, no config, no git command.

## F04 gate record round 1 (SEND BACK at rework loop 1 — DR-58, superseded by the round-2 ACCEPT)

- Gate `features/F04-generate-plan-gate.md` §1-§7. QA verdict **FAIL**, **0 blocker / 2 major / 0
  minor**; AC-F04-1, 2, 5, 6, 7, 8, 9, 10, 11, 12 **PASS**, **AC-F04-3 / AC-F04-4 FAIL**; phase-04
  runner **34 files / 835 tests — 832 pass / 3 fail** (2 + 1 reds), 3/3 identical; root gates green
  (`pnpm test` **61 / 1834** ×4 `NODE_ENV`, planner **6 / 349**).
- **`D-04-F04-1` (major, delivered code) — fix now (R-01), not backlog.** A recovery week re-derives
  its **own phase's** slot targets from the previous week's targets and scales each segment
  independently, so at a phase boundary the non-linear shapes drift, a quality slot the previous week
  did not deliver (test/5K TT) is re-introduced and scaled in, and per-segment rounding accumulates:
  `week 2 recovery km 9.5 vs 6.50`, `week 18 recovery km 10.6 vs 7.60`, **277** recovery violations in
  the 500-case grid (267 at phase boundaries, 10 rounding drift 0.11-0.15 km) — AC-F04-4 / REQ-F04-3
  breached. Allowed files: `generate-plan.ts`, `generate-plan.test.ts`, the dev report. Expected:
  `|scalable(recovery) − base(P) × recoveryWeekFactor| ≤ 0.11 km` for every plan, with the base = the
  previous non-recovery week's delivered template-derived run distance, a recovery week never larger
  than the week it recovers, one quality + one long session kept (AC-F04-2), the 0.1 km floors, the
  `plannedKm` definition, and the green pins unchanged (week 1 = 18.0, week 4 = 14.7, week-17 long
  15.2). QA's two red tests must flip PASS **unedited**; default **+ a scratchpad pre-fix copy re-reds
  them**. No new export/file/signature (`src` **12**, surface **7**).
- **`D-04-F04-2` (major, delivered code) — fix now (R-02) + a narrowing card amendment.** A template
  declaring a fixed 26 km test in week 6 yields 23.0 → 44.0 km (**+91 %**, long-run share 0.59 < 0.6,
  so neither existing exception applies); `shrinkWeekToCap` sees the floor still exceeds the cap and
  **keeps the template targets** (an 18 km long run beside the test) instead of minimizing. PM-verified:
  for that fixture **no fully compliant plan exists** (26.1 needs a preceding week ≥ 23.63 km, and the
  template's own ramp fixes week 5 at 23.0 — REQ-F04-4 forbids raising it), so a pure "fit" rework is
  impossible and a pure "warn" cannot satisfy a criterion measured on `plannedKm`. Ruling: **not** a
  blanket test exemption, **not** fail-closed, **not** a fifth warning code — instead exception **(c)**
  with two bounds: `plannedKm − fixedTestKm ≤ cap × prev + 0.11` (**c1**) and `plannedKm ≤ cap × prev +
  fixedTestKm + 0.11` (**c2**), plus **shrink-to-floor** (long run, then quality, 0.1 km steps,
  stopping as soon as the week fits). Expected: week 6 = **26.1**, remainder **0.1**, and every
  planner-caused overshoot still a violation. Card amended (REQ-F04-3 recovery base, REQ-F04-5 (c1)/(c2)
  + shrink-first, AC-F04-3 exception (c), AC-F04-4 base, **new AC-F04-13 / AC-F04-14**) — additive,
  nothing lowered; factor, tolerance 0.11, floors, the two original exceptions and the four warning
  codes unchanged. User-facing spike signalling → **`B-04-09`** (Phase 8 R01 `volume_jump`).
- **QA re-baseline authorization (DR-58 §4):** only `f04-volume-rule.test.ts` + the
  `volumeRuleViolations`/`fixedTestKm` checkers in `helpers.ts`, under five conditions (amended form
  exactly; the 26 km arm asserts `plannedKm(week 6) ≤ 26.2`; bite controls preserved **and extended**;
  nothing else touched; before → after diff reported with a red-on-pre-fix / green-on-fix measurement).
  No other QA file, no `skip`/`todo`/`only`, no tolerance/timeout change.
- **Closure (§5):** R-01 → the two red tests PASS unedited + `recoveryViolations ≡ []` over the owner
  plan, the every=2/0.5 arm, the every=1 arm and the 500-case grid + the pins unchanged. R-02 →
  amended criterion green with the shrink assertion and both new bite controls, the default plan and the
  grid still 0 violations under the **amended** checker, the four warning codes unchanged. Both → the
  full root/regression gate list (`tests/f01` **78/78**, `tests/f04` **121/121**, `tests/f05` **89/89**,
  phase-02 **265/265** + isolated **47 / 2371**, Phase 03 **44 / 742** + **71 suites / 207**, phase-04
  runner isolated ×3) and AC-F04-1 … AC-F04-14 all PASS. A surviving major → rework loop 2 (max 3).
- **`B-04-10`** — F04 is uncommitted (HEAD `8fdb9b8`, clean clone **no**) and **no commit is authorized
  while the gate is SEND BACK**; the commit decision is taken at the ACCEPT gate, explicit paths only,
  never `git add -A`.


## F03 gate record round 2 (ACCEPT, rework loop 1 closed — DR-57, 2026-12-17)

- Gate `features/F03-parse-template-gate.md` §1-§7. QA verdict **PASS WITH NOTES**, **0 blocker /
  0 major / 0 open F03 minor**, **AC-F03-1 … AC-F03-12 PASS**, **`D-04-F03-1` CLOSED**. The workflow
  default applies with no PM override: the round-1 SEND BACK existed only because the defect was a
  requirement violation in delivered code and both ACCEPT routes breached a rule; rework 1 fixed it and
  QA re-verified **without touching its acceptance test**, so the objections are moot.
- **`D-04-F03-1` closure (evidence, not assertion):** the CSV `distance_km` cell is validated
  **unconditionally** in `buildCsvSession` (`parse-template.ts:313-321`) **before**
  `buildCsvSegments` (`:323`) through the new module-private `parseRowDistanceCell` (`:417-426`), which
  reuses the REQ-F03-5 predicate `isValidDistance` (`:573-597`, `PLANNER_LIMITS.distanceTokens` +
  `progress-<N>` `N` in `1..200`) plus `DECIMAL_CELL_PATTERN` and only adds `Number.isFinite` —
  **no second token regex, no re-declared vocabulary, no new import**. Off-grammar token, control
  character and empty cell each produce **exactly one** `row <n>` issue with a fixed 72-char message
  (no user data) and **no partial session**; control characters are **rejected, never stripped**; the
  mapping rule is unchanged (explicit `type:<distanceKm>` wins, a valid unused cell is discarded with no
  issue). QA's round-1 red test flipped **PASS unedited** (mtime `14:48:40` < fix `15:44:28`) and on a
  scratchpad copy with the round-0 fail-open restored it **fails** with 24 AC-F03-12 cases
  (`Tests 25 failed | 256 passed (281)`) — the fix, not the test, is the change. No new export, file,
  signature or runtime name: `src` stays **10** files, barrel still exactly **6** runtime names.
- **Measured (QA round 2):** install 0; lint 0; `pnpm typecheck` **8** `Done`; `pnpm test` **60 files /
  1765 tests** ×4 `NODE_ENV` (planner **5 / 280**); format 0; build = pinned baseline; `tests/f01`
  **78/78**; `tests/f04` **121/121**; `tests/f05` **89/89** zero `not ok`; `tests/phase-02`
  **265/265** (69 suites) zero `not ok` + isolated **47 / 2371**; isolated Phase 03 **44 / 742** +
  `node --test` **71 suites / 207 tests** zero `not ok`; F03 QA suite **12 files / 281 tests** green
  (round-1 set **11 / 243**); phase-04 runner gate set **22 / 581 — 581/581 ×3**, full set **23 / 619**
  (11 of 13 invocations green; the two reds are `D-04-F03-2`).
- **`D-04-F03-2` → backlog `B-04-08`**, non-blocking: pre-existing **QA-owned** F01 guard-bite subtest
  (copies the tree, spawns a cold `pnpm install`) times out at 120 s in 2 of 13 full-parallel runner
  invocations, **8/8 isolated 3/3**. Not F03 code, not an F03 acceptance defect. **Policy (gate §4):**
  the timeout stays, no skip/retry/deletion/assertion change; runner claims reported as measured in both
  forms (aggregate + isolated re-run of any red); the **Phase 04 phase regression runs the phase-04
  runner isolated**; a **QA-only timeout-headroom raise or serialization is authorized at the phase
  regression** if it reproduces (headroom only — real assertion kept, bite control intact, before →
  after reported); the phase-04 runner must be **green in the form it is run at the gate** (isolated ×3).
- **Confirmed in writing:** the six DR-53 C / DR-54 / DR-55 QA pin edits stay scoping-only/additive/
  stricter (exact sets, nothing deleted/skipped/loosened, new symbols pinned, bite controls biting,
  diffs reported); `B-04-04` / `D-04-F02-1` **measured closed** (F01 phase-04 suite **57/57** — DR-54
  predicted 56, the +1 is its own required AST bite control). Round-2 notes N-10 … N-14 ruled
  (N-10 additive counts, N-11 bite controls, **N-12** QA's self-inflicted unformatted-file reds
  self-disclosed and fixed on its own file only, re-measured 78/78 + 89/89, **N-13** the `B-02-22`
  property-suite class — policy §4(3) now covers Phase 04, N-14 evidence integrity); round-1 rulings
  N-01…N-09 and dev assumptions 1-11 stand, dev rework assumptions 1-6 confirmed.
- **`B-02-08` Phase 4 half — CLOSED** (control characters rejected, never stripped, in JSON and in every
  CSV cell). The Phase 8 half stays open with its Phase 8 owner. **`B-04-05`** and **`B-04-06`** stay open,
  non-blocking. `G-04-F02-01` / `G-04-F03-01` stay CLOSED.
- **`B-04-07` — F03 commit + fresh-clone re-check, AUTHORIZED** (`phase-04: parse template from JSON and
  CSV [F03]`; **explicit paths only, never `git add -A`**). Nothing merged, no tag, no `OWNER_APPROVED.md`,
  no code/test/git write by PM.

## F03 fresh-clone re-check (`B-04-07`, outstanding)

QA re-runs from a fresh `git clone` at the F03 commit: clone `git status --porcelain` empty before and
after; `pnpm install --frozen-lockfile` 0; `pnpm lint` 0; `pnpm format:check` 0; `pnpm typecheck` **8**
`Done`; `pnpm test` **60 files / 1765 tests** ×4 `NODE_ENV` (`packages/planner` **5 / 280**);
`pnpm build` = pinned baseline; `pnpm test:e2e` 0 (Phase 9 notice); `tests/f01` **78/78** (exact flat
**10**-file planner `src` set, runtime surface **6** names), `tests/f02` 38/38, `tests/f03…f07`
**398/398** sequential → Phase 01 **514/514**, `tests/f04` **121/121**, `tests/f05` **89/89**;
`tests/phase-02` `node --test` **265/265** zero `not ok` + isolated Vitest **47 / 2371**; isolated
Phase 03 **44 / 742** + `node --test` **71 suites / 207 tests** zero `not ok`; isolated phase-04 runner
**23 files / 619 tests** ×3 (§4(3) of the F03 gate). One clone closes `B-04-01`, `B-04-02` (clone half),
`B-04-03`, `B-04-04` (clone half) and `B-04-07`.

## History — F03 round 1 (SEND BACK at rework loop 1, DR-56, superseded by the round-2 ACCEPT)

QA verdict **PASS WITH NOTES**, **0 blocker / 0 major / 1 minor `D-04-F03-1`**, AC-F03-1 … AC-F03-11
PASS; the gate was SEND BACK because the defect was a requirement violation in delivered code and
neither ACCEPT route was available (backlog would force QA to weaken/delete its red test — a QA suite
cannot be red at a phase gate; a card amendment would delete the unconditional half of REQ-F03-6).
**R-01** allowed files `parse-template.ts`, `parse-template.test.ts`, the dev report; the card was
amended (REQ-F03-6 clarification, **AC-F03-12**, the `taperWeeks` / `MAX_TAPER_WEEKS = 16` note);
`B-04-05` / `B-04-06` opened non-blocking; rework loop 1/3, not blocked; no commit while SEND BACK.
Rework 1 landed exactly that scope and round 2 closed it.


## F03 QA pass authorization (DR-55, 2026-12-17) — QA-only, scoping-only, stricter, no PM round trip

> **Superseded (historical):** the QA pass ran as authorized below (all six pin edits landed,
> `B-04-04` measured closed) and produced `D-04-F03-1`, so F03 first went **SEND BACK at rework loop 1**
> (DR-56) and then **ACCEPT at round 2** once rework 1 closed that defect (DR-57). See §"F03 gate
> record round 2". The standing DR-55 authorization itself remains in force for F04-F06.

- **`G-04-F03-01` (PM card guard-scope omission) — CLOSED on the spot.** The F03 card's QA-only line
  named `tests/f01/workspace-contract.test.mjs` and the three
  `tests/phase-04/f01-planner-skeleton-and-workspace-links/*` files (with the DR-54 bullet), but the
  F02 suite — written during F02 QA, after DR-53 C was adopted — carries the same point-in-time facts.
  Measured phase-04 runner: **337 tests, 326 pass / 11 fail**; `tests/f01` **77/78** (the one red is
  the card's own pre-authorized `src` 8 → 10 pin). **No developer defect; nothing lowered; the
  developer edited no `tests/**` file. Rework loop stays 0.**
- **DR-55 (standing, current and remaining F03–F06 features):** in a feature's QA pass QA may update
  **any and all earlier phase-04 QA pin files** — f01, f02, … f0N for every `M < N` — so each feature
  extends the exact sets, runtime surfaces, purity/scope pins and barrel arrays its own delivered
  contract requires, **without another PM round trip** (DR-53 C stays satisfied and is superseded as
  an enumeration). Five conditions, all mandatory: **(1) exact sets** (flat exact `toEqual` /
  `deepStrictEqual` / `length`, never wildcards, `>=`, "at least", or a set derived from the
  filesystem or the module's own exports); **(2) no deletions, skips or loosening** (no
  `skip`/`todo`/`only`, no early return, no swallow, no tolerance/threshold/timeout change, no
  allowlist widening, no non-point-in-time assertion touched); **(3) pin new symbols** (every runtime
  symbol the card's Interface Contract enumerates, in every exact array; every new file in every
  exact set); **(4) preserve bite controls** (every negative control / guard-bite / mutant proof kept
  and still biting on a removed **or** extra entry); **(5) report diffs** (the test report lists each
  edited file with before → after per assertion and confirms (1)-(4); the PM gate reviews the diff).
  An edit that cannot be made under (1)-(4) → **QA stops and reports**; PM rules.
- **F03 QA pass scope (in order):** (a) apply the **DR-54** AST-import fix (`B-04-04`,
  `f01-package-and-purity.test.ts`: AST detection over the same exact file set, same allowlist, bite
  control, cosmetic title) → F01 suite **56/56**, `tests/f01` **78/78**; (b) extend the card-named
  `f01` pins (`SRC_FILES` **8 → 10** both arms + exact production/colocated module lists, runtime
  surface **4 → 6**, guard-bite title "eight-file" → "ten-file"); (c) extend the now-authorized `f02`
  pins — `f02-barrel.test.ts` exact runtime surface **4 → 6** (both arms) and
  `f02-scope-boundary.test.ts` exact flat set **8 → 10** + `ALLOWED_PRODUCTION_PATHS`
  `+parse-template.ts`, `+parse-template.test.ts`; (d) extend `tests/f01/workspace-contract.test.mjs`
  planner exact `src` **8 → 10**; (e) verify **AC-F03-1 … AC-F03-11** and report as measured: install
  0, lint 0, `pnpm typecheck` **8** `Done`, `pnpm test` ×4 `NODE_ENV` (dev baseline **60 files /
  1759 tests**, planner **5 / 274**), format 0, build = pinned baseline, `tests/f01` **78/78**,
  `tests/f04` **121/121**, `tests/f05` **89/89** zero `not ok`, `tests/phase-02` **265/265** zero
  `not ok` + isolated **2371/2371**, isolated Phase 03 **742** + `node --test` **71 suites / 207
  tests** zero `not ok`, phase-04 runner **green** (337 + QA's new F03 tests, ×3 isolated, zero
  flakes).
- **No F03 commit is authorized while the gate is pending**; the commit and fresh-clone re-check are
  decided at the F03 gate. `B-04-01` … `B-04-04` unchanged.

## F02 record (ACCEPT at rework loop 0 — DR-54)

- QA verdict **PASS WITH NOTES**, **0 blocker / 0 major**, **1 minor `D-04-F02-1`** (pre-existing
  QA-owned guard overreach in an F01 pin, **not F02 code**), **AC-F02-1 … AC-F02-8 PASS**. Gate:
  `features/F02-pace-tokens-and-expressions-gate.md`.
- Delivered `packages/planner/src/{pace-token,expression}{,.test}.ts` + additive barrel and
  `index.test.ts` names: `packages/planner/src` **4 → 8** files, runtime surface
  `['PLANNER_LIMITS']` → **1 → 4** names (`parsePaceToken`, `parseExpression`, `evaluateExpression`);
  module-private mirrors of the eight pace tokens / offset ceiling 600 / four variables / three
  functions / 500-char length / depth 8 (REQ-F02-7 forbids imports); single anchored pace regex, a
  hand-written recursive-descent expression parser closing at **six** `ExpressionNode` variants (the
  DR-53 D `binary` node included) and a `typeof`-first, no-precedence evaluator. `packages/planner/`
  `package.json`/`tsconfig.json`, `packages/shared/**`, `packages/fitness/**`, `pnpm-lock.yaml` and
  root configs unchanged; the developer edited no `tests/**` file.
- Measured (QA-run): install 0; lint 0; `pnpm typecheck` **8 `Done`**; `pnpm test` **59 files / 1704
  tests** ×4 `NODE_ENV` (planner project **4 files / 219 tests**: config 15, index 5, pace-token 73,
  expression 126); format 0; build = pinned baseline; `tests/f01` **78/78**, `tests/f04` **121/121**
  (`dependency-contract` 8/8), **`tests/f05` 89/89 with zero `not ok`** (`D-04-F01-01` closure
  reproduces); Phase 02 `node --test` **265/265** with zero `not ok` + isolated Vitest **47 / 2371**;
  isolated Phase 03 QA **44 / 742** + `node --test` **71 suites / 207 tests** with zero `not ok`;
  F02 QA suite **6 files / 281 tests, 3× green, 0 flakes**; phase-04 runner **11 files / 337 tests —
  336 passed, 1 failed (`D-04-F02-1`)**.
- `D-04-F02-1` **fix AUTHORIZED now, QA-only (DR-54) → `B-04-04`**, not backlog-only: the phase-04
  suite cannot be red at a phase gate and the red is a false positive. The raw-text
  `importSpecifiers()` arm matches `require("fs")` / `import("fs")` inside the string literals
  AC-F02-4 requires; the authorized form is TypeScript-AST detection over the same exact 8-file set
  (stricter; string literals ignored by construction) **plus a bite control** and the cosmetic
  describe-title correction. Closure: F01 suite **56/56**, phase-04 runner green (337 expected,
  reported as measured), ×3, `tests/f01` **78/78**; **before the Phase 04 gate**.
- **DR-53 confirmed in writing (DR-54 C):** the five DR-53 B test edits are scoping-only, additive
  and stricter; **DR-53 C** is in F03/F04/F05/F06 (plus the DR-54 bullet added to F03); **DR-53 D** is
  satisfied by the delivered six-variant AST (closed union, no evaluator precedence, malformed
  `binary` → `RangeError`) and by QA's exact deep-equality pins. Notes N-01 … N-07 ruled (N-05
  cosmetic title authorized; N-07 corrects DR-53 A's red count six → **seven** measured).
- **`B-04-03` — F02 uncommitted at gate time; commit AUTHORIZED** (`phase-04: pace tokens and
  expression parser [F02]`) with explicit paths only, never `git add -A`; the DR-54 fix, if it lands
  after, gets its own commit (`phase-04: AST import detection in F01 QA guard [gate]`).

## F02 fresh-clone re-check (`B-04-03`, outstanding)

QA re-runs from a fresh `git clone` at the F02 commit: clone `git status --porcelain` empty before and
after; `pnpm install --frozen-lockfile` 0; `pnpm lint` 0; `pnpm format:check` 0; `pnpm typecheck` **8**
`Done`; `pnpm test` **59 files / 1704 tests** ×4 `NODE_ENV` (`packages/planner` **4 / 219**);
`pnpm build` = pinned baseline; `pnpm test:e2e` 0 (Phase 9 notice); `tests/f01` **78/78** (exact flat
**8**-file planner `src` set, runtime surface 4 names), `tests/f02` 38/38, `tests/f03…f07`
**398/398** sequential → Phase 01 **514/514**, `tests/f04` **121/121**, `tests/f05` **89/89**;
`tests/phase-02` `node --test` **265/265** zero `not ok` + isolated Vitest **47 / 2371**; isolated
Phase 03 **44 / 742** + `node --test` **71 suites / 207 tests** zero `not ok`; isolated Phase 04
**11 files / 337 tests** ×3 — **green with the DR-54 fix, 336/337 without it** (report as measured).
One clone closes `B-04-01`, `B-04-02` and `B-04-03`.


## Features

| Id | Feature | Card | Gate |
|---|---|---|---|
| F01 | planner skeleton, workspace links, `exports` keys, `PLANNER_LIMITS` | `features/F01-planner-skeleton-and-workspace-links.md` | **ACCEPT — rework loop 0** (`features/F01-planner-skeleton-and-workspace-links-gate.md`) |
| F02 | pace-token grammar + named-function expression parser | `features/F02-pace-tokens-and-expressions.md` | **ACCEPT — rework loop 0** (`features/F02-pace-tokens-and-expressions-gate.md`); 1 minor `D-04-F02-1` fixed QA-only by **DR-54** → `B-04-04` |
| F03 | `parseTemplate(json \| csv)` | `features/F03-parse-template.md` | **ACCEPT — rework loop 1, round 2** (`features/F03-parse-template-gate.md`); QA verdict PASS WITH NOTES, 0 blocker / 0 major / **0 open F03 minor**, AC-F03-1 … AC-F03-12 PASS, **`D-04-F03-1` CLOSED** (round-1 SEND BACK, DR-56, superseded); `D-04-F03-2` (pre-existing QA-owned infra) → `B-04-08`; commit + clone → `B-04-07` |
| F04 | `generatePlan` + warnings | `features/F04-generate-plan.md` | **ACCEPT — rework loop 1 spent and closed** (`features/F04-generate-plan-gate.md` §R2, DR-59); QA verdict PASS WITH NOTES, 0 blocker / 0 major, AC-F04-1 … AC-F04-14 PASS, `D-04-F04-1` + `D-04-F04-2` **CLOSED**, `D-04-F04-3` **closed as a card clarification** → `B-04-11`; commit + clone → `B-04-10` |
| F05 | built-in `marathon-2day-v1` template (JSON + CSV) + owner snapshot | `features/F05-builtin-marathon-template.md` | pending |
| F06 | `diffPlans` + `rebaselinePlan` | `features/F06-diff-and-rebaseline.md` | pending |
| F07 | `README.md` Phase 4 refresh (`B-03-01`) | `features/F07-readme-phase4-refresh.md` | pending |

## F01 record (ACCEPT, rework loop 0 — DR-52)

- QA verdict **PASS WITH NOTES**, **0 blocker / 0 major**, **1 minor `D-04-F01-01`** (pre-existing
  PM-owned doc row, not F01 code), **AC-F01-1 … AC-F01-8 all PASS**. Delivered
  `packages/planner/package.json` (exactly `@coach/shared` + `@coach/fitness` as `workspace:*`, no
  dev/peer/optional, no `zod`), `packages/planner/src/{config,config.test,index,index.test}.ts`
  (deep-frozen `PLANNER_LIMITS` with the **10** contracted keys; relative re-export barrel;
  `PACKAGE_NAME` retired), the one additive `"exports": { ".": "./src/index.ts" }` key in
  `packages/shared/package.json` and `packages/fitness/package.json`, `pnpm-lock.yaml` (planner
  importer only, `+8 / −1`); `packages/planner/tsconfig.json`, `packages/shared/src/**`,
  `packages/fitness/src/**`, root configs and `tests/**` untouched by the developer.
- Measured evidence: `pnpm install --frozen-lockfile` 0; `pnpm lint` 0; `pnpm typecheck` **8**
  `Done`; `pnpm test` **57 files / 1503 tests** ×4 `NODE_ENV` (`packages/planner` 2 files / 18
  tests); `pnpm format:check` 0; `pnpm build` = pinned baseline (`dist/index.html` 0.57 kB, CSS
  7.22 kB, JS 348.14 kB │ gzip 108.18 kB, precache 7 entries / 347.71 KiB); `tests/f01` **78/78**
  (exact flat **4**-file planner `src` set), `tests/f04` **121/121**, `tests/phase-02` `node --test`
  **265/265** with zero `not ok`, isolated Phase 02 Vitest **47 files / 2371 tests**, isolated Phase
  03 QA **44 / 742**, isolated Phase 04 QA **5 files / 53 tests ×3**; seven guard-bite mutations fail
  closed. `tests/f05` **88/89** in the working tree — the single `not ok` is `D-04-F01-01`.
- `D-04-F01-01` **RESOLVED PM-doc-side** (DR-52 B): `docs/reports/owner-actions.md` rows
  `OA-01`/`OA-02`/`OA-03` restored to `pending — not yet reported by the owner`; **no QA guard
  adaptation** (adapting the `AC-F05-11` assertion would weaken the criterion). Closure: `tests/f05`
  **89/89** with zero `not ok` in the next QA pass, re-verified in the `B-04-01` clone; must close
  before the phase gate.
- Card corrected post-gate (DR-52 C): AC-F01-4 "11 contracted keys" → **10** (REQ-F01-4 / Interface
  Contract / DR-50 A4 enumeration is the contract; delivered object has exactly 10); AC-F01-6 counts
  updated to the measured **78 / 121 / 265**.
- QA guard adaptations confirmed in writing (DR-49 §C, DR-52 D): `tests/f01/lib.mjs`,
  `tests/f01/workspace-contract.test.mjs` (placeholder → positive pinning, exact 4-file `src` pin;
  the quote-tolerant lockfile key regex is scoping, not weakening), the Phase 02 manifest guard
  (`DEPENDENCY_FREE_PACKAGES` four, planner allowlist + positive importer pin, shared exact keys +
  `exports` value pin), `tests/f04/dependency-contract.test.mjs` (`PACKAGE_IMPORTER_DEPS`).
- **`B-04-01` — F01 uncommitted at gate time; commit AUTHORIZED** (`phase-04: planner skeleton,
  workspace links, PLANNER_LIMITS [F01]`), explicit paths only, never `git add -A`. Expected
  fresh-clone numbers in `features/F01-planner-skeleton-and-workspace-links-gate.md` §6 (= the
  `B-04-01` row): `pnpm test` **57 files / 1503 tests** ×4 `NODE_ENV`, `tests/f01` **78/78**,
  `tests/f02` 38/38, `tests/f03…f07` **398/398** sequential → Phase 01 **514/514**, `tests/f05`
  **89/89**, `tests/phase-02` **265/265** zero `not ok` + isolated **2371/2371**, Phase 03 isolated
  **742** + node **207** zero `not ok`, Phase 04 isolated **5 / 53**.

## F01 fresh-clone re-check (`B-04-01`, outstanding)

QA re-runs from a fresh `git clone` at the F01 commit: clone `git status --porcelain` empty before
and after; `pnpm install --frozen-lockfile` 0; `pnpm lint` 0; `pnpm format:check` 0;
`pnpm typecheck` **8** `Done`; `pnpm test` **57 files / 1503 tests** ×4 `NODE_ENV`;
`pnpm build` = pinned baseline; `pnpm test:e2e` 0 (Phase 9 notice); `tests/f01` **78/78**,
`tests/f02` 38/38, `tests/f03…f07` **398/398** sequential (Phase 01 **514/514**), **`tests/f05`
89/89** (`D-04-F01-01` closure), `tests/phase-02` **265/265** zero `not ok`, isolated Phase 02
Vitest **47 / 2371**, isolated Phase 03 **44 / 742**, Phase 03 `node --test` **71 suites / 207
tests**, isolated Phase 04 **5 / 53** ×3. One clone closes `B-04-01` and the `D-04-F01-01` closure;
must close before the phase gate.

## Phase Basis

- Previous phase: **03 approved by the owner on 2026-12-17** (`docs/reports/phase-03/OWNER_APPROVED.md`,
  "Authorized next phase: 04"); no `OA-06` item blocks Phase 4 (recorded defaults accepted).
- Source: `COACH_APP_BUILD_PLAN_V2.md` "Phase 3: Template engine and plan generator" + §4.1, §4.2,
  §4.3, Appendix A, Appendix B, Appendix C, per `docs/workflow/TIMELINE.md` phase 4 (6 h, shared
  with phase 5).
- Phase artifacts written at phase start: `docs/reports/phase-04/plan.md`, this file, seven feature
  cards; decisions **DR-49 …… DR-51**.

## Decisions / Escalations

- **DR-49** — planner workspace links + `exports` keys + the four pre-authorized QA guard
  adaptations (dependency record).
- **DR-50** — Phase 4 PM contract defaults (`parseTemplate`, `generatePlan`, `diffPlans`,
  `rebaselinePlan`, warnings, determinism), plus the `B-02-08` Phase 4 half, `B-02-10`
  (**decided, no code change**) and `B-03-11` (**decided**).
- **DR-51** — Phase 4 test layout (`tests/phase-04/**` + isolated QA runner), pre-authorized guard
  pin extensions, standing gate rules carried forward.
- **DR-52** — Phase 4 **F01 gate: ACCEPT (rework loop 0)**; `D-04-F01-01` resolved **PM-doc-side**
  (`OA-01`/`OA-02`/`OA-03` back to pending; a QA guard adaptation of `AC-F05-11` **rejected** as a
  weakening; standing rule: an owner action is discharged only by an explicit owner report, never by
  a phase approval alone; `OA-06`'s row corrected to discharged on the owner's explicit note);
  AC-F01-4 wording **11 → 10**; the four DR-49 §C QA guard adaptations confirmed in writing (incl.
  the quote-tolerant lockfile key regex as scoping); `B-04-01` commit AUTHORIZED.
- **DR-53** — Phase 4 **F02 gate-prep**: the PM card guard-scope omission **`G-04-F02-01`**
  (`tests/phase-04/f01-…/**` pins not named by the F02 card) → **QA-only, scoping-only, stricter
  authorization** for the three F01 phase-04 suite files (exact `SRC_FILES` **4 → 8**, exact
  runtime surface **1 → 4**, purity scan scoped to the four production modules with the
  18-pattern table byte-identical + a literal-stripped test-file arm, the `longestRecentRunKm`
  literal arm replaced by a behavioural equality pin); **the standing rule** that every later card
  names those files too (applied additively to F03…F06); and the **`ExpressionNode` contract
  amendment** — the sixth `binary` variant added to the card + `plan.md`, closed at six variants,
  no precedence logic in the evaluator, malformed `binary` → `RangeError`, **no AC/tolerance
  weakened, no rework, rework loop stays 0**.
- **DR-54** — Phase 4 **F02 gate: ACCEPT (rework loop 0)**. DR-53 confirmed in writing (the five
  QA-only test edits scoping-only/stricter; DR-53 C applied to F03/F04/F05/F06; DR-53 D satisfied by
  the delivered closed six-variant AST, no evaluator precedence, malformed `binary` → `RangeError`);
  notes N-01 … N-07 ruled (**N-05** cosmetic title authorized, **N-07** DR-53 A's red count six →
  **seven** measured); **`D-04-F02-1` fixed now, QA-only** — `f01-package-and-purity.test.ts`'s
  raw-text `importSpecifiers()` arm replaced by **TypeScript-AST import detection** (string literals
  ignored by construction, **stricter**; naive literal-stripping rejected as vacuous; bite control
  required; closure = F01 phase-04 suite **56/56**, phase-04 runner green ×3, `tests/f01` **78/78**,
  **before the Phase 04 gate**) → `B-04-04`; **`B-04-03`** (F02 commit + fresh-clone re-check)
  AUTHORIZED; `B-04-02`'s working-tree half measured green (`tests/f05` **89/89**, zero `not ok`).
  **No F02 rework, rework loop stays 0, nothing merged, no tag.**
- **DR-55** — Phase 4 **F03 QA authorization** (`G-04-F03-01` **CLOSED**): the F03 card's QA-only line
  did not name the `tests/phase-04/f02-…/**` pins (5 measured reds — `f02-barrel` exact runtime
  surface 4, `f02-scope-boundary` exact flat 8-file set + `ALLOWED_PRODUCTION_PATHS`), the same class
  as `G-04-F02-01` / DR-53; **no developer or QA defect, no rework, rework loop stays 0**. Standing,
  for the current and remaining **F03–F06** features: QA may update **all** earlier phase-04 QA pins
  (f01 … f0N) in one pass, **QA-only, scoping-only, stricter, no PM round trip**, under five mandatory
  conditions — exact sets, no deletions/skips/loosening, pin new symbols, preserve bite controls,
  report diffs (before → after per assertion, PM gate reviews) — otherwise QA **stops and reports**.
  DR-53 C remains satisfied and is superseded as an enumeration; the blanket bullet is in the **F03,
  F04, F05 and F06** cards (F07 needs none — README only). The **DR-54** fix is folded into the **F03
  QA pass** (`B-04-04`). **No F03 commit authorized while the gate is pending.**
- **DR-56** — Phase 4 **F03 gate: SEND BACK at rework loop 1**. QA **PASS WITH NOTES**, 0 blocker /
  0 major / **1 minor `D-04-F03-1`** (delivered code): the CSV `distance_km` cell is validated only
  when it is *used* (`parse-template.ts:382-385`, `parseDistanceCell:390-393` never validates), so an
  off-grammar token, a control character or an empty cell is silently dropped and a `Template` is
  returned — REQ-F03-6's unconditional cell grammar and REQ-F03-3's "fail closed, do not strip".
  **Ruling: fix now (R-01), not backlog and not a card amendment** — an ACCEPT would need QA to weaken
  or delete its red test (forbidden; a QA suite cannot be red at a phase gate) or the card to drop the
  unconditional half of REQ-F03-6 (a guardrail weakening). **R-01 (allowed files:
  `parse-template.ts`, `parse-template.test.ts`, the dev report's `## Rework 1`):** validate the cell
  unconditionally in `parseRow` before `buildCsvSegments` — a decimal `> 0` or a distance token reusing
  the REQ-F03-5 predicate (`PLANNER_LIMITS.distanceTokens`, `progress-<N>` `N` in `1..200`); one issue
  at `row <n>` with a fixed message and `null` (no partial session); the mapping rule unchanged (a
  valid unused cell is discarded without an issue); no new export/file/runtime name, `src` stays **10**,
  surface **6**. Closure: QA's `[D-04-F03-1]` test flips PASS **unedited**, F03 suite **243/243**,
  phase-04 runner **581/581 ×3**, root gates + `tests/f01` **78/78** / `tests/f04` **121/121** /
  `tests/f05` **89/89** / phase-02 **265/265** / phase-03 **742 + 207** green, **before the Phase 04
  gate**. The six DR-53 C / DR-54 / DR-55 pin edits are **confirmed in writing** (scoping-only, exact,
  stricter, bite controls kept, diffs reported); `B-04-04` / `D-04-F02-1` **measured closed** (F01
  phase-04 suite **57/57** — DR-54's 56 + its own required AST bite control, N-08); QA notes N-01 … N-09
  and dev assumptions 1-11 ruled (N-04 = the CSV mapping default confirmed; N-07 = this SEND BACK);
  card amended with **AC-F03-12** and the REQ-F03-6 clarification; **`B-04-05`** and **`B-04-06`**
  opened non-blocking; `B-02-08`'s Phase 4 half closes at the F03 ACCEPT gate. **No F03 commit while
  the gate is SEND BACK; rework loop 1/3; not blocked; nothing merged, no tag, no code/test/git write
  by PM.**
- **DR-57** — Phase 4 **F03 gate round 2: ACCEPT at rework loop 1** (the loop is spent and closed).
  QA **PASS WITH NOTES**, 0 blocker / 0 major / **0 open F03 minor**, **AC-F03-1 … AC-F03-12 PASS**,
  **`D-04-F03-1` CLOSED**. Rework 1 landed exactly R-01's scope: the CSV `distance_km` cell is validated
  **unconditionally** in `buildCsvSession` (`parse-template.ts:313-321`, before `buildCsvSegments` :323)
  via the new module-private `parseRowDistanceCell` (:417-426) reusing `isValidDistance` (:573-597,
  `PLANNER_LIMITS.distanceTokens` + `progress-<N>` 1..200) + `DECIMAL_CELL_PATTERN` with only
  `Number.isFinite` added — no second regex, no re-declared vocabulary, no new import; one `row <n>`
  issue with a fixed 72-char message and `null`; control characters rejected never stripped; mapping
  unchanged; `src` stays **10**, surface **6**; QA's round-1 red test flipped PASS **unedited** and
  **fails** on a round-0 mutant copy (mutation proof); dev added six colocated cases and **relocated one
  assertion to a stricter whole-list form** (nothing deleted/relaxed). Accepted as measured: install 0,
  lint 0, typecheck **8** `Done`, `pnpm test` **60 / 1765** ×4 `NODE_ENV` (planner **5 / 280**), format
  0, build = pinned baseline, `tests/f01` **78/78**, `tests/f04` **121/121**, `tests/f05` **89/89**,
  phase-02 **265/265** + isolated **47 / 2371**, Phase 03 **44 / 742** + **71 suites / 207**, F03 QA
  **12 / 281**, phase-04 runner gate set **22 / 581 ×3** and full set **23 / 619** (11/13 invocations).
  **`D-04-F03-2` → `B-04-08`** (minor, pre-existing **QA-owned** F01 guard-bite infra, not F03 code) with
  the **Phase 04 timeout policy**: the 120 s timeout stays and no skip/retry/deletion/assertion change is
  authorized; runner claims are reported in both forms (aggregate + isolated re-run of any red); the
  **Phase 04 phase regression runs the phase-04 runner isolated**; a **QA-only timeout-headroom raise or
  serialization is authorized at the phase regression** if it reproduces (headroom only — real
  assertion kept, bite control intact, before → after reported); the phase-04 runner must be green in the
  form it is run at the gate (isolated ×3). Round-2 notes N-10 … N-14 ruled (N-12 = QA's self-inflicted
  unformatted-file reds, self-disclosed and fixed on its own file only, re-measured 78/78 + 89/89);
  round-1 rulings and dev assumptions stand; the six QA pin edits re-confirmed; **`B-02-08` Phase 4 half
  CLOSED** (Phase 8 half stays open); `B-04-05` / `B-04-06` stay open non-blocking; **`B-04-07`** (F03
  commit `phase-04: parse template from JSON and CSV [F03]` + fresh-clone re-check) **AUTHORIZED**,
  explicit paths only, never `git add -A`. **F04 unblocked and current; nothing merged, no tag, no
  `OWNER_APPROVED.md`, no code/test/git write by PM.**
- **DR-58** — Phase 4 **F04 gate: SEND BACK at rework loop 1** (DR-58 supersedes no earlier record; the
  F03 loop stays spent and closed under DR-57). QA verdict **FAIL**, **0 blocker / 2 major / 0 minor**;
  AC-F04-1, 2, 5, 6, 7, 8, 9, 10, 11, 12 PASS, **AC-F04-3 / AC-F04-4 FAIL**; phase-04 runner **34 files /
  835 tests — 832 pass / 3 fail**, 3/3 identical; root gates green (`pnpm test` **61 / 1834** ×4
  `NODE_ENV`, planner **6 / 349**). **`D-04-F04-1` (major, delivered code) — fix now, R-01**, not
  backlog (backlog would leave two QA tests red at the gate) and not a criterion waiver: the recovery week
  re-derives its own phase's slot targets from the previous week's targets with independent per-segment
  rounding (`generate-plan.ts:369-379, 1181, 1186-1238`), so a phase boundary drifts, a quality slot the
  previous week did not deliver (test/5K TT) is re-introduced and scaled in, and rounding accumulates —
  `week 2 9.5 vs 6.50`, `week 18 10.6 vs 7.60`, **277** recovery violations of 500 grid cases. R-01
  binding behaviour: base = the previous non-recovery week's **delivered template-derived** run distance
  (`templateSessionId !== null`; fixed test/TT distances excluded, never scaled or re-introduced),
  `|scalable(recovery) − base × factor| ≤ 0.11 km` in every case, week-level reconciliation of the 0.1 km
  residual into the last variable segment, recovery never larger than the week it recovers, AC-F04-2 and
  the 0.1 km floors kept, green pins preserved (week 1 = 18.0, week 4 = 14.7, week-17 long 15.2),
  `src` **12** / surface **7** unchanged, allowed files `generate-plan.ts`, `generate-plan.test.ts`, the
  dev report only. **`D-04-F04-2` (major, delivered code) — fix now, R-02, plus a narrowing card
  amendment**: a template-declared fixed 26 km test in week 6 yields 23.0 → 44.0 km (+91 %, share 0.59 <
  0.6) because `shrinkWeekToCap` keeps the template targets once the floor still exceeds the cap. PM
  verified no fully compliant plan exists for that fixture (the template's own ramp fixes week 5 at
  23.0 while 26.1 needs ≥ 23.63), so the ruling is **exception (c)** with two bounds — (c1)
  `plannedKm − fixedTestKm ≤ cap × prev + 0.11`, (c2) `plannedKm ≤ cap × prev + fixedTestKm + 0.11` —
  plus **shrink-to-floor** (long run then quality, 0.1 km steps, stop as soon as the week fits; the QA
  fixture must yield week 6 = **26.1**); **not** a blanket test exemption, **not** fail-closed (AC-F04-8
  needs a plan), **not** a fifth warning code (`config.ts`/`PLANNER_LIMITS` out of scope; spike
  signalling belongs to Phase 8 R01) → **`B-04-09`**. Card amended additively (REQ-F04-3 recovery base;
  REQ-F04-5 (c1)/(c2) + shrink-first; AC-F04-3 exception (c); AC-F04-4 base; **new AC-F04-13 / AC-F04-14**)
  — factor, tolerance 0.11, 0.1 km floors, the two original exceptions and the four warning codes
  unchanged, so nothing is weakened. **QA re-baseline authorized** for exactly
  `tests/phase-04/f04-generate-plan/f04-volume-rule.test.ts` + the `volumeRuleViolations`/`fixedTestKm`
  checkers in `.../helpers.ts` under five conditions (amended form; the 26 km arm asserts
  `plannedKm(week 6) ≤ 26.2`; bite controls preserved and extended; nothing else touched; before → after
  diff plus a red-on-pre-fix / green-on-fix measurement) — `D-04-F04-1`'s two red tests must flip PASS
  **unedited**. **Closure:** AC-F04-1 … AC-F04-14 all PASS with 0 blocker / 0 major, the whole root and
  regression gate list green, `tests/**` untouched by the developer, no new export/file/signature/limit
  key; a surviving major → rework loop 2 (max 3, then owner escalation). **`B-04-10`** opened (F04
  uncommitted, HEAD `8fdb9b8`, clean clone no) — **no commit while the gate is SEND BACK**; the decision
  is taken at the ACCEPT gate with explicit paths only, never `git add -A`. Nothing merged, no tag, no
  `OWNER_APPROVED.md`, no code/test/config/git write by PM. Rework loop **1/3**; not blocked; no
  escalation open.
- **DR-59** — Phase 4 **F04 gate round 2: ACCEPT at rework loop 1** (the loop is spent and **closed**;
  no rework loop 2). QA **PASS WITH NOTES**, 0 blocker / 0 major / 1 minor (`D-04-F04-3`), **AC-F04-1 …
  AC-F04-14 PASS**; **`D-04-F04-1` / `D-04-F04-2` CLOSED** on evidence (the three round-1 reds flipped
  PASS **unedited**, 277 → 0 grid violations, `every=2/0.5` w2 **6.5** / w18 **7.6**, 26 km week **26.1**
  with the long run at the reachable floor, the published pins unmoved, `src` **12** / surface **7**, the
  QA re-baseline exactly the two files DR-58 §4 authorized under conditions (1)-(5)). **`D-04-F04-3`
  closed as a CARD CLARIFICATION, not fixed:** AC-F04-14's floor clause means the **reachable** minimum
  and the shrink **stops at the first point where (c1) holds**, so template-authored volume already
  inside (c1)/(c2) is not shrunk further (otherwise it would contradict its own stop rule, override a
  template's declared 13 km long run, and contradict AC-F04-13's pinned default-plan week 17 long
  **15.2** km — the same fixture shape; the 0.1 km floor is also arithmetically unreachable for a
  session with template fixed segments, the card's own Stop-and-report case). Nothing binding moved —
  cap, c1, c2, **0.11** km, floors, the two original exceptions, the four warning codes and the 26 km
  arm are byte-unchanged and a planner-caused overshoot still violates — **no code, no test change**.
  Residual scope → **`B-04-11`**; **`B-04-10`** (F04 commit `phase-04: generate plan [F04]`, explicit
  paths only, never `git add -A`) **AUTHORIZED** with the fresh-clone re-check that closes `B-04-01`,
  `B-04-02` (clone half), `B-04-03`, `B-04-04` (clone half) and `B-04-07`. **F05 is current; nothing
  merged, no tag, no `OWNER_APPROVED.md`, no code/test/config/git write by PM.**
- Escalations open: **none.** No behavior-changing spec contradiction was found; the spec-silent
  spots are recorded as defaults in DR-50 with a recommended resolution. The one contract gap found in
  F04 (a template-declared fixed test distance vs the +10 % rule) is **closed by the DR-58 card
  amendment**, and its residual ambiguity (the floor clause) by the **DR-59 clarification**, not
  escalated: precedence resolves it (build plan §4.2 item 3 / line 144 / line 519 allow what the
  template declares; the amendment bounds that carve-out — (c1)/(c2) — rather than waiving it, and the
  clarification does not touch the bounds).

## Guard Watch (re-checked at phase start; F01 status updated at the F01 gate)

- **Invalidated by F01 (QA-only, pre-authorized in the F01 card / DR-49 §C) — ALL FOUR LANDED and
  confirmed in writing at the F01 gate (DR-52 D):**
  `tests/f01/lib.mjs` (`DR14_PACKAGE_DEPS` gains `planner`),
  `tests/f01/workspace-contract.test.mjs` (`packages/planner` placeholder block retired → positive
  pinning, exact flat **4**-file `src` set; quote-tolerant lockfile key regex = scoping),
  `tests/phase-02/f01-record-envelope-and-ulid/f01-workspace-manifest.test.mjs`
  (`DEPENDENCY_FREE_PACKAGES` loses `planner` → four remain; shared manifest key list gains
  `exports` + value pin; positive `packages/planner` importer pin),
  `tests/f04/dependency-contract.test.mjs` (`PACKAGE_IMPORTER_DEPS` gains `packages/planner`).
  Measured: `tests/f01` **78/78**, `tests/f04` **121/121**, Phase 02 `node --test` **265/265**.
- **Added at the F01 gate (PM-doc-side, not a guard adaptation):** `docs/reports/owner-actions.md`
  rows `OA-01`/`OA-02`/`OA-03` restored to `pending` (DR-52 B) → `tests/f05` **89/89** re-measured in
  the next QA pass / the `B-04-01` clone.
- **Invalidated by F02 (QA-only, named in the F02 card — DR-51 B + DR-53 B):** the `tests/f01` planner
  exact `src` set **4 → 8** (`expression{,.test}.ts`, `pace-token{,.test}.ts`); the **dev-owned**
  `packages/planner/src/index.test.ts` runtime names grow **additively 1 → 4** (`parsePaceToken`,
  `parseExpression`, `evaluateExpression` — three new names, corrected at the F01 gate, DR-52 G);
  **the three F01 phase-04 suite files** — `tests/phase-04/f01-planner-skeleton-and-workspace-links/
  f01-package-and-purity.test.ts` (exact `SRC_FILES` **4 → 8**; purity scan scoped to the four
  production modules with the pattern table byte-identical, plus a literal-stripped test-file arm and
  a bite control; the `longestRecentRunKm` literal arm replaced by a behavioural equality pin),
  `f01-barrel.test.ts` (exact runtime surface **1 → 4**), `f01-guard-bite.test.ts` (title text only);
  QA's own `tests/phase-04/f02-*` suite. `tests/f01` is expected to stay **78/78** (the additive
  `src`-set extension changes no test count); `tests/f05` is re-measured at **89/89** (DR-52 B
  closure condition). **Status at the F02 gate: all of these landed; `tests/f01` 78/78 and `tests/f05`
  89/89 (zero `not ok`) measured green.**
- **Added at the F02 gate (QA-only, DR-54 — `D-04-F02-1`):**
  `tests/phase-04/f01-planner-skeleton-and-workspace-links/f01-package-and-purity.test.ts` — the
  **import-detection arm** stops scanning raw text (which false-positived on AC-F02-4's own
  `require("fs")`/`import("fs")` string literals) and uses **TypeScript-AST detection** over the same
  exact 8-file set, plus a bite control and the cosmetic "four-file" → "eight-file" describe title.
  Stricter, nothing lowered; closure = F01 phase-04 suite **56/56** + phase-04 runner green, ×3, and
  `tests/f01` **78/78** → `B-04-04`. The standing DR-53 C rule stays in force for F03…F07 (a feature
  that grows `packages/planner/src` or its runtime surface names the `tests/phase-04/f01-…/**` pins
  with exact values too); the **DR-54 bullet is now also in the F03 card** so the next pass can apply
  the fix.
- **Standing guard rule (adopted at the F02 gate-prep, DR-53 C; widened at the F03 QA authorization,
  DR-55):** a feature that grows `packages/planner/src` or its runtime surface invalidates the
  point-in-time exact pins in **every earlier** `tests/phase-04/**` suite **as well as**
  `tests/f01/workspace-contract.test.mjs`. DR-55 supersedes DR-53 C's *enumeration*: QA updates them
  in its own pass (QA-only, scoping-only, stricter — exact sets, nothing deleted/skipped/lowered, new
  symbols pinned, bite controls preserved, diffs reported) with **no further PM round trip**; the
  F03–F06 cards carry the blanket bullet, and their named values stay the expected numbers (src set
  **8 → 10 → 12 → 13 → 17**, runtime surface **4 → 6 → 7 → 7 → 9**). **Status at the F03 round-2 gate:
F03 landed exactly — planner `src` **10** files, runtime surface **6** names; QA extended the six pin
  files (both `f01`/`f02` arms + `tests/f01/workspace-contract.test.mjs`) and re-confirmed (1)-(5) at
  both F03 gates.** The F04 pins therefore start from **10 / 6**.
- **Added at the F04 gate (DR-58 — QA re-baseline, the only authorized F04 test edit):** because
  AC-F04-3's criterion itself gained exception (c) with bounds (c1)/(c2), QA may re-baseline **only**
  `tests/phase-04/f04-generate-plan/f04-volume-rule.test.ts` and the `volumeRuleViolations` +
  `fixedTestKm` checkers in `tests/phase-04/f04-generate-plan/helpers.ts`, under five conditions
  (amended form exactly, the 26 km arm asserts `plannedKm(week 6) ≤ 26.2`, bite controls preserved and
  extended, nothing else touched, before → after diff + red-on-pre-fix / green-on-fix measurement).
  `D-04-F04-1`'s two red tests must flip PASS **unedited**. **No pin churn is expected** in F04's
  rework: `src` stays **12** files and the runtime surface stays **7** names (no new
  export/file/signature/`PLANNER_LIMITS` key, no fifth warning code), so `tests/f01/workspace-contract.test.mjs`
  and every `tests/phase-04/f01…f03/**` pin stay byte-identical — a pin red in the rework means the
  surface moved and QA **stops and reports** instead of extending.
- **Added at the F03 round-2 gate (QA-owned infra, `D-04-F03-2` → `B-04-08`):** the F01
  `f01-guard-bite.test.ts` stale-lockfile subtest copies the tree and spawns a cold `pnpm install`, so it
  can time out at 120 s under a full-parallel phase-04 run (2/13 invocations; 8/8 isolated). Timeout
  unchanged, no skip/retry; the phase-04 runner claims are reported in both forms and the **phase
  regression runs it isolated** (policy in the F03 gate §4).
- **Invalidated by F07 (QA-only, pre-authorized in the F07 card):** the three Phase 02 F11 README
  assertions in `tests/phase-02/f11-readme-phase2-refresh/f11-readme-phase2.test.mjs`
  (`checkSummary`, `checkLayout`, `checkWhatExists`) — scoping-only adaptation with positive
  pinning; `tests/f07/**` stays byte-identical.
- **Not invalidated (PM re-checked):** `packages/shared/src` and `packages/fitness/src` are
  untouched by Phase 4 (no `packages/shared/src` file-count or barrel-symbol pin moves);
  `tests/phase-03/f01…f06/**` (their fitness manifest assertions are per-field, their
  `packages/fitness: {}` importer regex still holds); `tests/phase-02/f02-source-scan` and
  `f04-source-scan` (walk `packages/shared/src` only); `tests/f01/clean-clone.test.mjs` (the
  lockfile must be committed with F01 so `--frozen-lockfile` stays green);
  `tests/f01/scope-boundary.test.mjs` (no forbidden names in the planner `src` file list);
  `tests/f05`/`f06` dependency guards (no new external dependency).

## Working Notes

- No UI, no storage, no network, no secrets in Phase 4 → no manual browser / 375 px / offline /
  privacy check applies; owner review is code + reports.
- `pnpm install` **is** required once in F01 (workspace links) — the developer runs it and commits
  the updated `pnpm-lock.yaml`; afterwards no install is needed.
- Standing gate checks: `pnpm typecheck` **8** `Done`; `pnpm test` ×4 `NODE_ENV`; zero `not ok`
  lines in every `node --test` claim; phase QA runners isolated; build-bearing earlier-phase suites
  sequential; `pnpm build` = pinned baseline; gate numbers recorded **as measured**.
