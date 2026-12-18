# F06 Test Report

> **Rework loop 1 — QA re-verification (round 2): see the addendum at the end of this document.**
> `D-03-F06-1` is **CLOSED**; the verdict is updated to **PASS WITH NOTES** with no open defect.
> Everything above the addendum is the round-1 record, preserved unchanged (its "open" defect
> status and its verdict are the round-1 state and are superseded by the addendum).

## Scope
F06 — `volumeReadiness`: the +10 % weekly rule, the long-run ramp and the long-run share flag
(`docs/reports/phase-03/features/F06-volume-readiness.md`; spec §3.3 / §4.1 / Appendix B, DR-37,
DR-38 item 4, DR-39, DR-41 A).

QA proved the eight acceptance criteria from the feature card and the spec (tests written from the
card first; the implementation was read afterwards only to hunt coverage gaps), reproduced every
developer command independently, verified the QA-owned point-in-time pin adaptations, and closed
one test-bite gap found by static analysis of the previous run's mutant list.

## Environment
- clean clone: **no** — branch `phase-03-fitness-model`, F06 is uncommitted working-tree evidence
  (dev report Known Gap 3; the orchestrator owns git and the fresh-clone re-check)
- branch/commit: `phase-03-fitness-model` (working tree, no commit made by QA)
- Node **v22.19.0**, pnpm **10.18.0**, macOS
- mutation testing: **not run** (the previous run hit a tool permission denial during mutation
  testing; this run did not attempt it — see "Mutation controls")

## Acceptance Evidence
| Criterion | Test or command | Result | Evidence |
|---|---|---|---|
| AC-F06-1 owner scenario | `f06-owner.acceptance.test.ts` (8 tests); `f06-barrel.acceptance.test.ts` "serves the owner scenario through the barrel" | PASS | profile `{avgWeeklyKm4w: 20, longestRecentRunKm: 12}`, constraints `{10, 0.6, 30, peakWeeklyKm 44, peakLongRunKm 30, longRunStepKm 1}`, 30 weeks → exact `toEqual` `{ready: true, volumeReady: true, longRunReady: true, weeksNeededVolume: 9, weeksNeededLongRun: 18, volumeMissingWeeks: 0, longRunMissingWeeks: 0, missingWeeks: 0, peakLongRunShare: 0.682, longRunShareExceedsLimit: true, longRunRampAllowed: true}`; the eleven keys in contracted order; anti-vacuity re-derivation in the test (`Math.ceil(Math.log(44/20)/Math.log(1.1)) === 9`, `Math.ceil((30-12)/1) === 18`, `Math.floor(30/44*1000+0.5)/1000 === 0.682`); no string anywhere in the result; share carries ≤ 3 decimals; comfortable case (60 km → 50 km, longest 25 → 30) 0 / 5 weeks, share 0.6, unflagged |
| AC-F06-2 the +10 % rule bites, flag never relaxes it | `f06-ramp.acceptance.test.ts` "AC-F06-2" describe (5 tests); `f06-barrel` 8-week re-check; `f06-environment-matrix.test.mjs` child | PASS | 8 weeks → exact `toEqual` `{ready: false, volumeReady: false, longRunReady: false, 9, 18, volumeMissingWeeks: 1, longRunMissingWeeks: 10, missingWeeks: 10, 0.682, true, true}`; 18 weeks → ready, 0 missing; 9 weeks → volume ready / long run 9 short; allowance 0.6 (flagged) vs 0.7 vs 1.0 → **every** readiness/missing field identical (`volumeMissingWeeks` stays 1, `missingWeeks` 10, `ready` false) while `longRunRampAllowed` flips; slow ramp `maxWeeklyIncreasePct: 2` with allowance 1 → `weeksNeededVolume` 40, `volumeMissingWeeks` 20, `ready` false (`Math.ceil(Math.log(44/20)/Math.log(1.02)) === 40` re-derived); `ready` unaffected by the share at 30 weeks |
| AC-F06-3 boundaries | `f06-boundaries.acceptance.test.ts` (20 tests, AC-F06-3 describes); `f06-property` engineered cases | PASS | `peakWeeklyKm === avgWeeklyKm4w` → 0 weeks (and `<` → 0); `peakLongRunKm === longestRecentRunKm` → 0 (and `<` → 0); `weeksAvailable` 9 → ready / 8 → `volumeMissingWeeks` 1, `missingWeeks` 1, `ready` false; 18 → ready / 17 → `longRunMissingWeeks` 1; `weeksAvailable: 0` → ready only when both needs are 0, owner at 0 → `missingWeeks` 18 (larger need), volume-only at 0 → 9; property counters prove `exactWeeksEqual > 0`, `weeksZero > 0`, `zeroNeeds > 0` |
| AC-F06-4 formula table | `f06-ramp.acceptance.test.ts` "AC-F06-4" `it.each` (5 tests) | PASS | volume 20 → 40 @10 % → 8, @20 % → 4; 20 → 25 @10 % → 3; 50 → 60 @10 % → 2; long run 12 → 30 at step 1 → 18, 2 → 9, 0.5 → 36, 5 → 4 (ceil). Each row re-derives the value from the card formula inside the test (anti-vacuity), asserts `weeksNeeded* === expected` at `weeksAvailable = expected` (ready) and `expected - 1` (`missingWeeks === 1`, not ready); fractional (0.5) and large (5) steps keep integer week counts |
| AC-F06-5 share edges | `f06-boundaries.acceptance.test.ts` "AC-F06-5" describe (10 tests) | PASS | 30/50 with 0.6 → `peakLongRunShare` 0.6, `longRunShareExceedsLimit` false, `longRunRampAllowed` false (strict `>`); 601/1000 → 0.601, true; 30/30 (share 1) → true; 30.02/50 → 0.6 false, 30.03/50 → 0.601 true (round before compare); 1/3 → 0.333, 2/3 → 0.667 (half-up); allowance 1.5 → never flags; allowance 0 → 0.033 flagged; `peakLongRunKm 45 > peakWeeklyKm 44` → `RangeError` naming `peakLongRunKm`, `peakWeeklyKm`, `45`, `44`; shared fixture unchanged after calls |
| AC-F06-6 invalid input, failure modes, security | `f06-invalid-input.acceptance.test.ts` (72 tests); `f06-environment-matrix.test.mjs` (8 invalid calls × 8 env combos) | **PASS with note (see D-03-F06-1)** | `avgWeeklyKm4w` `-1/-0.001/NaN/±Infinity` and `0` while rising; `longestRecentRunKm`, `maxLongRunKm`, `allowLongRunShareAbove` negative and non-finite; `peakWeeklyKm` / `peakLongRunKm` `0/-1/NaN/±Infinity`; `peakLongRunKm > peakWeeklyKm`; conditional `maxWeeklyIncreasePct` `0/-5/NaN/±Infinity` rejected while rising **and accepted (0, −5) when flat**; conditional `longRunStepKm` `0/-1/NaN/±Infinity` rejected while rising **and accepted (0, −1) when flat**; `weeksAvailable` `-1/-0.5/0.5/1.5/2.5/NaN/±Infinity` rejected, `0` accepted; every error is a `RangeError` naming the argument **and** the value; the three new discriminator tests prove the offending field is blamed and a valid neighbour is not (M22 bite); a valid 7 × 4 grid asserts finite, integer, non-negative week fields, `missingWeeks === max(...)`, `ready === volumeReady && longRunReady`, `longRunRampAllowed === longRunShareExceedsLimit`; `weeksAvailable: 500` → ready; oversized magnitude (1e-9 → 1e9 at 10 %, step 1) → 435 / 1e9 weeks, all fields finite; script payload `"; process.exit(1); //<script>alert(1)</script>` in all 9 numeric positions → `RangeError` naming the argument, no execution, no return; `null`/`undefined`/`true`/`{}` casts → `RangeError`. **Note:** the "no `Infinity` in a successful result" clause is breached for degenerate positive magnitudes (D-03-F06-1) |
| AC-F06-7 determinism, purity, immutability, env matrix, source scan | `f06-determinism.acceptance.test.ts` (7 tests); `f06-source-scan.test.mjs` (14 tests, 4 suites); `f06-environment-matrix.test.mjs` (2 tests) | PASS | two calls → deep-equal, `not.toBe`; byte-identical `JSON.stringify`; interleaved inputs leak no state; mutating a returned object does not change a later call; deep-frozen profile/constraints unchanged after calls at 0/8/30 weeks and still compute/throw correctly; full valid grid deep-equal across two runs. Source scan: `volume.ts` has **no import declaration at all** (`config.ts` not imported), computes `Math.log`/`Math.ceil`, carries no VDOT coefficient/`Math.exp`, no `1.1`/`10`/`0.6`/`30` literal in code (with bite + non-match negative controls and a comment-stripping control), quoted literals are only the nine contracted argument names (English-sentence negative control), template literals only inside `throw new RangeError`, no `toFixed`/`Intl`/`toString`/`String(`/`JSON.stringify`; purity tokens (`Date.now`, `new Date()`, `Date.parse`, `Math.random`, `crypto`, `fetch(`, `XMLHttpRequest`, `console.`, `process`, `node:`/`zod`/`@coach/`/`dexie` imports, `eval(`, `new Function(`, `localStorage`, `sessionStorage`, `indexedDB`, `document.cookie`, `require(`, `NODE_ENV`, `Intl.`/`toLocale*`, `: any`) absent from **every** file under `packages/fitness/src` — each pattern has a bite sample (23/23); no `while (` loop in any source module. Environment matrix: `volume.ts` compiled out of tree with the repo `tsc` and evaluated in 8 child processes (4 × `NODE_ENV` × `TZ` `UTC`/`Australia/Sydney`); the child echoes the `TZ`/`NODE_ENV` it actually saw (matrix cannot go vacuous), all ten scenarios, the 8 error messages and the card results are **byte-identical across all 8**, and the card values still hold under `Australia/Sydney` + `NODE_ENV=production` |
| AC-F06-8 barrel and package contract, root gates | `f06-barrel.acceptance.test.ts` (8 tests); `f06-package-contract.test.mjs` (22 tests, 8 suites); `tests/f01` (77); root gauntlet | PASS | `barrel.volumeReadiness === volumeReadiness` by identity, `length === 3`; exact eight-name runtime surface (`FITNESS_CONFIG`, `equivalentTime`, `feasibility`, `selectBaselineVdot`, `smoothVdot`, `trainingPaces`, `vdotFromResult`, `volumeReadiness`); `PACKAGE_NAME` retired; the three F06 types plus the module-private helpers/constants (`weeksForVolume`, `roundShare`, `assert*`, `PERCENT_SCALE`, `SHARE_SCALE`, `HALF_UNIT`, `NO_WEEKS`) are not runtime exports; `FITNESS_CONFIG` frozen through the barrel. Package contract: `index.ts` re-exports only relative modules, exactly one value + one type line for `./volume`, every earlier module still present; `tsc --strict --noEmit` positive type probe (barrel-only import, `FitnessProfile`-shaped object with extra fields assignable without a cast, all eleven result fields typed) passes and its negative control (two-argument call + string `avgWeeklyKm4w`) fails with `error TS`; `packages/fitness/src` is flat and **exactly 16** files; `package.json` has no dependency of any kind and only the `typecheck` script; `tsconfig.json` unchanged; `pnpm-lock.yaml` importer `packages/fitness: {}`; `index.test.ts` pins the eight-name exact `toEqual` set and names no erased type. Root gates in the table below |

## QA-Owned Pin Adaptations (verified this run, no weakening)
| File | Adaptation | Verdict |
|---|---|---|
| `tests/f01/workspace-contract.test.mjs` | exact flat `packages/fitness/src` set **14 → 16** (`volume.ts`, `volume.test.ts`); flat-layout guard and dependency-free guards unchanged; comment records the 6 → 8 → 10 → 12 → 14 → 16 chain | correct, additive |
| `tests/phase-03/f01-…/f01-package-contract.test.mjs` | own `F01_SRC_FILES` set **16** + `length` assertion **16** | correct, additive |
| `tests/phase-03/f02-…/f02-package-contract.test.mjs` | `F02_SRC_FILES` 16 + `length` 16 | correct, additive |
| `tests/phase-03/f03-…/f03-package-contract.test.mjs` | `F03_SRC_FILES` 16 + `length` 16 | correct, additive |
| `tests/phase-03/f04-…/f04-package-contract.test.mjs` | `F04_SRC_FILES` 16 + `F04_SRC_FILES.length === 16` | correct, additive |
| `tests/phase-03/f05-…/f05-package-contract.test.mjs` | `F05_SRC_FILES` 16 (joins the set at F06 per the card) + `length` | correct, additive |
| `tests/phase-03/f01…f05` barrel acceptance suites | exact runtime-surface `toEqual` arrays **seven → eight** names (`volumeReadiness`), still sorted, still exact; leak-check name lists untouched | correct, additive |

No assertion was deleted, skipped, focused, `todo`'d or loosened: every pin stays an exact
`toEqual`/`deepStrictEqual` set. Stale header docblocks in the `f03`/`f04`/`f05` barrel suites
still described the pre-F06 surface ("six names"/"seven names") while the arrays were already
eight — corrected this run (comment-only, no assertion touched): QA note **N2**.

## Commands Reproduced (this run, from the repo root)
| Command | Result | Evidence |
|---|---|---|
| `node --test tests/phase-03/f06-volume-readiness/*.test.mjs` **×3** | PASS ×3, **0 `not ok`** | 38 tests / 13 suites / 38 pass / 0 fail each run (env-matrix 2, package-contract 22, source-scan 14) |
| `npx vitest run --config tests/phase-03/vitest.config.ts f06-volume-readiness` **×3** | PASS ×3, 0 failures | 7 files / **131** tests each run (owner 8, determinism 7, ramp 15, boundaries 20, invalid-input 72, property 1, barrel 8). Was 127 before the 4 tests added this run |
| `npx vitest run --config tests/phase-03/vitest.config.ts` | PASS | 43 files / **725** tests (was 721) |
| `node --test tests/phase-03/**/*.test.mjs` | PASS | 71 suites / 207 tests / 0 fail |
| `node --test tests/f01/*.test.mjs` | PASS | 20 suites / **77** tests / 0 fail |
| `pnpm install --frozen-lockfile` | PASS (exit 0) | `Lockfile is up to date, resolution step is skipped` / `Already up to date` / `Done in 478ms using pnpm v10.18.0` |
| `pnpm lint` | PASS (exit 0) | `eslint .` — no findings |
| `pnpm typecheck` | PASS (exit 0), **8** `Done` | `grep -c "typecheck: Done"` → **8** (`apps/api`, `apps/web`, `packages/{agent,coach-engine,fitness,planner,shared,storage}`) |
| `env -u NODE_ENV pnpm test` | PASS | `Test Files 56 passed (56)` / `Tests 1477 passed (1477)` |
| `NODE_ENV=development pnpm test` | PASS | 56 files / 1477 tests |
| `NODE_ENV=test pnpm test` | PASS | 56 files / 1477 tests |
| `NODE_ENV=production pnpm test` | PASS | 56 files / 1477 tests |
| `pnpm format:check` | PASS (exit 0) | `All matched files use Prettier code style!` |
| `pnpm build` | PASS (exit 0) = pinned baseline | `dist/index.html 0.57 kB` / `dist/assets/index-By-q5NCC.css 7.22 kB` / `dist/assets/index-CT6Zp-1k.js 348.14 kB │ gzip: 108.18 kB` / `precache 7 entries (347.71 KiB)` / `Done` |
| `npx vitest run --project packages/fitness` | PASS | 8 files / **338** tests; `src/volume.test.ts` **79** tests — matches the dev report |
| regression, Phase 02 QA (`tests/phase-02`) | PASS | Vitest `47 files / 2371 tests`; `node --test` **264 tests / 69 suites / 0 fail** |
| regression, Phase 01 node suites | PASS | `tests/f02` 38/38, `f03` 76/76, `f04` 121/121, `f05` 89/89, `f06` 56/56, `f07` 56/56 — all 0 fail |

Independently reproduced every number the developer reported (install, lint, 8-Done typecheck,
1477 tests ×4, format, build artefact sizes, 79 colocated tests, 338 package tests).

## Extra Checks
- **security/XSS:** numbers only — the function accepts numbers, produces no strings other than
  `RangeError` messages, parses/executes nothing (source scan: quoted literals are only the nine
  argument names; template literals only inside `throw new RangeError`; no `eval`/`new Function`).
  A `"; process.exit(1); //<script>alert(1)</script>` payload in each of the nine numeric
  positions throws `RangeError` naming the argument with no return value; `null`/`undefined`/
  `true`/`{}` casts also fail closed as `RangeError` (no `TypeError`).
- **oversized input:** a valid extreme pair (`avgWeeklyKm4w` 1e-9 → `peakWeeklyKm` 1e9 at 10 %,
  `longRunStepKm` 1) returns 435 / 1e9 whole weeks with all fields finite and non-negative (new
  test this run). Degenerate *positive* magnitudes below double epsilon overflow — see
  D-03-F06-1.
- **offline / 375 px:** not applicable — pure numeric engine, no UI, no I/O.
- **privacy invariants:** no network (`fetch`/`XMLHttpRequest` absent), no storage
  (`localStorage`/`sessionStorage`/`indexedDB`/`document.cookie` absent), no `console.`, no clock
  (`Date.now`/`new Date()`/`Date.parse` absent), no ambient env (`process`/`NODE_ENV` absent), no
  `Intl`/locale read — scanned across every file under `packages/fitness/src`, each pattern with
  a bite sample.
- **determinism:** 10,000 seeded property cases (mulberry32 seed `0x0f06b011`, no ambient
  randomness) match the independent oracle on all eleven fields with anti-vacuity counters for
  every branch; byte-identical output across 4 × `NODE_ENV` × 2 × `TZ`; ×3 runs of both F06
  suites showed no flakiness.
- **regression:** root `pnpm test` ×4 `NODE_ENV` (56 / 1477), `packages/fitness` (8 / 338),
  `tests/f01` (77), Phase 02 QA (2371 Vitest + 264 `node --test`), Phase 01 node suites
  (f02–f07, 436 tests) — all green, 0 failures.

## Mutation Controls
**Not run.** The previous QA run was interrupted by a tool permission denial while building a
scratch mirror for mutation controls, and this run did not attempt mutation testing or scratch
copies. A mutation score therefore cannot be claimed for F06 in this report.

The previous session's scratch harness (`scratchpad/mutate-f06.mjs`, 28 mutants M01–M28) is still
on disk; its results log was never produced, so **whether M22 actually survived is unknown** from
the recorded evidence. Static analysis of M22 (mutant: `assertPositiveFinite('peakWeeklyKm', …)`
→ `assertFiniteNonNegative('peakWeeklyKm', …)`):
- accept/reject behaviour is **unchanged for every input** — with `peakWeeklyKm: 0` any legal
  `peakLongRunKm > 0` makes the cross-field guard `peakLongRunKm > peakWeeklyKm` fire, so the call
  still throws `RangeError`;
- the only observable difference is the **message**: cross-field
  `Expected peakLongRunKm to be no greater than peakWeeklyKm, received peakLongRunKm 1 and
  peakWeeklyKm 0` vs the delivered `Expected peakWeeklyKm to be greater than 0, received 0`;
- both the QA rows and the developer-owned colocated rows asserted only `toContain(name)` +
  `toContain(value)`, which the cross-field text also satisfies — so M22 **would have survived**
  as a message-only (otherwise equivalent) mutant.
QA closed the gap this run (D-03-F06-2): two discriminating tests now assert the offending field
is named and the valid neighbour is **not**, with a negative control proving the predicate rejects
the cross-field message. Under M22 the `peakWeeklyKm: 0` discriminator fails, so a future mutation
run kills M22. No production code was touched.

## Defects
| Id | Severity | Spec ref | Repro | Expected vs actual |
|---|---|---|---|---|
| D-03-F06-1 | **minor — CLOSED in rework loop 1 (QA round 2)**; see the addendum ("D-03-F06-1 closure", two-sided repro, new pins, mutation controls) | F06 card REQ-F06-8 ("No `NaN`, no `Infinity`, no negative week count"), AC-F06-6 ("no `NaN`/`Infinity`/negative week count in a successful result"), `volume.ts` docblock ("No `NaN`, `Infinity` or negative week count ever escapes") | Compile once and evaluate the delivered module (no repo edit): `tsc --outDir <scratch> --rootDir packages/fitness/src --module commonjs --moduleResolution node10 --target ES2022 --skipLibCheck packages/fitness/src/volume.ts`, then in node: `volumeReadiness({avgWeeklyKm4w: 20, longestRecentRunKm: 12}, {maxWeeklyIncreasePct: 1e-15, allowLongRunShareAbove: 0.6, maxLongRunKm: 30, peakWeeklyKm: 44, peakLongRunKm: 30, longRunStepKm: 1}, 30)`; also `{avgWeeklyKm4w: Number.MIN_VALUE, …}` with the §4.1 constraints, and `longRunStepKm: Number.MIN_VALUE` | Expected: a `RangeError`, or a finite whole-week answer (the result never carries `Infinity`). Actual: the call **succeeds** and returns `weeksNeededVolume: Infinity`, `volumeMissingWeeks: Infinity` (and `missingWeeks: Infinity`); `avgWeeklyKm4w: 5e-324` → `weeksNeededVolume: Infinity`; `longRunStepKm: 5e-324` → `weeksNeededLongRun: Infinity`. Cause: `maxWeeklyIncreasePct` in (0, ~1.11e-14] makes `1 + pct/100 === 1` → `Math.log(1) === 0` → `ratio/0 = Infinity`; a positive divisor ≤ ~1e-308 (`avgWeeklyKm4w`, `longRunStepKm`) overflows the ratio/quotient. Not reachable from §4.1/Appendix A template values (`maxWeeklyIncreasePct` 10, `longRunStepKm` 1, km-scale averages). Suggested (developer) fix: reject `maxWeeklyIncreasePct` where `1 + pct/100 === 1` (or require the factor to be > 1 after rounding) and reject non-safe-positive divisors, so the guards stay fail-closed. QA added **no** failing test (the card's enumerated AC-F06-6 cases all pass); the repro above is the pin |

**Counts (round 1): 0 blocker / 0 major / 1 minor (open, D-03-F06-1).** Round 2: **0 / 0 / 0** — see
the addendum.

## QA Notes
- **N1 — M22 analysis** (see "Mutation Controls"): M22 is behaviourally equivalent apart from the
  error message; unknown whether it survived the interrupted previous run; bite now closed by the
  D-03-F06-2 tests.
- **N2 — stale docblocks fixed.** The `f03`/`f04`/`f05` barrel acceptance suites' header comments
  still listed the pre-F06 runtime surface; corrected to the eight names (comment-only).
- **N3 — QA-owned tests added this run (4 tests, 127 → 131):** the two guard-discriminator tests,
  their negative control, and the oversized-magnitude invariant test.
- **N4 — test-bite gap closed (D-03-F06-2, minor, closed in this run):** `peakWeeklyKm: 0` /
  `peakLongRunKm: 0` rows previously only asserted `toContain`, which the cross-field guard's
  message also satisfies; they now discriminate. No production change.
- **N5 — `avgWeeklyKm4w: 0`** is reported as `RangeError` per the card (division-by-zero resolved
  fail-closed, not `Infinity` weeks); how Phase 4 seeds a starting volume for a brand-new runner
  remains a Phase 4 card decision (Scope Out).
- **N6 — long-run share flag** is reported, never applied: `longRunRampAllowed ===
  longRunShareExceedsLimit` on every call and `ready` never reads it; no relaxation of the +10 %
  rule was reachable with allowance ≥ share, allowance > 1, allowance 0, or a deliberately slow
  ramp (`maxWeeklyIncreasePct` 2).

## Verdict
**Round 1 (superseded): PASS WITH NOTES** — 8/8 acceptance criteria pass (AC-F06-6 with the noted
edge), **0 blocker / 0 major / 1 minor** open defect (D-03-F06-1, degenerate positive magnitudes
yield `Infinity` week counts), one test-bite gap closed inside QA (D-03-F06-2), mutation controls
**not run**.

**Round 2 (rework loop 1 — current verdict): PASS WITH NOTES** — **8/8 acceptance criteria PASS,
`D-03-F06-1` CLOSED, 0 blocker / 0 major / 0 minor open.** See the addendum below.

---

## Rework Loop 1 — QA Re-verification (round 2, `D-03-F06-1` closure)

Gate instruction re-verified: `docs/reports/phase-03/features/F06-volume-readiness-gate.md` §2
(R-01 / DR-46), its §3 Allowed Files and §4 Closure conditions. QA read the card, gate, dev report
"## Rework 1" and the delivered module; tests were written from R-01 first (the three repro calls,
the finiteness-not-magnitude boundaries, the flat-target conditional guards, the finite-result
invariant), then the delivered code was diffed against the round-1 module to confirm the scope guard
and to hunt coverage gaps.

### Environment (round 2)
- branch `phase-03-fitness-model`, HEAD `20631fb` (`phase-03: feasibility label and B-goal table
  [F05]`); F06 is **still uncommitted** working-tree evidence — the gate was SEND BACK so no commit
  was authorized (`B-03-10`); the orchestrator owns git and the fresh-clone re-check
- Node **v22.19.0**, pnpm **10.18.0**, macOS
- QA edits this round: **+1 QA-owned test file**
  (`tests/phase-03/f06-volume-readiness/f06-nonfinite-guard.acceptance.test.ts`, 17 tests) and this
  addendum only. **No production code, config, manifest, lockfile, PM doc or dev-report change; no
  git / deploy / secret command; `.openidea/` untouched.**

### Diff review — what rework 1 changed in `packages/fitness/src/volume.ts`

QA holds its own round-1 scratch copy of the module (mirror `f06-mirror`, 249 lines — the round-1
delivered code); `diff -u` against the delivered 283-line file shows the complete change is the four
authorised hunks plus the `@throws` docblock:

| Hunk | Delivered code | R-01 requirement |
|---|---|---|
| guard (a) | in `weeksForVolume`, after the flat-target early return: `const growthFactor = 1 + maxWeeklyIncreasePct / PERCENT_SCALE; if (growthFactor === 1) throw new RangeError(…)` naming `maxWeeklyIncreasePct` **and** the received value | tolerance-free form `1 + pct/100 === 1`, **no new constant** — ✔ |
| guard (b) | after `const growthRatio = peakWeeklyKm / avgWeeklyKm4w;`: `if (!Number.isFinite(growthRatio)) throw new RangeError(…)` naming `avgWeeklyKm4w` and its value | ✔ |
| guard (c) | in `weeksForLongRun`: `const weeksNeededLongRun = remainingKm / longRunStepKm; if (!Number.isFinite(weeksNeededLongRun)) throw new RangeError(…)` naming `longRunStepKm` and its value; `return Math.ceil(weeksNeededLongRun)` | ✔ |
| final invariant | in `volumeReadiness`, immediately after the two week counts: `if (!Number.isFinite(weeksNeededVolume)) …` and `if (!Number.isFinite(weeksNeededLongRun)) …`, each naming the result field and the value | ✔ (R-01 item 4) |
| docblock | `@throws` lists the three new classes; line "No `NaN`, `Infinity` or negative week count ever escapes" kept | ✔ |

Scope guard — every "explicitly NOT authorized" item checked against the delivered file:

- **No export / signature / config change.** `git diff packages/fitness/src/index.ts` is still the
  two contracted F06 lines only (`export { volumeReadiness } from './volume';` + the typed
  re-export); `index.test.ts` still differs by the single additive `'volumeReadiness'` name. Rework 1
  touched neither. `packages/fitness/src` is still exactly **16** files and the runtime surface
  exactly **8** names (`tests/f01` 77/77; `f06-barrel.acceptance.test.ts` 8/8).
- **No `Math.log1p`, no formula rewrite, no clamp / saturation / `Number.MAX_VALUE` ceiling.**
  `grep -n "1e-14\|log1p\|1\.1\|1e-15\|1e-13\|MAX_VALUE\|MAX_SAFE" packages/fitness/src/volume.ts`
  → **no matches** (exit 1). The formula stays
  `Math.ceil(Math.log(growthRatio) / Math.log(growthFactor))` and the linear
  `Math.ceil(… / longRunStepKm)`; the only constants are the four pre-existing
  `PERCENT_SCALE`/`SHARE_SCALE`/`HALF_UNIT`/`NO_WEEKS`.
- **No new threshold or quoted literal.** All four new messages are template literals inside
  `throw new RangeError(…)`; the AC-F06-7 source scan (incl. the magic-literal and quoted-literal
  scans) is green — 14/14 in `f06-source-scan.test.mjs`.
- **Guards run before the arithmetic they protect** (growth-factor check before the ratio/log, ratio
  check before `Math.log(growthRatio)`, quotient check before `Math.ceil`).
- **Nothing changed for accepted inputs**: the AC-F06-1 owner `toEqual`, AC-F06-2 8/18-week cases,
  AC-F06-3 boundaries, AC-F06-4 formula table, AC-F06-5 share edges, the 72-test AC-F06-6 matrix,
  the AC-F06-7 determinism / 8-combination env matrix / source scans and AC-F06-8 barrel/package
  contract are all green and unedited (see the command table; the pre-existing 131 F06 Vitest tests
  pass unchanged).

### Two-sided repro evidence (fail-before → pass-after)

QA compiled the **pre-rework** module (round-1 scratch copy) and the **delivered** module out of
tree with the repo `tsc` (`--module commonjs --moduleResolution node10 --target ES2022
--skipLibCheck`) and ran the three R-01 repro calls in node
(`scratchpad/f06-rework/probe.mjs`, outputs in `before-probe.txt` / `after-probe.txt`). Deterministic,
synthetic §4.1 / Appendix A values only; the repo was never edited.

**BEFORE — round-1 module (249 lines): all three calls SUCCEEDED with `Infinity`**

```text
(a) log collapse  maxWeeklyIncreasePct 1e-15
  RETURNED: nonFinite=[weeksNeededVolume=Infinity, volumeMissingWeeks=Infinity, missingWeeks=Infinity]
(b) ratio overflow avgWeeklyKm4w 5e-324
  RETURNED: nonFinite=[weeksNeededVolume=Infinity, volumeMissingWeeks=Infinity, missingWeeks=Infinity]
(c) quotient overflow longRunStepKm 5e-324
  RETURNED: nonFinite=[weeksNeededLongRun=Infinity, longRunMissingWeeks=Infinity, missingWeeks=Infinity]
```

**AFTER — delivered module (283 lines): all three calls THROW `RangeError` naming argument + value**

```text
(a) THREW: RangeError: Expected maxWeeklyIncreasePct to lift the weekly growth factor above 1 when the peak week exceeds the current week, received 1e-15
(b) THREW: RangeError: Expected avgWeeklyKm4w to keep the peak-to-current weekly ratio finite when the peak week exceeds the current week, received 5e-324
(c) THREW: RangeError: Expected longRunStepKm to keep the long-run ramp finite when the peak long run exceeds the longest recent run, received 5e-324
```

**Fail-first with the QA pin itself.** The new test file was run against the pre-rework mirror
(`f06-mirror`, vitest, scratch only): **8 failed / 9 passed (17)** — the three guard pins, the
`1e-14` collapse pin, the "no result object" pin, the ratio-boundary pair and the 10,000-case sweep
fail (they saw a returned `Infinity`); the same file unedited against the delivered code is
**17/17**. Log: `scratchpad/f06-rework/failfirst-mirror.log`.

### New QA-owned pins added this round — `f06-nonfinite-guard.acceptance.test.ts` (17 tests)

| Group | Pins | Result |
|---|---|---|
| D-03-F06-1 repro pins (6) | `maxWeeklyIncreasePct` `1e-15` / `Number.MIN_VALUE` / `1e-14` → `RangeError` naming the argument and the value; `avgWeeklyKm4w: Number.MIN_VALUE` → `RangeError` naming `avgWeeklyKm4w` + `5e-324`; `longRunStepKm: Number.MIN_VALUE` → `RangeError` naming `longRunStepKm` + `5e-324`; none of the three returns a result object | PASS (these pins fail against the pre-rework module: 8 of the file's 17 fail there, 17/17 pass here) |
| finiteness-not-magnitude boundaries (4) | `maxWeeklyIncreasePct: 1e-13` succeeds with `Math.ceil(Math.log(44/20)/Math.log(1 + 1e-13/100))` (re-derived from REQ-F06-3 in the test; finite, integer, > 1e12, all fields valid); `avgWeeklyKm4w: 1e-9` → `peakWeeklyKm: 1e9` at 10 % with a long-run-flat template returns **435** weeks (`ceil(ln(1e18)/ln(1.1))`), ready, 0 missing; `longRunStepKm: 1e-9` returns **18e9** weeks (`ceil(18/1e-9)`), 17e9 missing at 1e9 available; ratio-boundary pair — `1e300 / 1e-8 = 1e308` (finite double) **succeeds** with a finite count, `1e300 / 1e-9 = 1e309` **throws** naming `avgWeeklyKm4w` | PASS |
| conditional guards while flat (5) | `maxWeeklyIncreasePct` `1e-15` / `1e-16` / `Number.MIN_VALUE` with a flat volume target → 0 volume weeks, valid result; `longRunStepKm` `1e-15` / `Number.MIN_VALUE` with a flat long-run target → 0 long-run weeks | PASS |
| finite-result sweep on a valid grid (1) | 5 profiles × 8 constraint variants × 5 `weeksAvailable` (`0`, `9`, `18`, `30`, `1e9`) = **175** calls; each success checked for: six numeric fields finite and `>= 0`, the five whole-week fields integers, `peakLongRunShare <= 1`, `missingWeeks === max(volumeMissingWeeks, longRunMissingWeeks)`, `ready === volumeReady && longRunReady`, `longRunRampAllowed === longRunShareExceedsLimit`, five booleans typed | PASS (0 violations) |
| 10,000 seeded extreme-magnitude sweep (1) | mulberry32 seed `0x0f06c0de`; pools spanning `Number.MIN_VALUE` … `Number.MAX_VALUE` for `avgWeeklyKm4w`, `maxWeeklyIncreasePct`, `longRunStepKm`, the peaks, `allowLongRunShareAbove`, `maxLongRunKm`, `weeksAvailable` (every **other** guard respected — cross-field `peakLongRunKm <= peakWeeklyKm`, positives where required, finite non-negative — so only guards (a)-(c) and the final invariant decide a case). Oracle: a throw must be a `RangeError` naming the responsible argument **and** echoing its received value (or one of the two `weeksNeeded*` fields); a success must satisfy the full eleven-field invariant above. Measured counters: **4,583 successes**, guard (a) **2,801**, guard (b) **1,797**, guard (c) **819**, `unexpectedThrow` **0**, non-finite fields **0**, bad shape **0**, final-invariant throws **0** (see note N8). Anti-vacuity asserts: successes > 0, each of the three guard counters > 0, `unexpectedThrow === 0` | PASS |

**The existing 10,000-case property test and degeneracy (R-01 closure condition).** The round-1
property generator cannot reach a degenerate input: its pools are bounded (`avgWeeklyKm4w >= 0.25`,
`maxWeeklyIncreasePct >= 0.5`, `longRunStepKm >= 0.25`, peaks `<= ~316 km`), so the largest reachable
ratio is **~1.3e3**, the smallest growth factor is **1.005** (`ln ≈ 4.99e-3`), the largest possible
`weeksNeededVolume` is **~1.5e3** and the largest long-run quotient **~253** — every generated case
is far inside the finite range: no `Math.log(1)` and no overflowing divisor is reachable. The test
also records an **unexpected throw as a failure** (`failures.push('case N: unexpected throw …')`), so
if the generator ever did reach a degenerate tuple the suite would fail loudly rather than silently
tolerate it. **No counter or assertion was weakened or removed**; the degenerate class is instead
covered by the separate extreme sweep above, whose oracle **expects** the `RangeError`.

### Mutation controls — targeted set for the rework hunks (ran this round)

The round-1 tool permission denial did not recur, so QA ran a **targeted** control set over the
rework hunks on a scratch copy only (`scratchpad/f06-rework/mutants-rework1.mjs`; the mirror is
seeded with the delivered `volume.ts`, one textual mutation at a time, then the F06 QA Vitest suite
runs there and the mirror is restored to its 249-line round-1 baseline — the repo is never edited).
The mirror carries the round-1 snapshot of the F06 Vitest suite (127 tests) + the 17 new pins = 144.

| Id | Mutant | Result | Killed by |
|---|---|---|---|
| M01 | sanity — delivered module unmutated | 144/144 pass (survives, as intended) | — |
| M02 | guard (a) removed (pre-rework behaviour) | **KILLED** — 140 pass / 4 fail | the three `maxWeeklyIncreasePct` pins + the 10,000 extreme sweep |
| M03 | guard (b) removed | **KILLED** — 141 pass / 3 fail | the `avgWeeklyKm4w Number.MIN_VALUE` pin, the ratio-boundary pair, the 10,000 sweep |
| M04 | guard (c) removed | **KILLED** — 142 pass / 2 fail | the `longRunStepKm Number.MIN_VALUE` pin + the 10,000 sweep |
| M05 | final finite-result invariant removed | **SURVIVED** — 144/144 | analysed equivalent: guards (a)-(c) leave both week counts finite, so neither branch is reachable (the 10,000 extreme sweep measured `finiteInvariantThrow = 0`). Same class as the round-1 `M09` equivalent mutant; kept as the R-01 item 4 belt-and-braces invariant (note N8) |
| M06 | guard (a) rewritten as a `Math.abs(growthFactor - 1) < 1e-14` tolerance (DR-46 forbids it) | **KILLED** — 142 pass / 2 fail | the `1e-13` success boundary + the valid-grid sweep |
| M07 | magnitude ceiling (`weeksNeededVolume > 1e9` or `weeksNeededLongRun > 1e9` → throw) instead of finiteness | **KILLED** — 140 pass / 4 fail | the `1e-13` boundary, the `1e-9` step pin, the valid-grid sweep and the 10,000 sweep |

**6 of 7 controls killed; 1 equivalent survivor (M05).** This is a targeted bite proof for the
rework hunks, **not** a mutation score for F06: the round-1 28-mutant harness was interrupted and
still has no complete run, so no overall mutation score is claimed for the feature.

### Commands Reproduced (round 2, from the repo root, after the final edit)

| Command | Result | Evidence |
|---|---|---|
| `npx vitest run --config tests/phase-03/vitest.config.ts f06-volume-readiness` **×3** | PASS ×3 | **8 files / 148 tests** each run (`f06-nonfinite-guard` 17 new; was 7 / 131) |
| `node --test tests/phase-03/f06-volume-readiness/*.test.mjs` **×3** | PASS ×3, **0 `not ok`** | `# tests 38 / # suites 13 / # pass 38 / # fail 0` each run (env-matrix 2, package-contract 22, source-scan 14) |
| `npx vitest run --config tests/phase-03/vitest.config.ts` | PASS | **44 files / 742 tests** (was 43 / 725; +1 file / +17 tests = this round's pins), isolated |
| `node --test tests/phase-03/*/*.test.mjs` | PASS, 0 `not ok` | **71 suites / 207 tests / 0 fail** (unchanged) |
| `node --test tests/f01/*.test.mjs` | PASS, 0 `not ok` | **20 suites / 77 tests / 0 fail** (exact flat **16**-file `src` set) |
| `pnpm install --frozen-lockfile` | PASS (exit 0) | `Lockfile is up to date, resolution step is skipped` / `Already up to date` / `Done in 493ms using pnpm v10.18.0` |
| `pnpm lint` | PASS (exit 0) | `eslint .` — no findings |
| `pnpm typecheck` | PASS (exit 0), **8** `Done` | `grep -c "typecheck: Done"` → **8** |
| `env -u NODE_ENV pnpm test` | PASS | `Test Files 56 passed (56)` / `Tests 1486 passed (1486)` |
| `NODE_ENV=development pnpm test` | PASS | 56 / 1486 |
| `NODE_ENV=test pnpm test` | PASS | 56 / 1486 |
| `NODE_ENV=production pnpm test` | PASS | 56 / 1486 |
| `pnpm format:check` | PASS (exit 0) | `All matched files use Prettier code style!` |
| `pnpm build` | PASS (exit 0) = pinned baseline | `dist/index.html 0.57 kB` / `dist/assets/index-By-q5NCC.css 7.22 kB` / `dist/assets/index-CT6Zp-1k.js 348.14 kB │ gzip: 108.18 kB` / `precache 7 entries (347.71 KiB)` / `Done` |
| `npx vitest run --project packages/fitness` | PASS | 8 files / **347** tests; `src/volume.test.ts` **88** tests |
| `ls packages/fitness/src \| wc -l` | **16** | unchanged; runtime surface exactly **8** names |
| `grep -n "1e-14\|log1p\|1\.1\|1e-15\|1e-13\|MAX_VALUE\|MAX_SAFE" packages/fitness/src/volume.ts` | no matches (exit 1) | no threshold literal, no `Math.log1p`, no ceiling |
| regression, Phase 01 node suites | PASS | `tests/f02` **38/38**; `tests/f03…f07` with `--test-concurrency=1` **398/398** (`# tests 398 / # suites 87 / # fail 0`, zero `not ok`) — sequential per DR-42 C / `B-03-05`; Phase 01 total **513/513** |
| regression, Phase 02 QA (`tests/phase-02`) | PASS | Vitest **47 files / 2371 tests** (isolated); `node --test` **264 tests / 69 suites / 0 fail**, zero `not ok` |

Every number the developer reported for rework 1 (88 colocated tests, 347 `packages/fitness` tests,
1486 root tests ×4 `NODE_ENV`, 8-Done typecheck, build = pinned baseline, `grep` exit 1, 131-test
F06 suite unchanged at the time of the dev report) was reproduced independently; the F06 QA count is
now 148 because of this round's 17 new pins.

### Acceptance Evidence (round 2 — AC table delta)

| Criterion | Test or command | Result | Evidence |
|---|---|---|---|
| AC-F06-6 invalid input, failure modes, security | `f06-invalid-input.acceptance.test.ts` (72) + **`f06-nonfinite-guard.acceptance.test.ts` (17, new)** + `f06-environment-matrix.test.mjs` (8 invalid calls × 8 env combos) | **PASS (D-03-F06-1 CLOSED)** | the round-1 matrix and the 72 rows are unchanged and green; the three R-01 classes now throw `RangeError` naming the argument and value in both the delivered module and the QA pins (two-sided repro above); the finite-not-magnitude boundaries succeed (`1e-13` pct, `1e-9 → 1e9` → 435, `1e-9` step → 18e9, `1e308` ratio); the 175-call valid grid and the 10,000 seeded extreme-magnitude sweep report **no non-finite value in any of the eleven fields** on any successful call; conditional guards still accept `0`/negative/`Number.MIN_VALUE`/`1e-15` while the corresponding target is flat |
| AC-F06-1 … AC-F06-5, AC-F06-7, AC-F06-8 | unchanged round-1 suites (`f06-owner`, `f06-ramp`, `f06-boundaries`, `f06-determinism`, `f06-source-scan`, `f06-environment-matrix`, `f06-barrel`, `f06-package-contract`, `tests/f01`) | **PASS unchanged** | 131 unchanged Vitest tests + 38 node tests + `tests/f01` 77/77 all green against the reworked module; nothing deleted, skipped, focused, `todo`'d or loosened |

### QA Notes (round 2)

- **N7 — the existing 10,000-case property generator cannot reach a degenerate input.** Its pools
  are bounded (see the paragraph above); the largest reachable ratio is ~1.3e3, the smallest growth
  factor ~1.005, and an unexpected throw is already a recorded failure. Counter set unchanged;
  nothing weakened. The degenerate class is covered by the new extreme-magnitude sweep, whose oracle
  expects the `RangeError`.
- **N8 — the final finite-result invariant is defensive (unreachable by analysis).** With guards
  (a)-(c) in place, `Math.log(growthRatio) / Math.log(growthFactor)` is a finite/finite quotient
  (`log(growthFactor) >= 2.22e-16` whenever `growthFactor !== 1`), and the long-run quotient is
  checked for finiteness before `Math.ceil`, so neither `weeksNeeded*` can be non-finite. Measured:
  `finiteInvariantThrow = 0` across the 10,000 extreme cases, and mutant **M05** (invariant removed)
  survives. It is the R-01 item 4 belt-and-braces requirement and fails closed if a future change
  opens a path guards (a)-(c) do not cover — **not a defect**, recorded so the PM does not read the
  M05 survival as a coverage hole.
- **N9 — round-2 QA test additions:** one new file, **17** tests (6 repro pins, 4 finiteness-not-
  magnitude boundaries, 5 flat-target conditional guards, 1 valid-grid invariant sweep over 175
  calls, 1 seeded 10,000-case extreme-magnitude sweep). F06 QA totals: Vitest **8 files / 148
  tests**, `node --test` **38 tests**.
- **N10 — mutation controls ran this round, but only as a targeted 7-control set for the rework
  hunks** (6 killed / 1 equivalent survivor); there is still no complete 28-mutant run for F06, so no
  overall mutation score is claimed. M22's bite was closed in round 1 by the discriminator tests
  (`D-03-F06-2`), which are unchanged and green.
- **N11 — F06 remains uncommitted at this round** (`B-03-10`): every number above is working-tree
  evidence on branch `phase-03-fitness-model` at HEAD `20631fb`. The F06 commit
  (`phase-03: volume readiness [F06]`) and the fresh-clone re-check remain orchestrator/PM actions
  and are authorized only at an ACCEPT gate. QA made no commit, push, rebase, deploy or secret
  command.
- **N12 — forward note `B-03-11` re-confirmed by this round's measurements:** after rework 1 the
  fitness model fails closed on degenerate magnitudes (`1 + pct/100 === 1`, overflowing ratio or
  quotient) rather than returning an infinite horizon, while finite-but-huge answers still succeed
  (`1e-13` pct, `1e-9 → 1e9` → 435 weeks, `1e-9` step → 18e9 weeks). The Phase 4 `generatePlan`
  card must resolve `maxWeeklyIncreasePct`, `longRunStepKm`, `avgWeeklyKm4w` and `peakWeeklyKm` to
  non-degenerate values (and must not add a clamp on the model's behalf). No Phase 3 action.

### Verdict (round 2)

**PASS WITH NOTES** — **8/8 acceptance criteria PASS**, **`D-03-F06-1` CLOSED** (two-sided repro:
three calls returned `Infinity` before, all three throw `RangeError` naming the argument and value
after; QA pins fail first against the pre-rework module and pass against the delivered one),
**0 blocker / 0 major / 0 minor open defects**, targeted mutation controls 6 killed / 1 equivalent
survivor, all previously accepted F06 evidence unchanged, root gates green as measured. The notes
(N7-N12) are non-blocking: the defensive invariant's equivalent mutant, the targeted (not full)
mutation set, and the outstanding commit / fresh-clone re-check owned by the orchestrator.
