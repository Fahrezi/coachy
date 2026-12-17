# F04 Test Report

## Scope
F04 — `selectBaselineVdot(results, now)` (8-week all-out rule, `stale` fallback) and
`smoothVdot(oldVdot, measuredVdot, isRace)` (`docs/reports/phase-03/features/F04-baseline-vdot.md`,
Phase 3 plan §3.2 / Appendix A / DR-37 / DR-38 items 3 and 5 / DR-39 / DR-42 D / DR-43 C).

Acceptance tests live in `tests/phase-03/f04-baseline-vdot/**` (6 Vitest files + 3 `node --test`
files + fixtures + an independent §3.2 oracle). The seven point-in-time pins the card pre-authorizes
were adapted additively. No production code was edited.

## Environment
- clean clone: no — working tree on `phase-03-fitness-model` at HEAD `ee437ba` (F03 commit; F04
  source and tests are uncommitted working-tree evidence, per the F04 dev report Known Gap 4).
- branch/commit: `phase-03-fitness-model` / `ee437ba` (dirty working tree, F04 only).
- Node v22.19.0, pnpm 10.18.0, date 2026-12-18 (WIB).
- `git diff --stat` after QA: only the seven authorized test files changed; every other change
  in the working tree is the developer's F04 deliverable (plus the pre-existing
  `.commandcode/taste/taste.md` and untracked `.openidea/`, untouched).

## Acceptance Evidence

| Criterion | Test or command | Result | Evidence |
|---|---|---|---|
| AC-F04-1 — Appendix A owner scenario (`21097.5 m / 8542 s / 2026-08-23 / allOut`, `now = 2026-12-17`) → `stale`, VDOT 29.72 ± 0.05, same result, no throw | `tests/phase-03/f04-baseline-vdot/f04-selection.acceptance.test.ts` (`AC-F04-1 — Appendix A owner scenario…`); `f04-barrel.acceptance.test.ts`; `f04-environment-matrix.test.mjs` | PASS | `pnpm vitest run --config tests/phase-03/vitest.config.ts f04-baseline-vdot` → 6 files / **129 passed**; owner test asserts `confidence === 'stale'`, `result` by identity (`toBe`), `vdot === vdotFromResult(21097.5, 8542)` and within ±0.05 of 29.72 |
| AC-F04-2 — inclusive 56-day window (`2026-10-22` measured, `2026-10-21` not), highest VDOT among in-window all-out wins over faster non-all-out / later slower, non-all-out never a candidate | `f04-selection.acceptance.test.ts` (`AC-F04-2 — the all-out window…`, `…highest VDOT…`) + `f04-property.acceptance.test.ts` (10,000 seeded cases vs independent oracle) | PASS | Exact-56 fixture measured; 57-day fixture excluded (both as candidate-shadow and stale fallback); composite fixture with anti-vacuity checks (excluded non-all-out VDOT is highest) selects the older all-out result; `now` and `now + 1` edges, leap-day (`2024-03-01` / `2024-01-05` in, `2024-01-04` out) and year-boundary (`2027-01-10` / `2026-11-15` in, `2026-11-14` out) edges; 50 candidates; property test 10,000/10,000 agree with `f04-oracle.ts` (index, confidence, unrounded VDOT) |
| AC-F04-3 — stale fallback = most recent of any kind (newest slower non-all-out); equal-date tie higher VDOT then earlier index; `[]` → `null` | `f04-selection.acceptance.test.ts` (`AC-F04-3 — stale fallback…`) + property test | PASS | Newest non-all-out 2026-12-10 wins `stale` over excluded 77-day-old all-out; same-date tie prefers higher VDOT; same-date+VDOT tie prefers index 0; `selectBaselineVdot([], '2026-12-17') === null`; all-older-than-window fixture returns the most recent `stale` |
| AC-F04-4 — future result ignored: older valid all-out candidate wins `measured`; only future-dated → `null` (never future `stale`) | `f04-selection.acceptance.test.ts` (`AC-F04-4 — future-dated results…`); `f04-immutability-determinism.acceptance.test.ts` (future corrupt numbers never read); `f04-property` | PASS | Future 5 k/1200 (faster) alongside valid 2022 half returns the valid candidate `measured`; `now + 1` → `null`; future-only (all-out and not) → `null`; future-only non-all-out never becomes the stale fallback; property oracle ignores future entries |
| AC-F04-5 — date validation component by component, `RangeError` names value, no `Date.parse` rollover, leap/common-year acceptance, both `now` and `result.date` | `f04-date-validation.acceptance.test.ts` (63 tests) | PASS | All seven AC vectors plus 15 further invalid strings throw `RangeError` (never `TypeError`) naming the value for `now` and `result.date`; empty list still validates `now`; exhaustive month last-day/last+1 for leap 2024 and common 2026 (48 checks); century rule `1900-02-29`/`2100-02-29` rejected, `2000-02-29` accepted; `'2024-02-29'` and `'2026-02-28'` accepted; `2026-02-30` rejected while real `2026-03-02` is accepted (no rollover); `9999-12-31` accepted, `0000-12-31` rejected |
| AC-F04-6 — `smoothVdot(30, 33, false) === 30.9` (±1e-12), race replaces exactly, `30/30 → 30`, non-finite / `<= 0` → `RangeError`, weights from config not literals | `f04-smoothing.acceptance.test.ts` (23 tests); `f04-source-scan.test.mjs`; `f04-barrel.acceptance.test.ts` | PASS | `toBeCloseTo(30.9, 12)` and `Object.is` against `FITNESS_CONFIG.smoothingOldWeight * 30 + …`; `smoothVdot(30, 33, true) === 33`, `smoothVdot(29.72, 33.456789, true) === 33.456789`; `0`/`-0`/negative/`NaN`/`±Infinity` rejected on either side with `isRace` false **and** true, message names `oldVdot`/`measuredVdot` and the value; arity 3; source scan proves config reads and no `0.7`/`0.3` literal in `baseline.ts` |
| AC-F04-7 — immutability (deep-frozen fixture), no aliasing, deterministic, env-invariant, source purity scan | `f04-immutability-determinism.acceptance.test.ts` (11 tests); `f04-source-scan.test.mjs`; `f04-environment-matrix.test.mjs` | PASS | Deep-frozen input unchanged (snapshot equal), frozen mutation throws `TypeError`; fresh output object with exactly `confidence,result,vdot`; chosen result by reference; two runs `Object.is` on VDOT; corrupt past numbers propagate `RangeError`; future corrupt numbers never read; 8-combination `NODE_ENV` × `TZ` (`UTC`, `America/Adak`) byte-identical child output with echoed TZ/NODE_ENV; purity scan over all 12 src files finds no clock/random/I-O/storage/`console`/`process`/`node:`/`zod`/`@coach`/`eval`/`Function`/`any`/`while`, no `Date.now`/argless `new Date()`/`Date.parse`, no threshold literal (`0.7`, `0.3`, `8`, `56`) in `baseline.ts` code |
| AC-F04-8 — barrel + package contract: two functions + three types reachable, exactly 12 `src` files, dependency-free, root gates green with measured counts | `f04-barrel.acceptance.test.ts`; `f04-package-contract.test.mjs`; `tests/f01/workspace-contract.test.mjs`; root command table below | PASS | Barrel runtime surface exactly `['FITNESS_CONFIG','equivalentTime','selectBaselineVdot','smoothVdot','trainingPaces','vdotFromResult']`, both functions by identity, types erased, no `PACKAGE_NAME`; `tsc --strict` probe imports both values + all three types and compiles (negative probe fails); `packages/fitness/src` exactly **12** flat files; `package.json` no deps, lockfile importer `{}`; `tests/f01` **77/77**; `pnpm typecheck` **8** `Done`; lint/format 0; `pnpm test` **54 files / 1344 tests** ×4 `NODE_ENV`; build = pinned baseline |

### QA commands reproduced (independent of the dev report)

| Command | Result | Last output lines |
|---|---|---|
| `pnpm vitest run --config tests/phase-03/vitest.config.ts f04-baseline-vdot` (isolated) | PASS | `Test Files 6 passed (6)` / `Tests 129 passed (129)` |
| `pnpm vitest run --config tests/phase-03/vitest.config.ts` ×3 | PASS | `Test Files 28 passed (28)` / `Tests 494 passed (494)` each run (F03 baseline 22/365 + F04 6/129) |
| `node --test tests/phase-03/f04-baseline-vdot/*.test.mjs` | PASS | `# tests 34` / `# pass 34` / `# fail 0`; `grep -c '^not ok'` = **0** |
| `node --test 'tests/phase-03/f0*/*.test.mjs'` ×3 | PASS | `# tests 131` / `# pass 131` / `# fail 0` each run, **0 `not ok`** (F01+F02+F03 97 + F04 34) |
| `node --test tests/f01/*.test.mjs` ×3 | PASS | `# tests 77` / `# pass 77` / `# fail 0` each run, **0 `not ok`** |
| `node --test --test-concurrency=1 tests/f02/*.test.mjs … tests/f07/*.test.mjs` | PASS | `# tests 436` / `# pass 436` / `# fail 0`, **0 `not ok`** (f02 38 + f03 76 + f04 121 + f05 89 + f06 56 + f07 56) |
| `pnpm install --frozen-lockfile` | PASS (exit 0) | `Lockfile is up to date, resolution step is skipped` / `Already up to date` / `Done in 1.1s` |
| `pnpm lint` | PASS (exit 0) | `> eslint .` — no findings |
| `pnpm typecheck` | PASS (exit 0), **8** `Done` | `grep -c 'typecheck: Done'` → **8**; `packages/fitness typecheck: Done` / `apps/web` / `packages/storage` / `packages/shared` |
| `env -u NODE_ENV pnpm test` | PASS | `Test Files 54 passed (54)` / `Tests 1344 passed (1344)` |
| `NODE_ENV=development pnpm test` | PASS | `Test Files 54 passed (54)` / `Tests 1344 passed (1344)` |
| `NODE_ENV=test pnpm test` | PASS | `Test Files 54 passed (54)` / `Tests 1344 passed (1344)` |
| `NODE_ENV=production pnpm test` | PASS | `Test Files 54 passed (54)` / `Tests 1344 passed (1344)` |
| `TZ=America/Adak pnpm test` | PASS | `Test Files 54 passed (54)` / `Tests 1344 passed (1344)` |
| `TZ=UTC` / `TZ=America/Adak` `pnpm vitest run --config tests/phase-03/vitest.config.ts f04-baseline-vdot` | PASS | `6 passed (6)` / `129 passed (129)` in both |
| `pnpm format:check` | PASS (exit 0) | `All matched files use Prettier code style!` |
| `pnpm build` | PASS (exit 0) = pinned baseline | `dist/index.html 0.57 kB │ gzip: 0.34 kB` / `dist/assets/index-By-q5NCC.css 7.22 kB │ gzip: 2.29 kB` / `dist/assets/index-CT6Zp-1k.js 348.14 kB │ gzip: 108.18 kB` / `precache 7 entries (347.71 KiB)` |

## Authorized Pin Adaptations (card / DR-42 D / DR-43 C)

Every adaptation is additive, exact-set, and named in the F04 card's "QA-owned only" line. Nothing
was deleted, skipped, focused, turned into a `>=` check, or loosened. Red-before was re-measured by
QA in a scratch mirror copy (current 12-file `packages/fitness/src` + pre-adaptation test files from
`HEAD`): the old `tests/f01` placeholder pin failed (`not ok 7 - REQ-F01-7 placeholder packages`),
the three old package-contract pins failed exactly (`AC-F01-8` / `AC-F02-8` / `AC-F03-8`, 52 tests
/ 49 pass / 3 fail), and the three old barrel arrays failed (3 files failed / 16 pass / 19).

| Pin | Change | Authorized by | Measured |
|---|---|---|---|
| `tests/f01/workspace-contract.test.mjs` | exact flat `packages/fitness/src` set **10 → 12** (adds `baseline.ts`, `baseline.test.ts`); checkbox title/comment updated | F04 card §"Test-Only Requirements" + DR-39 | `tests/f01` 77/77 ×3, 0 `not ok` |
| `tests/phase-03/f01-package-skeleton-and-vdot/f01-package-contract.test.mjs` | `F01_SRC_FILES` **10 → 12** (exact `deepStrictEqual` set, title/comment) | F04 card QA-owned line + DR-42 D | Flips the existing red pin green; combined 3 package-contract suites 52/52 |
| `tests/phase-03/f02-equivalent-time/f02-package-contract.test.mjs` | `F02_SRC_FILES` **10 → 12**, `length === 12` | F04 card QA-owned line + DR-42 D | as above |
| `tests/phase-03/f03-training-paces/f03-package-contract.test.mjs` | `F03_SRC_FILES` **10 → 12**, `length === 12` | F04 card QA-owned line + DR-42 D | as above |
| `tests/phase-03/f01-package-skeleton-and-vdot/f01-barrel.acceptance.test.ts` | exact runtime-surface array **4 → 6** names (`selectBaselineVdot`, `smoothVdot` added) | F04 card QA-owned line + DR-42 D | 3 barrel suites 19/19 |
| `tests/phase-03/f02-equivalent-time/f02-barrel.acceptance.test.ts` | exact runtime-surface array **4 → 6** names | F04 card QA-owned line + DR-42 D | as above |
| `tests/phase-03/f03-training-paces/f03-barrel.acceptance.test.ts` | exact runtime-surface array **4 → 6** names | F04 QA-owned line + DR-42 D | as above |

No unauthorized pin was needed: `packages/fitness/src/index.test.ts` is developer-owned and was
updated by the developer with the two runtime names (verified by the QA package-contract test:
exact six-name `toEqual` set, no erased type names); the four QA barrel-line regexes were already
type-aware per DR-43 C, so the three typed exports needed no regex edit.

## Mutation Controls (scratch mirror only; repo never mutated)

A copy of the current tree in the session scratchpad was mutated one change at a time against the
same QA suites. **20 mutants / 20 killed.**

| Id | Mutant | Killed by |
|---|---|---|
| M01 | 56-day window made exclusive (`day > windowStart`) | selection 56-day test + property (5 failed) |
| M02 | window extended by one day (`+1`) | selection 56-day/57-day tests + property (5 failed) |
| M03 | highest-VDOT comparator reversed | selection + immutability + property (5 failed) |
| M04 | measured tie prefers earlier date | measured later-date tie test + property (2 failed) |
| M05 | measured tie prefers later index | measured earlier-index tie test + property (2 failed) |
| M06 | fallback prefers older date | fallback tests + immutability + property (4 failed) |
| M07 | fallback equal-date prefers lower VDOT | fallback tie test + property (2 failed) |
| M08 | future results no longer filtered out | future tests + immutability future-corrupt + property (6 failed) |
| M09 | stale fallback filters to all-out results | fallback tests + property (7 failed) |
| M10 | measured confidence reported as `stale` | 15 failed |
| M11 | `isRace === true` returns old value instead of measured | smoothing race tests + barrel (3 failed) |
| M12 | smoothing weights swapped | smoothing blend tests + barrel (4 failed) |
| M13 | century exception dropped from leap rule | century-rule date test (1 failed) |
| M14 | day-of-month upper bound dropped (rollover) | 17 date tests failed |
| M15 | date error message omits the offending value | 24 date tests failed |
| M16 | threshold literal `8` added to `baseline.ts` | `f04-source-scan.test.mjs` (`not ok 3`, `# fail 1`) |
| M17 | `0.7`/`0.3` literals replace the config weights | source scan config-read + threshold tests |
| M18 | `Date.now()` introduced into `baseline.ts` | source scan purity token (`# fail 1`) |
| M19 | barrel drops the `smoothVdot` re-export | barrel identity + exact-set tests (4 failed) |
| M20 | result returned as a copy instead of the same object | immutability by-reference tests + property (15 failed) |

Red-first note: the implementation already existed in the working tree when QA started, so the new
F04 acceptance files could not be observed failing against missing behavior; bite is instead proven
by the 20/20 mutants above and by the red-before measurement of the seven adapted pins.

## Extra Checks
- security/XSS: the only strings entering `selectBaselineVdot` are fixed-format dates validated by
  the strict `^(\d{4})-(\d{2})-(\d{2})$` grammar; `smoothVdot` takes numbers only. No rendering,
  parsing or execution path exists; a `JSON`-unsafe/script payload cannot enter through the typed
  signatures, and non-number casts are rejected with `RangeError` (see Note N1 for the one
  Symbol/`TypeError` boundary case, outside the typed contract). No `eval`, `Function(`,
  `require(`, dynamic import, `console.`, network or storage in any `packages/fitness/src` file
  (source scan).
- offline / 375 px: not applicable — Phase 3 is pure arithmetic (no UI, no network, no storage; DR-39
  states the same). No manual browser check.
- privacy invariants: no network, no storage, no `console.`, no clock (`Date.now`, `Date.parse`,
  argument-less `new Date()`), no randomness, no ambient `NODE_ENV`/`TZ`/locale read in the 12 src
  files; test fixtures are synthetic Appendix A/C values only; no real training data or secrets in
  `tests/**` or the source scan targets. `baseline.ts` returns only `{ vdot, confidence, result }`
  and never logs or serializes result dates.
- regression: current and earlier Phase 3 suites green (`tests/f01` 77/77 ×3; `tests/phase-03`
  Vitest 28 files / 494 tests ×3; `tests/phase-03` `node --test` 131/131 ×3 with **0 `not ok`**),
  Phase 1 suites f02–f07 green sequentially (436/436, **0 `not ok`**), root gauntlet green under all
  four `NODE_ENV` values and both `TZ` values, build = pinned baseline. No regression defect.

## Defects

| Id | Severity | Spec ref | Repro | Expected vs actual |
|---|---|---|---|---|
| — | — | — | None | No blocker, major or minor defect found. |

## Notes (non-blocking, no action requested)
- **N1 — typed-boundary Symbol casts (`B-03-06` class, not an F04 contract requirement).** A
  non-number Symbol passed through a cast (`smoothVdot(Symbol('x'), 33, false)` or
  `selectBaselineVdot([], Symbol('x'))`) throws `TypeError: Cannot convert a Symbol value to a
  string` from the error-message interpolation / regex coercion instead of `RangeError`. Both
  parameters are typed (`number`, `string`), `packages/fitness` has no untyped entry point (DR-37),
  the call still fails closed, and `B-03-06` already tracks the class-wide hardening decision for
  the other guard sites; the same observation now applies to `baseline.ts`'s `assertPositiveFinite`
  and date parser. No F04 test requires this behavior (AC-F04-5/6 cover invalid values and
  non-finite/`<= 0` numbers, which all throw `RangeError`).
- **N2 — `selectBaselineVdot` validates the date of a future-dated result before ignoring its
  numbers.** This is the literal reading of REQ-F04-2 item 6 ("ignored entirely") plus REQ-F04-3
  ("`now` and every `date` must be valid"): the date is needed for the comparison, so an impossible
  future date throws `RangeError`, while corrupt `distance_m`/`time_s` on a future result are never
  read. Pinned by two QA tests; no defect.
- **N3 — F04 is uncommitted working-tree evidence.** All measured numbers above are working-tree
  evidence at HEAD `ee437ba` (same class as the dev report Known Gap 4 and Phase 3 backlog items);
  the orchestrator commit and fresh-clone re-check remain owner/orchestrator work.

## Verdict
**PASS WITH NOTES** — 8/8 acceptance criteria PASS, 7/7 authorized pin adaptations confirmed
green without weakening, 20/20 mutation controls killed, 0 blocker / 0 major / 0 minor defects,
non-blocking note N1 (typed-boundary `B-03-06` class) and N2/N3 observations only.
