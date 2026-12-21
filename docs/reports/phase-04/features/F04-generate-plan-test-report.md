# F04 Test Report

## Scope

F04 — `generatePlan(template, profile, goal, vdotInfo, now)` in
`packages/planner/src/generate-plan.ts` (+ the additive barrel lines and
`index.test.ts` names): weeks and the race week, phases/recovery/taper, distance resolution under
the +10 % rule, pace resolution with the VDOT blend, session/strength/test placement (incl. the
stale-fitness week-1 5K time trial), deterministic ids/`inputHash`, the four warnings and the
fail-closed input contract.

QA wrote `tests/phase-04/f04-generate-plan/**` from the card
(`docs/reports/phase-04/features/F04-generate-plan.md`, REQ-F04-1 … REQ-F04-12, AC-F04-1 …
AC-F04-12) **before** reading the implementation; the delivered code was read only afterwards to
classify the failing tests and close coverage gaps. The DR-55 authorized QA-only pin updates to
`tests/phase-04/f01…f03/**` and `tests/f01/workspace-contract.test.mjs` were applied. QA edited no
production, config, PM or developer file.

A leftover throwaway probe `tests/phase-04/f04-generate-plan/zz-probe.test.ts` (a `console.log`
dump with one unasserted `it('probe')`) was in the hand-off; it was **removed** — it is not a real
test and is collected by the phase-04 runner's `f*/**/*.test.ts` glob. No coverage was lost.

## Environment

- Branch `phase-04-planner`, HEAD `8fdb9b8`; F04 is delivered uncommitted by contract
  (`packages/planner/src/generate-plan{,.test}.ts` new, `src/index{,.test}.ts` modified).
- Working tree also carries the QA test files and the pre-existing `.commandcode/taste/taste.md` /
  `.openidea/` entries (not F04, not touched by QA).
- Node `v22.19.0`, pnpm `10.18.0`; `pnpm install --frozen-lockfile` clean.
- Clean clone: **no** (F04 is uncommitted; the commit decision belongs to the gate).
- Runners are isolated: QA-owned `tests/phase-04/vitest.config.ts`, the phase-02/phase-03 configs,
  and separate `node --test` guard families. Deterministic fixtures, fixed seeds, no network, no
  sleeping on real time. No `skip`/`only`/`todo` in the QA suites (grep-checked).

## Acceptance Evidence

| Criterion | Test or command | Result | Evidence |
|---|---|---|---|
| AC-F04-1 — 30-week owner plan, Monday start, race week last, schema-valid, byte-identical, inputs unmutated | `f04-weeks.test.ts` (30 tests) | **PASS** | `weeks.length === 30`; first `2026-11-23`, last `2027-06-14`; every `startDate` a Monday and consecutive weeks 7 days apart; `planSchema.safeParse` success; two runs `JSON.stringify`-identical; profile/goal/vdotInfo snapshots unchanged |
| AC-F04-2 — one quality (Sat) + one long (Sun) session every week; a test/TT week still has exactly one quality-day session | `f04-sessions-strength.test.ts` (17 tests) | **PASS** | every week exactly one `quality` on `sat` and one `long` on `sun` with the Monday+5/+6 date; the week-17 test week and the week-1 5K TT still carry exactly one Saturday session; titles are fixed English, ≤ 200 chars |
| AC-F04-3 — consecutive non-recovery weeks rise ≤ `maxWeeklyIncreasePct`, except the recovery return and a share-justified rise (owner plan + 500-case seeded grid) | `f04-volume-rule.test.ts` — owner + seeded-grid arms; **new large-fixed-test arm** | **FAIL** | owner plan and the 500-case grid produce **0** `+10 %` violations (and the grid's taper/pace/schema/throw arms are clean); a valid template with a fixed 26 km test in week 6 rises 23.0 → 44.0 km (+91 %, share 0.59 < 0.6) → `D-04-F04-2`. The **grid test is red on its AC-F04-4 recovery assertions only** (277 violations, see `D-04-F04-1`) |
| AC-F04-4 — `isRecovery` exactly every `recoveryWeekEvery`-th non-taper week; recovery `plannedKm` ≈ previous non-recovery week × `recoveryWeekFactor` (0.1 km) | `f04-phase-recovery-taper.test.ts` (17 tests) + grid recovery arm | **FAIL** | flags and taper are correct (weeks 4/8/12/16/20/24; never a taper week; `recoveryWeekEvery = 1`, `2` flag arms pass), but the volume relationship fails: `every = 2 / factor = 0.5` → week 2 9.5 (expected 9.0), week 18 10.6 (scalable expected 7.6; literal AC 18.15); seeded grid 277/500 violations → `D-04-F04-1` |
| AC-F04-5 — last `taperWeeks` weeks are `taper`, plan ends at the race week, earlier weeks `base\|build\|peak` | `f04-phase-recovery-taper.test.ts` | **PASS** | weeks 28/29/30 taper; 30-week split `base 14 / build 10 / peak 3 / taper 3` (largest remainder); 26-week split `12/9/2/3`; `taperWeeks = 0`, zero-fraction phase and one-week plan (single taper week) all honoured |
| AC-F04-6 — every run target resolves, label is the template token, integer pace in `[1, 3600]`, week-1 `trainingPaces(29.72)`, goal line at the race week, monotone capped blend | `f04-paces.test.ts` (15 tests) | **PASS** | 0 pace-contract violations over the owner plan; `trainingPaces(29.72)` in week 1; `goal` = 341 s/km; `threshold+5s`/`marathon-10s`/`goal+3s` resolved exactly; last week uses `currentVdot + realisticMaxRate × 29` (goal VDOT 37.9 is above the cap); no invented decline for a slower goal; all eight tokens resolve; `threshold-600s` and `equivalentTime`'s `RangeError` propagate without a clamp |
| AC-F04-7 — strength sessions on `profile.strengthDays`, A/B/C by position, 0 m, `[]` targets | `f04-sessions-strength.test.ts` | **PASS** | Mon/Wed/Thu, A/B/C (`A,B,C,A` for four days), 0 m, `[]`, `templateSessionId null`, `strengthTemplate` non-null; a run day is skipped (Mon quality → `['wed','thu']`); no `strengthDays` → no strength session and the plan is schema-valid |
| AC-F04-8 — `fraction:0.55` half test in week `roundHalfUp(0.55 × totalWeeks)`, stale VDOT adds the week-1 5K TT replacing the quality session + `stale_fitness`, measured adds none | `f04-sessions-strength.test.ts` + `f04-warnings.test.ts` | **PASS** | week 17 (30 weeks) test with `21 097 m`, `race` kind, `current_race` target, template quality dropped; integer week 5 and week 100 (clamped to 30) placed; `fraction:0.2` → week 6; a test at the goal distance gets a `goal` target; week-1 5K TT (`5000 m`, `current_race`, Saturday) + `stale_fitness`; measured has no TT/no `stale_fitness`; deterministic cyclic choice `q-base-tempo`/`q-base-strides`; ≤ 14 sessions |
| AC-F04-9 — `compressed_plan` when `available < weeks.min`, no warning above `weeks.max`, `long_run_share_above_limit`, `volume_ramp_unreachable` incl. zero rate/zero step/brand-new runner with no `RangeError` | `f04-weeks.test.ts`, `f04-warnings.test.ts` (18 tests) | **PASS** | 19-week compressed plan + warning first; exactly `weeks.min` (20) and `weeks.max` (40) without `compressed_plan`; extra base weeks first; share warning matches `share > flag` for flags 0.5…1; `maxWeeklyIncreasePct = 0` and `stepKm = 0` warn without a model `RangeError`; brand-new runner (`avgWeeklyKm4w = 0`, `longestRecentRunKm = 0`) never throws; compressed 8-week horizon stays schema-valid; fixed English messages with no user text; deterministic order |
| AC-F04-10 — fail closed on invalid inputs with a `RangeError` naming the argument/value, inputs unmutated | `f04-input-contract.test.ts` (72 tests) | **PASS** | hostile-cast matrix (`null`/`undefined`/string/number/`Symbol`/`bigint`/function) for template/profile/goal/vdotInfo never yields a `TypeError`; bad `now`, bad `raceDate`, `0`/`-1`/`NaN`/`±Infinity`/string VDOT, non-positive `time_s`/`distance_m`, negative/`NaN`/`Infinity` profile km, bad confidence all name the argument; zero profile distances and a 1-week plan accepted; profile arrays not mutated |
| AC-F04-11 — determinism/purity: 8 `NODE_ENV` × `TZ` combinations byte-identical, pure `src`, no `any` | `f04-determinism-purity.test.ts` (16) + `f04-environment-matrix.test.ts` (2) | **PASS** | exact flat 12-file `src`; 18-pattern purity table over all six production modules (with 8 planted-code bite controls) and the six colocated tests after literal/comment stripping; AST import scan (relative, `@coach/shared`, `@coach/fitness`, `vitest` in tests); no `any` in the two new files; 8 child processes (4 `NODE_ENV` × `{UTC, Australia/Sydney}`) produce identical owner/measured/compressed plans and echo the environment they actually saw; envelope check (`schemaVersion 1`, `createdAt = updatedAt`, `deletedAt null`, `templateId`, `version 1`, `fnv1a32:` hash ≤ 128, unique canonical ULIDs) |
| AC-F04-12 — barrel gains `generatePlan` + six types, runtime surface +1; `tests/f01` 78/78 | `f04-barrel.test.ts` (8) + `node --test tests/f01/*.test.mjs` | **PASS** | `Object.keys(barrel)` is exactly the seven names; `generatePlan` identical through barrel and module; six F04 types usable; `index.ts` is relative-only with no `PACKAGE_NAME`; `tests/f01` **78/78** (3/3 isolated runs) |

## Adaptations

### 1. Throwaway probe removed

`tests/phase-04/f04-generate-plan/zz-probe.test.ts` was a temporary `console.log` dump (weeks,
sessions, warnings) with a single `it('probe')` that asserted nothing. It was collected by the
runner glob and is not an acceptance test. Removed; the feature suite is the 11 files below.

### 2. Two wrong QA expectations corrected (no weakening)

Both were QA bugs against the card's own arithmetic, not production defects:

- `f04-distances.test.ts` › *"keeps the quality slot … (6 km) on non-recovery weeks"*: assumed every
  quality session's total equals the slot target. Under REQ-F04-4's literal
  `progress-<N> = max(0.1, target − N)`, the peak session `q-peak-race` (`2 + progress-2 + 2`)
  resolves to **8.0 km** at target 6, and week 25 (peak) does return 8. The test now computes the
  expected total from the selected template session's segments (`expectedSessionTenths`) at target
  6 — still an exact equality on the plan's meters.
- `f04-distances.test.ts` › *"ramps the quality run when stepKm is given"*: used the default stale
  VDOT, so week 1's quality slot is the **5K time trial (5.0 km)**, not a 6.0 km quality run; and it
  ignored the peak session's `+2` shape. It now uses `OWNER_MEASURED` (no time trial) and the same
  per-session contract arithmetic.
- `helpers.ts` gained `selectedTemplateSession`, `phaseIndexOf` and `expectedSessionTenths` (pinned
  from the card, not from the implementation) to keep those assertions exact.

No assertion was deleted, skipped, focused, early-returned or loosened; no tolerance/threshold was
changed.

### 3. Lint/format of QA-owned tests

Removed unused type imports (`FitnessProfileLike`, `GoalLike`, `Template`) in
`f04-input-contract.test.ts` and an unused loop index in `f04-volume-rule.test.ts`; ran Prettier on
the QA files. `pnpm lint` and `pnpm format:check` are green and `tests/f05`'s root-command guard is
89/89 again.

### 4. DR-55 C authorized QA-only pin updates (conditions 1–5)

Every edit is additive, exact and scoped to this feature's point-in-time facts; no negative
control, bad sample or guard-bite proof was removed or weakened; the bite proofs still bite on a
removed **or** extra entry (exact `toEqual`/`deepStrictEqual`/`Object.keys`/`length` pins).

| # | File | Assertion | Before → After |
|---|---|---|---|
| 1 | `tests/f01/workspace-contract.test.mjs` | planner exact `src` set | 10 exact names → 12 (+`generate-plan.test.ts`, `generate-plan.ts`), still exact `deepStrictEqual`; title/comment "ten F03" → "twelve F04"; flat/no-subdir assertions unchanged |
| 2 | `…/f01-package-and-purity.test.ts` | exact `SRC_FILES` (both arms) | 10 → 12 (+`generate-plan.test.ts`, `generate-plan.ts`) |
| 2b | same | `PRODUCTION_MODULES` | 5 → 6 (+`generate-plan.ts`) |
| 2c | same | `COLOCATED_TEST_FILES` | 5 → 6 (+`generate-plan.test.ts`) |
| 2d | same | `compressed_plan` literal arm (F04 card Interface Contract / dev Known Gaps 1) | "absent in every non-config, non-test module" → **exact scoping**: absent in every other module; in `generate-plan.ts` exactly **4** occurrences, each matching one of the four contracted warning-code positions (the `PlanWarningCode` union line, the `WARNING_MESSAGES` key, `code: 'compressed_plan'`, `message: WARNING_MESSAGES.compressed_plan`); `262144`/`262_144` stay forbidden in every module outside `config.ts`. A fifth occurrence, or any occurrence elsewhere, still fails |
| 3 | `…/f01-barrel.test.ts` | exact runtime surface | 6 → 7 (+`generatePlan`); title "after F04" |
| 4 | `…/f01-guard-bite.test.ts` | title text only | "exact ten-file pin" → "exact twelve-file pin"; **all assertions unchanged** (8/8 in the `tests/f01` run) |
| 5 | `…/f02-barrel.test.ts` | `RUNTIME_SURFACE` (both arms) | 6 → 7 (+`generatePlan`); titles updated |
| 6 | `…/f02-scope-boundary.test.ts` | `SRC_FILES` / `ALLOWED_PRODUCTION_PATHS` | 10 → 12 exact names; allowlist +`packages/planner/src/generate-plan.ts`, +`packages/planner/src/generate-plan.test.ts`; title "12-file (F02+F03+F04)" |
| 7 | `…/f03-barrel.test.ts` | exact runtime surface + `toHaveLength` | 6 → 7 names (+`generatePlan`), `toHaveLength(6)` → `7`; titles updated |
| 8 | `…/f03-purity.test.ts` | exact `SRC_FILES` / `PRODUCTION_MODULES` / `COLOCATED_TEST_FILES` | 10 → 12; 5 → 6 (+`generate-plan.ts`); 5 → 6 (+`generate-plan.test.ts`); title "twelve-file" |
| 9 | `…/f03-scope-boundary.test.ts` | `SRC_FILES` / `ALLOWED_PRODUCTION_PATHS` | 10 → 12 exact names; allowlist +the two `generate-plan` planner paths; title "twelve-file F04" |

No other pin file was edited; no production, `tests/f01/**` assertion content (beyond the exact
`src` pin authorized by the card), `tests/f04/**`, phase-02/03 test, AC, tolerance or threshold was
touched. Conditions **(1)** exact sets, **(2)** no deletions/skips/loosening, **(3)** new symbols and
files pinned everywhere, **(4)** every bite control preserved and still biting, **(5)** this diff
table all hold.

## Defects

| Id | Severity | Spec ref | Repro | Expected vs actual |
|---|---|---|---|---|
| `D-04-F04-1` | **major** | AC-F04-4 / REQ-F04-3 | `pnpm exec vitest run --config tests/phase-04/vitest.config.ts f04-phase-recovery-taper` and `… f04-volume-rule` (both deterministic, 3/3 runs) | Expected a recovery week's `plannedKm ≈ previous non-recovery week × recoveryWeekFactor` (±0.1 km). Actual: up to several km off at phase boundaries and after a test/TT week (277/500 seeded grid cases). `isRecovery`/taper flags themselves are correct |
| `D-04-F04-2` | **major** | AC-F04-3 / REQ-F04-5 | `pnpm exec vitest run --config tests/phase-04/vitest.config.ts f04-volume-rule -t "26 km test"` | Expected a +10 % cap with only the recovery-return and share-flag exceptions. Actual: a valid template with a fixed 26 km test in week 6 yields 23.0 → 44.0 km (+91 %, share 26/44 = 0.59 < 0.6), so neither exception applies |

### `D-04-F04-1` — recovery-week volume is not the previous non-recovery week × factor

**Evidence (deterministic, 3/3 identical runs):**

```
f04-phase-recovery-taper › respects a different recoveryWeekEvery (2) and factor (0.5)
  "week 2 recovery km 9.5 vs 6.50 (13.0 x 0.5)"
  "week 18 recovery km 10.6 vs 7.60 (15.2 x 0.5)"
f04-volume-rule › 500 deterministic cases
  277 grid violation(s)  (all recovery; 0 +10 %, 0 taper, 0 pace, 0 schema, 0 throws)
  "case 1: week 4 recovery km 12.5 vs 11.83 (16.9 x 0.7)"
```

**Reproduction steps:** generate with the QA fixture (owner profile, `now = '2026-11-23'`, stale
VDOT) and `recoveryWeekEvery = 2`, `recoveryWeekFactor = 0.5`.

- Week 1 = 18.0 km (5K time trial 5.0 + long 13.0). Week 2 is recovery at **9.5** (quality 3.0 +
  long 6.5): the week-1 quality template target (6 km) that the time trial replaced is scaled by
  0.5 and re-introduced, so the result is `(6 + 13) × 0.5`, not `week-1 plannedKm × 0.5 = 9.0`.
- Week 17 = 36.3 km (half test 21.097 fixed + long 15.2). Week 18 is recovery at **10.6**
  (quality 3.0 + long 7.6); the same re-introduced quality target gives 10.6 vs the scalable
  15.2 × 0.5 = 7.6 (and vs the literal 36.3 × 0.5 = 18.15).
- The 500-case seeded grid (`mulberry32(0x04f04)`, no test sessions) yields 277 violations, 267 of
  them at a phase boundary: a recovery week rebuilds its **own** phase's template sessions from the
  previous week's *slot targets* (`generate-plan.ts:369-379`, `1186-1238`). `progress-<N>` sessions
  are not linear in the target (e.g. `q-peak` = target + 2 with `2 + progress-2 + 2`), so
  `0.7 × previous plannedKm` differs from the realised session totals by up to ~0.7 km. The
  remaining 10 cases are same-phase rounding drift of 0.11–0.15 km because every segment is rounded
  independently (`scaleTenths` applied per segment, `generate-plan.ts:1181`).
- The owner 30-week plan passes because its recovery weeks (4/8/12/16/20/24) all fall inside
  homogeneous phases and none follows the week-1 TT or the week-17 test — the AC is nevertheless
  stated for every generated plan and every template configuration.

**Root cause (for the developer, not fixed by QA):** a recovery week inherits
`previousNonRecovery.targets`, not the previous week's realised run distances; when the previous
quality session was replaced by a test/TT, the unused quality target is still scaled into the
recovery week. `generate-plan.ts` must derive the recovery week's distances from the previous
non-recovery week's delivered sessions (or scale the delivered distances), and the acceptance test
expects the AC's `plannedKm × factor` relationship within the 0.1 km rounding.

### `D-04-F04-2` — an unshrinkable fixed test distance bypasses the +10 % rule

**Evidence:**

```
f04-volume-rule › a large fixed test distance does not excuse a +10 % jump
  "week 6 rises 23.0 -> 44.0 km (> 10 % allowed 25.41 km)"
```

**Reproduction steps:** QA fixture + measured VDOT, `tests = [{ week: 6, kind: 'race',
distance_m: 26_000, label: '26 km test week 6' }]`.

- Week 5 = 23.0 km (non-recovery), week 6 = 44.0 km (26 km fixed test + 18 km long run) — a +91 %
  rise. The week's long-run share is 26/44 = 0.59, below the template's `allowLongRunShareAbove =
  0.6`, so neither REQ-F04-5 exception applies.
- `shrinkWeekToCap` detects that the floor targets still exceed the cap (`generate-plan.ts:1284-1290`)
  and keeps the template targets instead of failing closed; nothing prevents the rule violation.
- The developer documented this as Known Gaps 2 (a fixed distance cannot be lowered). It is still a
  deviation from AC-F04-3/REQ-F04-5 for a valid `Template`; the PM should rule whether the card
  needs an explicit exception/clarification (e.g. a warning or a named fail-closed error) or the
  generator should handle it. QA did not change the test or tolerance.

## Extra Checks

- **security/XSS:** template `kind`/test `label`/pace labels reach titles and labels as inert data
  (a `<script>` payload stays a plain string, ≤ 200/50 chars); warning messages are fixed English
  with no interpolated user text; no `eval`/`Function`/dynamic `RegExp`/HTML sink in the planner
  modules; hostile casts (`Symbol`, `bigint`, function) fail as `RangeError`, never `TypeError`.
- **offline / 375 px:** not applicable — no UI in F04.
- **privacy invariants:** the generator has no I/O, no network, no `node:` import, no `console.`,
  no clock, no randomness; purity scan over the exact 12-file `src` with bite controls; 8
  `NODE_ENV` × `TZ` child processes produce byte-identical plans; the in-house FNV-1a hash and
  seeded ULIDs are deterministic.
- **property coverage:** 500-case seeded grid (fixed `mulberry32` seed) over
  `maxWeeklyIncreasePct`, `recoveryWeekEvery`, `recoveryWeekFactor`, `stepKm`, the long-run peak and
  profile/goal/VDOT variation, plus 72 acceptance invalid-input cases through the same public API.
  No file/network surface exists to exercise oversized-input handling; the schema bounds are
  covered by the shared-domain suites.
- **regression (measured, current + earlier phases):** root `pnpm test` **61 files / 1834 tests**
  ×4 `NODE_ENV` (unset/development/test/production), all green; `tests/f01` **78/78** (3/3 isolated
  runs), `tests/f04` **121/121**, `tests/f05` **89/89** with zero `not ok`; phase-02 node guards
  **265/265** (69 suites) zero `not ok`; isolated Phase 02 Vitest **47 / 2371**; isolated Phase 03
  Vitest **44 / 742**; planner project **6 files / 349 tests**.
- **measurement note:** one early `tests/f01` invocation that QA ran **concurrently with
  `pnpm install`** in the same working tree reported 3 failures; the following 3 isolated
  sequential runs are 78/78 with zero `not ok`. This was self-induced environment contention, not a
  reproducible suite defect.

## Commands Run (reproduced by QA, numbers as measured)

| Command | Result |
|---|---|
| `pnpm install --frozen-lockfile` | PASS (0) |
| `pnpm lint` | PASS (0) — after the QA test lint cleanup |
| `pnpm typecheck` | PASS (0) — **8** `Done` lines |
| `pnpm test` ×4 (`NODE_ENV` unset/development/test/production) | PASS — **61 files / 1834 tests** each |
| `pnpm format:check` | PASS — `All matched files use Prettier code style!` |
| `pnpm build` | PASS — pinned baseline (`dist/index.html 0.57 kB`, `index-By-q5NCC.css 7.22 kB`, `index-CT6Zp-1k.js 348.14 kB │ gzip 108.18 kB`, `precache 7 entries (347.71 KiB)`, `Done`) |
| `pnpm exec vitest run --config tests/phase-04/vitest.config.ts` ×3 | **34 files / 835 tests — 832 passed / 3 failed**, 3/3 identical; the 3 reds are `D-04-F04-1` (2 tests) and `D-04-F04-2` (1 test) |
| `node --test tests/f01/*.test.mjs` ×3 | **78/78**, `# fail 0`, zero `not ok` |
| `node --test tests/f04/*.test.mjs` | **121/121**, `# fail 0` |
| `node --test tests/f05/*.test.mjs` | **89/89**, `# fail 0` |
| `node --test --test-concurrency=1 $(find tests/phase-02 -name '*.test.mjs')` | **265/265**, 69 suites, zero `not ok` |
| `pnpm exec vitest run --config tests/phase-02/vitest.config.ts` | **47 files / 2371 tests** passed |
| `pnpm exec vitest run --config tests/phase-03/vitest.config.ts` | **44 files / 742 tests** passed |
| `pnpm vitest run --config vitest.config.ts packages/planner` | **6 files / 349 tests** passed (config 15, expression 126, generate-plan 67, index 9, pace-token 73, parse-template 59) |

**F04 suite inventory (11 files):** `f04-weeks` 30, `f04-phase-recovery-taper` 17,
`f04-distances` 14, `f04-paces` 15, `f04-sessions-strength` 17, `f04-warnings` 18,
`f04-input-contract` 72, `f04-determinism-purity` 16, `f04-environment-matrix` 2,
`f04-barrel` 8, `f04-volume-rule` 6 (plus `helpers.ts`). No skipped, focused or expected-fail test.

## Verdict

**FAIL** — **0 blocker / 2 major / 0 minor**.

- `D-04-F04-1` (major): AC-F04-4 recovery-week volume does not track the previous non-recovery week
  × `recoveryWeekFactor` (phase boundaries, after test/TT weeks, and per-segment rounding drift);
  deterministic red in `f04-phase-recovery-taper` and the 500-case grid.
- `D-04-F04-2` (major): AC-F04-3/REQ-F04-5 +10 % rule is bypassed by an unshrinkable fixed test
  distance with no applicable exception (26 km test → +91 %); deterministic red.

All other acceptance criteria pass; every standing root/regression gate is green. The two failing
tests are kept red on purpose (no production code, tolerance or acceptance criterion was changed by
QA). PM should rule: rework the recovery-week derivation and the fixed-test cap behaviour, or amend
the card if the behaviour is intended.

## Rework Round 1

Re-verification of the F04 gate SEND BACK (`F04-generate-plan-gate.md`, DR-58): **R-01**
(`D-04-F04-1`, AC-F04-4 / AC-F04-13) and **R-02** (`D-04-F04-2`, AC-F04-3 / AC-F04-14) against the
amended card. Branch `phase-04-planner`, HEAD `8fdb9b8`; F04 still uncommitted. QA edited **only**
the two files the gate's §4 re-baseline authorizes (`tests/phase-04/f04-generate-plan/helpers.ts`,
`.../f04-volume-rule.test.ts`) plus this report section. No production, config, PM, developer or
other `tests/**` file was touched; no `skip`/`todo`/`only`; no tolerance, threshold or timeout
changed; **no git command** was run beyond read-only `status`/`log`/`diff`.

### 1. Evidence that the previously-red tests flipped unedited

Measured **before** any QA edit, i.e. the delivered rework code against the untouched FAIL-gate test
files:

```
npx vitest run --config tests/phase-04/vitest.config.ts f04-generate-plan   (x3, identical)
  ✓ f04-generate-plan/f04-volume-rule.test.ts (6 tests)
      ✓ AC-F04-3 — 500-case seeded grid … > never violates the rule in 500 deterministic cases
  ✓ f04-generate-plan/f04-phase-recovery-taper.test.ts (17 tests)
  Test Files  11 passed (11)   Tests  215 passed (215)      (was 2 files red / 3 tests red)
```

The three gate reds (`f04-volume-rule › 500 deterministic cases`, and both recovery arms in
`f04-phase-recovery-taper`) are PASS **without a test edit**. mtime proof that the test files predate
the fix: `f04-phase-recovery-taper.test.ts` `2026-12-20 19:46`, every other F04 QA file `2026-12-20`
or earlier, versus `packages/planner/src/generate-plan.ts` `2026-12-21 01:05`.

**Pre-fix values are still red on the unchanged checker** (I cannot restore the pre-fix module — that
would be editing production code — so the pre-fix deliveries were re-created on a plan copy with a
throwaway probe, since deleted; the numbers are the FAIL-gate measurements):

```
pre-fix recovery violations: [
 "week 2 recovery km 9.5 vs 6.50 (13.0 x 0.5)",
 "week 18 recovery km 10.6 vs 7.60 (15.2 x 0.5)"
]
```

### 2. Closure table (gate §5)

| Gate condition | Measured result | Evidence |
|---|---|---|
| **R-01.1** both red tests PASS unedited | **CLOSED** | §1 above: `11 files / 215 tests` green ×3 before any QA edit; mtime proof |
| **R-01.2** `recoveryViolations ≡ []` on the default owner plan, the every=2/factor=0.5 arm, the every=1 arm and the 500-case grid; grid's other arms 0 | **CLOSED** | `[] / [] / []` (probe, deleted) + grid test green (`0` violations, `0` schema reds, `0` throws, 500 cases) |
| **R-01.3** pins unchanged (w1 18.0, w4 14.7, w17 long 15.2, recovery long/quality pins, every other week) | **CLOSED** | measured week table: `18.0, 20.0, 21.0, 14.7, 23.0, 24.0, 25.0, 17.5, 27.0 … 33.0, 23.1, 36.3 (long 15.2) , 36.0 … 38.0, 37.0, 37.0`; recovery longs `10.5/13.3/16.1/18.9/21.0/21.0`, qualities `4.2` — byte-for-byte the FAIL-gate table |
| **R-01.4** `src` 12 files, surface 7 names, `tests/**` untouched by the developer, no `config.ts`/`index.ts` change | **CLOSED** | `ls packages/planner/src` = **12**; `f01/f02/f03/f04` barrel + purity + scope pins green (exact 7 names, exact 12 files); `config.ts` mtime `2026-12-18`, `index.ts`/`index.test.ts` `2026-12-20 00:45-00:48` — both predate the rework |
| **R-02.5** re-baselined 26 km arm PASS: amended checker `[]`, `plannedKm(week 6) ≤ 26.2`, the two bite controls bite, pre-fix delivery red | **CLOSED** | `plannedKm(6) = 26.1`, template-derived session list `['long']` at `[100]` m, `fixedTestKm = 26.0`, checker `[]`, `planSchema` ok; bite control at `56.3` fires `c1 FAIL / c2 FAIL`; the pre-fix `44.0` mutation is red on the shrink assertion |
| **R-02.6** default plan + 500-case grid `0` violations under the **amended** checker; four warning codes/messages unchanged | **CLOSED with a note** | owner arm + grid arm green after the amend; `PlanWarningCode` is still exactly the four codes (`generate-plan.ts:100-101`), `WARNING_MESSAGES` still the four fixed strings (`:270-282`), `f04-warnings` 18/18. **Note:** the amended (c1)/(c2) do not detect the retained class of `D-04-F04-3` (below) — the shrink assertion is what bounds it |
| **R-02.7** whole F04 suite green; phase-04 runner 0 red | **CLOSED** | `11 files / 217 tests` green ×3; phase-04 runner `34 files / 837 tests` green ×3 |

### 3. QA re-baseline diff (gate §4 conditions 1-5)

Condition **(1)** amended form exactly — only (c1) `plannedKm − fixedTestKm ≤ cap × prev + 0.11` and
(c2) `plannedKm ≤ cap × prev + fixedTestKm + 0.11`; `VOLUME_ROUNDING_SLACK` **0.11 unchanged** and
applied once per bound, the cap, the recovery-return exception and the share-flag exception
byte-unchanged, no third bound. **(2)** the 26 km arm asserts the shrink (`26.1 ≤ 26.2`). **(3)** the
existing ×1.8 no-test bite control is kept and still bites; two controls added. **(4)** nothing else
touched: no other QA file has today's mtime (`f04-*.test.ts` all `2026-12-20`, `helpers.ts` and
`f04-volume-rule.test.ts` only); no deletion, skip, early return, tolerance or timeout change.
**(5)** this table.

| File | Assertion | Before → After |
|---|---|---|
| `helpers.ts` | `volumeRuleViolations` exceptions | 2 exceptions (recovery return, share flag) → **3** (`(c)` with the two gate bounds). Non-test weeks keep the **byte-identical** message and cap arithmetic; a week with a fixed test now evaluates (c1)/(c2) and only reports when *planner-chosen* volume exceeds a bound |
| `helpers.ts` | `fixedTestKm(week)` | absent → **new**: the week's run sessions with `templateSessionId === null` (template `tests[].distance_m` + the stale week-1 5K TT), 0.1 km rounding. Measured on the owner week 1 = **5.0** |
| `helpers.ts` | `VolumeRuleOptions.skipTestWeeks` | kept, doc comment re-based on REQ-F04-5(c); no signature change, no arm removed |
| `f04-volume-rule.test.ts` | 26 km arm (1 test → 3) | before: one `expect(violations).toEqual([])` — after the fix that arm passed *through the share flag* (26.0/26.1 = 0.996 > 0.6), i.e. it did not exercise the carve-out → now: `plannedKm(6) ≤ 26.2` **and** `= 26.1`, the floor list `['long'] @ [100] m`, `fixedTestKm = 26.0`, checker `[]`, `planSchema` — plus two bite controls (pre-fix `44.0` red; `56.3` fires c1+c2 with share 26/56.3 = 0.46 < 0.6, so the carve-out path really is reached) |
| `f04-volume-rule.test.ts` | file doc comment | 2 exceptions → 3 (c) + shrink-to-floor (DR-58), no assertion changed by it |
| other 9 F04 files + `helpers.ts`'s other checkers | — | untouched, byte-identical (mtimes unchanged, suite counts confirm: only `f04-volume-rule` moved 6 → 8 tests) |

Net suite movement: **215 → 217** tests, **34 files / 835 → 837** in the phase-04 runner.

### 4. Acceptance re-check after the rework (AC set as amended by DR-58)

| Criterion | Test or command | Result | Evidence |
|---|---|---|---|
| AC-F04-1 / 2 / 5 / 6 / 7 / 8 / 9 / 10 / 11 / 12 | `f04-weeks` 30, `f04-sessions-strength` 17, `f04-phase-recovery-taper` 17, `f04-paces` 15, `f04-warnings` 18, `f04-input-contract` 72, `f04-determinism-purity` 16, `f04-environment-matrix` 2, `f04-barrel` 8 | **PASS (unchanged)** | all green ×3; the measured owner plan is byte-identical to the FAIL-gate table (weeks 1-30, incl. w1 18.0, w4 14.7, w17 36.3/long 15.2) |
| AC-F04-3 (+ exception (c), c1/c2) | `f04-volume-rule` owner arm, 500-case grid, 26 km arm + 3 bite controls | **PASS** | owner `0` violations, grid `0` violations in 500 cases, 26 km week `26.1` with the amended checker `[]`; pre-fix `44.0` and a planner-caused `56.3` both rejected |
| AC-F04-4 (delivered-template-derived base, fixed test excluded, never bigger) | `f04-phase-recovery-taper` 17 + `recoveryViolations` over 4 fixtures + **manual check** | **PASS** | every=2/factor=0.5: w2 = **6.5** (long 6.4 + quality floor 0.1), w18 = **7.6** (long 7.5 + 0.1); every=4: `recoveryViolations ≡ []`; every=1 arm `[]`; **manual check** (probe, deleted): "recovery never exceeds the week it recovers" and "`plannedKm` on the 0.1 km grid" → `[]` for the default, every=2 and every=1 plans; the grid templates carry no `tests`, so with factor ≤ 0.8 the clause follows from the ≈ criterion |
| AC-F04-13 (recovery reconciliation, 0.11) | `f04-phase-recovery-taper` + grid + the pre-fix bite probe | **PASS** | `|scalable(recovery) − base(P) × factor| ≤ 0.11` in every fixture; the pre-fix deliveries (9.5 / 10.6) are reported by the unchanged checker; floors and the 0.1 km grid hold |
| AC-F04-14 (carve-out bound + shrink to floor) | re-baselined 26 km arm + 2 new bite controls | **PASS WITH NOTE** | the gate fixture: `26.0 + 0.1 = 26.1`, other run session on the floor, c1/c2 satisfied; **note** `D-04-F04-3` (retained class) |

### 5. Defect

| Id | Severity | Spec ref | Repro | Expected vs actual |
|---|---|---|---|---|
| `D-04-F04-3` | **minor** (PM decision required) | AC-F04-14 floor clause / gate §3.3; card "Stop-and-report" | generate the QA template with `progression.long.stepKm = 0` + `vdotInfo = OWNER_MEASURED` (the `f04-warnings:88-102` fixture), or with `tests = [{ week: 17, distance_m: 40_000 }]` | Expected (gate §3.3, AC-F04-14): once the shrinkable sessions are on the reachable minimum, the week delivers that minimum. Actual: the retained class keeps the **template targets** when a template session's own fixed segments hold it above 0.1 km — `stepKm = 0` fixture **week 17 = 34.1 km, long run 13.0** (cap value 20.9; reachable minimum 4.1 km ⇒ 25.2); `40 km test in week 17` fixture **week 17 = 69.0 km, long 29.0** (cap value 36.3; reachable 44.1) |

**Why minor, and what PM must decide.** The developer reported this class (Assumption R2-3, Known
Gaps 2) and the delivered rule satisfies both amended bounds wherever it applies (measured:
`13.0 ≤ 20.9` and `34.1 ≤ 42.1`; `29.0 ≤ 36.3` and `69.0 ≤ 76.4`), keeps the four warning codes,
and leaves the factor, the tolerance, the floors and the shrink order untouched. It is a genuine
deviation from AC-F04-14's letter, not a hidden one: an unconditional floor build is feasible and
would give `25.2` / `44.1` km, but it reds `f04-warnings:101` (`Set([13_000])` → `Set([13_000,
4_100])`), which gate §2.8 ("every other week of … the QA fixtures unchanged") forbids and which
**no QA re-baseline is authorized for** (gate §4 covers `f04-volume-rule.test.ts` + `helpers.ts`
only). QA therefore did not touch that pin and did not weaken it. If PM reads AC-F04-14's floor
clause as unconditional, this becomes **major** and a rework-loop-2 item: a one-condition change in
`shrinkWeekToCap` plus a PM-authorized re-baseline of `f04-warnings:101`. If PM reads the clause as
"the reachable minimum", the note closes as accepted-stricter-partial and goes to the backlog with
`B-04-09`.

### 6. Commands run (reproduced by QA, numbers as measured)

| Command | Result |
|---|---|
| `npx vitest run --config tests/phase-04/vitest.config.ts f04-generate-plan` (unedited tests, ×3) | **215/215**, 11 files, 3/3 identical (was 3 red) |
| `npx vitest run --config tests/phase-04/vitest.config.ts f04-generate-plan` (after the authorized re-baseline, ×3) | **217/217**, 11 files, 3/3 identical |
| `npx vitest run --config tests/phase-04/vitest.config.ts` (×3) | **34 files / 837 tests** passed, 3/3 identical, `0` red |
| `node --test tests/f01/*.test.mjs` | **78/78**, `# fail 0` |
| `node --test tests/f04/*.test.mjs` | **121/121**, `# fail 0` |
| `node --test tests/f05/*.test.mjs` | **89/89**, `# fail 0` |
| `node --test tests/f02/*.test.mjs` | **38/38**, `# fail 0` |
| `node --test --test-concurrency=1 tests/f0{3,4,5,6,7}/*.test.mjs` | **398/398**, `# fail 0` |
| `node --test --test-concurrency=1 tests/phase-02/**/*.test.mjs` | **265/265**, 69 suites, `# fail 0` |
| `npx vitest run --config tests/phase-02/vitest.config.ts` | **47 files / 2371 tests** passed |
| `npx vitest run --config tests/phase-03/vitest.config.ts` | **44 files / 742 tests** passed |
| `pnpm install --frozen-lockfile` | PASS (0) — `Lockfile is up to date, resolution step is skipped` / `Already up to date` / `Done in 479ms using pnpm v10.18.0` |
| `pnpm lint` | PASS (0) — `eslint .` no findings (run after the QA edits) |
| `pnpm typecheck` | PASS (0) — **8** `Done` (`apps/api`, `apps/web`, `packages/{shared,fitness,storage,planner,agent,coach-engine}`) |
| `pnpm test` (`NODE_ENV` unset / `development` / `test` / `production`) | PASS ×4 — **61 files / 1844 tests** each |
| `pnpm format:check` | PASS — `All matched files use Prettier code style!` (run after the QA edits) |
| `pnpm build` | PASS — pinned baseline: `dist/index.html 0.57 kB`, `index-By-q5NCC.css 7.22 kB`, `index-CT6Zp-1k.js 348.14 kB │ gzip 108.18 kB`, `precache 7 entries (347.71 KiB)`, `Done` |
| `npx vitest run --config vitest.config.ts packages/planner` | PASS — **6 files / 359 tests** (config 15, expression 126, generate-plan **77**, index 9, pace-token 73, parse-template 59) |

**Flakiness:** every suite above was run at least twice (the three that the gate requires ×3) with
identical counts; no test was retried until green, no `not ok` line, no skip/todo/only in the QA
suites (`grep`; the one hit is the literal string `'process.exit(1);'` in a purity bite control).

### 7. Scope verification of the delivered rework (gate §2.9 / §3.4)

- `packages/planner/src` is still exactly **12** files; `generatePlan` is still the only new runtime
  export with the six contracted types (`generate-plan.ts:65-114, 308`); imports unchanged
  (`@coach/fitness`, `@coach/shared`, `./config`, `./expression`, `./pace-token`) — no new import.
- `PlanWarningCode` is exactly the four codes; no fifth code, and `config.ts` (untouched since
  `2026-12-18`) carries no new `PLANNER_LIMITS` key.
- Factor and tolerance intact: `recoveryWeekFactor` is read from the template (`:376`), the recovery
  target is `max(0.1, roundHalfUp(base × factor))` (`:1236`), the 0.1 km floor is `MIN_TENTHS`,
  QA's `RECOVERY_ROUNDING_SLACK` / `VOLUME_ROUNDING_SLACK` stay `0.11`.
- The rework is confined to `generate-plan.ts` + `generate-plan.test.ts` (mtimes `2026-12-21
  01:05/01:06`); `index.ts`, `index.test.ts`, `config.ts`, `parse-template.ts`, `packages/shared`,
  `packages/fitness`, `templates/**`, root configs and `pnpm-lock.yaml` unchanged.

### Verdict (Rework Round 1)

**PASS WITH NOTES** — **0 blocker / 0 major / 1 minor**.

- `D-04-F04-1` / R-01: **CLOSED** (both red tests flip unedited, 3/3; `recoveryViolations ≡ []` on
  every arm; all pins unchanged; surface/file counts unchanged).
- `D-04-F04-2` / R-02: **CLOSED** (26 km week = 26.1 km at the floor, amended checker `[]`, c1/c2
  asserted, two bite controls bite, pre-fix 44.0 red).
- `D-04-F04-3` (minor, new): the retained class of `shrinkWeekToCap` keeps the template targets for a
  session whose own fixed segments sit above the 0.1 km floor, so AC-F04-14's floor clause is unmet
  for that class (`13.0` instead of `4.1` km; `29.0` instead of `4.1` km beside a 40 km test). Every
  amended bound holds, the developer reported it, and closing it needs a PM-authorized re-baseline of
  `f04-warnings:101` — PM decision required (see §5).

Every standing root and regression gate is green as measured above.
