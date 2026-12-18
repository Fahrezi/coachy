# F05 Gate

- Result: **ACCEPT**
- Rework loop: **0**
- Feature: F05 — `feasibility(currentVdot, goalDistance, goalTime, weeksAvailable, config?)` (goal
  VDOT, needed gain/rate, `realistic|ambitious|unlikely` label, B-goal table at 0.10…0.30)
  (`docs/reports/phase-03/features/F05-feasibility.md`, REQ-F05-1 … REQ-F05-8, AC-F05-1 … AC-F05-8)
- Evidence checked: developer report (`…-dev-report.md`: files changed, per-requirement notes,
  measured command table, assumptions 1-7, known gaps 1-5, safety-critical flags), QA test report
  (`…-test-report.md`: AC table, required-coverage list, 9-row adaptation table, 20-row mutation
  table, root-gate table, extra checks, notes N1-N3), PM file review of the delivered barrel, the
  developer-owned barrel pin and the nine adapted QA-owned pin files
- Open defects: **none** — 0 blocker / 0 major / 0 minor; three non-blocking notes (§4). QA-test
  defects: none reported (one QA-side over-strict assertion self-corrected, §3).
- Next: **F06** — `volumeReadiness` +10 % rule, long-run ramp, long-run share flag
  (`features/F06-volume-readiness.md`), rework loop 0 (last feature of Phase 03)

## 1. Decision

ACCEPT at rework loop 0. QA verdict **PASS WITH NOTES** with **0 blocker / 0 major / 0 minor**, all
eight acceptance criteria PASS on QA-produced evidence, **20/20 mutation controls killed** (scratch
mirror only, repo never mutated), and no criterion reinterpreted, no tolerance widened, no assertion
lowered by anyone. The Phase 3 headline acceptance landed: the owner scenario comes back
`ambitious`. The developer stayed inside the card's Allowed Files: `packages/fitness/src/feasibility.ts`
(new, 201 lines), `src/feasibility.test.ts` (new, 54 colocated tests), `src/index.ts` (+2 lines —
PM read the landed file: exactly `export { feasibility } from './feasibility';` and
`export type { BGoalRow, Feasibility, FeasibilityLabel } from './feasibility';`, the card's Interface
Contract form) and `src/index.test.ts` (`+1` line — the single additive runtime name `'feasibility'`
in the exact `toEqual` array, now seven names; PM read it, still exact and sorted). `tests/**`
outside the nine authorized pin files, `config.ts`, `vdot.ts`, `equivalent-time.ts`, `paces.ts`,
`baseline.ts`, `package.json`, `tsconfig.json`, `pnpm-lock.yaml` and every root config are untouched
(QA-confirmed: `git diff --stat -- tests/` = the nine files, `+43 / −24`, plus the new F05 suite).
The developer again **stopped and reported** the red QA-owned point-in-time pins instead of editing
`tests/**` (Known Gaps 1-2) — the `D-01-F06-1` class did not recur.

| AC | Verdict | Evidence excerpt (QA-run) |
|---|---|---|
| AC-F05-1 | PASS | `feasibility(vdotFromResult(21097.5, 8542), 42195, 14400, 30)` → `label === 'ambitious'`, `goalVdot = 37.904316…` (Δ 0.004 from 37.90, ≤ **0.05**), `neededGain = 8.179544…` (Δ 0.00046 from 8.18, ≤ **0.1**), `neededRate = 0.272651…` (Δ 0.00005 from 0.2727, ≤ **0.002**), 5 rows with `ratePerWeek` exactly `[0.1, 0.15, 0.2, 0.25, 0.3]`, exact key orders; second easy goal `feasibility(v0, 10 000, 3780, 12)` → `'realistic'` (rate 0.0615) |
| AC-F05-2 | PASS | Composed from the measured `v0 = 29.72477198378049` (DR-38 item 1): marathon column **16 223 / 15 647 / 15 113 / 14 615 / 14 149** (Δ 0 s, ±1 s); `vdotAfterWeeks` **32.7248 / 34.2248 / 35.7248 / 37.2248 / 38.7248** (Δ ≤ 0.025 from 32.7/34.2/35.7/37.2/38.7, ±0.05); §3.3b half 7886/7595/7325/7074/6840, 10K 3559/3426/3304/3190/3085, 5K 1712/1649/1591/1537/1486 (Δ 0 s); all positive whole integers, `marathon > half > tenK > fiveK`; times `=== equivalentTime(vdotAfterWeeks, d)`; table independent of the goal (3 goals share it); 12-week table lower VDOT / slower marathon |
| AC-F05-3 | PASS | Engineered fixture (`goalVdot = vdotFromResult(42195, 14400)`, 10 weeks), fixture arithmetic asserted first: rate **exactly 0.15** → `'realistic'`; `0.1500000012` (rounds to 0.15 at 2 dp) → `'ambitious'` — proves the **unrounded** comparison; exactly **0.30** → `'ambitious'`; `0.30001` → `'unlikely'`; `neededGain === 0` → `neededRate === 0` + `'realistic'`; `weeksAvailable === 1` → rate 8.18 `'unlikely'`; 12 vs 30 weeks keeps the gain (rate 0.6816 vs 0.2727, `'unlikely'` vs `'ambitious'`) |
| AC-F05-4 | PASS | `feasibility(v0, 5000, 2400, 30)` → `neededGain = −8.048`, `neededRate < 0`, `label === 'realistic'`, no throw, 5 finite rows with positive ordered times; `feasibility(70, 42195, 36000, 1)` → gain `< −10`, still `'realistic'`; `goalVdot === vdotFromResult(5000, 2400)` |
| AC-F05-5 | PASS | `{…FITNESS_CONFIG, realisticMaxRate: 0.3, ambitiousMaxRate: 0.3}` → `'realistic'`; `{…, ambitiousMaxRate: 0.2}` → `'unlikely'`; `{…, bGoalRates: [0.1, 0.2]}` → exactly 2 rows `[0.1, 0.2]`; `goalVdot`/`neededGain`/`neededRate` **identical** (`toBe`) in all three and equal to the default; custom `[0.05, 0.35]` maps all four distances; `null` cast and explicit `undefined` fall back to `FITNESS_CONFIG`; deep-frozen config unchanged; no leak to the next call |
| AC-F05-6 | PASS | `weeksAvailable` `0 / -1 / 1.5 / 2.5 / -0.5 / -0 / NaN / ±Infinity`; `currentVdot` `0 / -1 / NaN / ±Infinity`; `goalDistance` `0 / -1 / 200 001 / 1e9 / NaN / +Infinity`; `goalTime` `0 / -1 / 604 801 / NaN / +Infinity` → all `RangeError` whose message names the argument **and** `String(value)`; accepted endpoints **1 m**, **200 000 m**, **604 800 s**, `weeksAvailable 1` do not throw; valid grid (incl. 1 m/1 s, 200 km/48 h) yields only finite numbers and positive integer times; script payload / `null` / `undefined` / boolean casts in all four numeric positions throw `RangeError` with no execution and no return |
| AC-F05-7 | PASS | Two calls deep-equal + JSON byte-identical, fresh objects/rows, mutating a returned result does not affect later calls, frozen inputs unchanged; **source scan** of `feasibility.ts` (imports only `./config`, `./vdot`, `./equivalent-time`, no dynamic import; reads every config key; no threshold literal with positive + negative controls; no rate-list array literal; **only the three label ids as quoted literals**; templates only inside `throw new RangeError`; no formatting stringifiers) and purity scan over all **14** `src` files (24 patterns each with a bite sample: no clock/randomness/I/O/storage/`console`/`process`/`node:`/`zod`/`@coach`/`eval`/`Function`/`any`/`while`); **8/8** `NODE_ENV` × `TZ` (`UTC` / `Europe/Berlin`) child processes byte-identical with env-echo anti-vacuity |
| AC-F05-8 | PASS | Barrel runtime surface exactly `['FITNESS_CONFIG','equivalentTime','feasibility','selectBaselineVdot','smoothVdot','trainingPaces','vdotFromResult']` (seven, by identity, `feasibility` arity 4), three F05 types erased, `PACKAGE_NAME` retired; `packages/fitness/src` = exactly **14** flat files (PM-confirmed by listing); barrel carries one value + one typed line for `./feasibility`; `index.test.ts` exact seven-name `toEqual` set; `tsc --strict` positive probe exit 0, negative probe fails with `error TS`; dependency-free manifest/tsconfig, lockfile importer `{}`; root gates below |

Root `pnpm` test arithmetic (measured): F04 **54 files / 1344 tests** → **55 files / 1398 tests**
(+1 file / +54 tests = the new `feasibility.test.ts`; no earlier test removed); `packages/fitness`
**6 files / 205 tests** → **7 files / 259 tests**. Phase 3 QA Vitest **36 files / 594 tests** ×3
isolated (was 28 / 494; F05 alone 8 files / **100** tests) with Phase 3 `node --test`
**169/169** (was 131; F05 **38/38**) and **zero `not ok`** lines in every run. Seeded property suite
**10 000** deterministic mulberry32 cases against an independent oracle, 0 failures, every branch
reached.

## 2. QA-owned pin adaptations — CONFIRMED in writing (DR-10 / DR-42 D / DR-43 C / DR-44 B)

Nine files, every one named in the card's QA-owned line and its §"Test-Only Requirements" (the
standing form DR-42 D, with the "seven names at F05" arithmetic corrected at the F04 gate, DR-44 B).
All additive, all still exact `deepStrictEqual`/`toEqual` sets; nothing deleted, skipped, focused,
turned into a `>=` check or loosened. QA measured **red-before** before editing (pre-adaptation runs
recorded), so the flips are two-sided. PM confirms the arithmetic in writing:

| File | Change (verified) | Authorization | Measured |
|---|---|---|---|
| `tests/f01/workspace-contract.test.mjs` | exact `packages/fitness/src` set **12 → 14** (`feasibility.ts`, `feasibility.test.ts`), flat layout/title updated, scan guard kept | F05 card §Test-Only Requirements; DR-39 | file **56/57 → 57/57** (1 red: "src contains exactly the twelve F04 files"); full `tests/f01` **77/77**, 0 `not ok` |
| `tests/phase-03/f01-…/f01-package-contract.test.mjs` | `F01_SRC_FILES` **12 → 14** | card QA-owned line + DR-42 D | 4 package-contract suites **68/73 → 73/73** |
| `tests/phase-03/f02-…/f02-package-contract.test.mjs` | `F02_SRC_FILES` **12 → 14** + `length === 12 → 14` | as above | (same run) |
| `tests/phase-03/f03-…/f03-package-contract.test.mjs` | `F03_SRC_FILES` **12 → 14** + `length === 12 → 14` | as above | (same run) |
| `tests/phase-03/f04-…/f04-package-contract.test.mjs` | `F04_SRC_FILES` **12 → 14** + `length === 12 → 14`; `RUNTIME_SURFACE` **6 → 7** (`feasibility`) | card QA-owned line (`f04` joins the set at F05, DR-44 B) + DR-42 D | 5 reds = 4 exact-src `it`s + the f04 runtime-surface pin |
| `tests/phase-03/f01-…/f01-barrel.acceptance.test.ts` | exact runtime-surface `toEqual` **6 → 7** names | card QA-owned line + DR-42 D | 4 barrel suites **22/26 → 26/26** |
| `tests/phase-03/f02-…/f02-barrel.acceptance.test.ts` | exact runtime-surface **6 → 7** names | as above | (same run) |
| `tests/phase-03/f03-…/f03-barrel.acceptance.test.ts` | exact runtime-surface **6 → 7** names | as above | (same run) |
| `tests/phase-03/f04-…/f04-barrel.acceptance.test.ts` | exact runtime-surface **6 → 7** names | as above | (same run) |

**No barrel-line regex edit was needed** — DR-43 C's forward note held a second time: F05's typed
`export type { BGoalRow, Feasibility, FeasibilityLabel } from './feasibility';` line passes the four
existing type-aware barrel-line regexes unchanged (only the exact arrays were red). The F04 suite's
two predicted pins (`F04_SRC_FILES` incl. `length === 12` and `f04-barrel.acceptance.test.ts`) were
exactly the pins that went red and were extended — DR-44 B's prediction confirmed. No unauthorized
pin was red or edited; `git diff --stat -- tests/` = the nine files (`+43 / −24`). The
developer-owned `packages/fitness/src/index.test.ts` already carried the seven-name exact array
(DR-41 A forward rule honoured, `+1` line, certified by `f05-package-contract.test.mjs`). No card
arithmetic correction was needed at this gate (src 14 ✓, seven names ✓).

## 3. Dev-report assumptions and known gaps ruled

- **Assumption 1 — `null` config handled by a module-private `resolveConfig` (`config ?? FITNESS_CONFIG`).**
  Confirmed: the public signature keeps `config: FitnessConfig = FITNESS_CONFIG` (REQ-F05-1) and is
  **not** widened to nullable; the `??` only makes the card's Required Test Coverage sentence ("a
  `null`/`undefined` config argument falls back to `FITNESS_CONFIG`") true for a caller-side cast.
  No `any`, no behaviour change for typed callers. Pinned by QA (null cast + explicit `undefined`).
- **Assumption 2 — zero/negative `neededRate` classified `'realistic'` before the threshold
  comparison.** Confirmed as the contract: REQ-F05-3 carries both sentences ("the label comes only
  from the config thresholds" **and** "a negative or zero rate is `'realistic'`"), and the explicit
  first branch is the literal reading — it keeps a sign error from ever producing `'unlikely'` and
  agrees with the thresholds for every normal config (all AC-F05-5 overrides unaffected). A custom
  config with a negative `realisticMaxRate` would still yield `'realistic'` for a zero gain, which is
  the stated requirement; no card change.
- **Assumption 3 — thresholds/rates/distances read only from the config; `MAX_DISTANCE_M = 200_000`
  and `MAX_TIME_S = 604_800` are named module-private DR-18 bounds mirroring `vdot.ts`.** Confirmed:
  both numbers are literal REQ-F05-5 bounds and identical to `vdot.ts`'s existing sanity constants, so
  they are bounds, not thresholds; the docstring quoting §3.3 is stripped by the standing scan rule
  (DR-40 (b)). QA's threshold-literal scan with positive + negative controls backs it.
- **Assumption 4 — `bGoalTable` reads `config.predictionDistancesM` by position** (5000, 10 000,
  21 097.5, 42 195 → `fiveKTime_s`, `tenKTime_s`, `halfTime_s`, `marathonTime_s`), a malformed short
  config failing closed through `vdotFromResult`/`equivalentTime`. Confirmed: the config is fixed as
  the four ascending distances (F01 `config.ts`), QA verified a custom `bGoalRates` keeps the four
  columns. **Forward note:** the Phase 4 card must keep the four-distance ascending order (or give
  `feasibility` its own record before changing it).
- **Assumption 5 — `equivalentTime` is called without a config argument**, so the bisection always
  uses `FITNESS_CONFIG`'s iteration count and `[1, 172 800]` bracket. Confirmed: F02's contracted
  signature is `(vdot, distance_m)` — passing a config would change F02's contract, which no card may
  do implicitly. QA's config-override tests confirm the passed config moves thresholds, rates and
  distances only. **Forward note:** a later card wanting config-driven bisection needs its own F02
  amendment.
- **Assumption 6 — `RangeError` messages name the argument and the value** in the `vdot.ts` /
  `baseline.ts` style. Confirmed (QA asserted the naming requirement, not a fixed wording, §4 N1).
- **Assumption 7 — no extra export invented** (exactly the four contracted names, helpers private).
  Confirmed by the exact seven-name barrel pin.
- **Known Gaps 1-2 — the nine red QA-owned pins were reported, not patched.** Correct behaviour
  (DR-10 rule 1 / DR-14 item 5); §2.
- **Known Gap 3 — F05 uncommitted** → §7 (`B-03-09`). **Known Gap 4** (three types erased; QA owns
  the type probes) — covered by the `tsc --strict` positive probe plus a negative control. **Known
  Gap 5** (out of scope: "model estimates" copy / B-goal advice / 5K time trial → Phase 9,
  `bGoalTimeS` comparison and goal-pace blend → Phase 4, Riegel/VO2max/weight models, F06 volume,
  README) — confirmed out of scope.
- **QA's own test correction accepted as informational:** QA's initial assertion that a `RangeError`
  message must not contain `<script>` was over-strict (AC-F05-6 requires the offending value to be
  named) and was corrected **on QA's side**, no production change, nothing lowered. **Mutation M13**
  (B-goal table fixed to 30 weeks) first hit a doc-comment occurrence and was re-applied to code —
  evidence the comment-stripping scan rule works; 20/20 killed in a scratch mirror, repo untouched.

## 4. Notes ruled

- **N1 — `RangeError` messages echo the received value verbatim.** A string payload cast into a
  numeric position throws `RangeError` whose message contains the offending text as data. **Confirmed
  as the contract:** AC-F05-6 / REQ-F05-5 require the value to be named; the text is never parsed,
  executed, returned, logged or rendered (QA's recursive leaf check: the only string in a successful
  result is the label id). Same class as the `B-03-06` message-interpolation hazard, so **`B-03-06`
  is EXTENDED** to the four `feasibility.ts` guard sites (`assertCurrentVdot`, `assertGoalDistance`,
  `assertGoalTime`, `assertWeeksAvailable`) — the class now spans `paces.ts`, `vdot.ts`,
  `equivalent-time.ts`, `baseline.ts` and `feasibility.ts`, one class-wide decision, still
  non-blocking, **not a rework** (typed signatures, no untyped entry point per DR-37, fail-closed,
  outside AC-F05-6 as written). No risk to Phase 9: nothing from a message is ever displayed or parsed.
- **N2 — unphysical yet guard-valid inputs fail closed through `equivalentTime`.** `currentVdot =
  Number.MAX_VALUE` or `weeksAvailable = Number.MAX_SAFE_INTEGER` pass REQ-F05-5's guards but the
  B-goal table's `equivalentTime(vdotAfterWeeks, d)` throws `RangeError` naming `vdot` /
  `distance_m`; no `NaN`/`Infinity` escapes. **Confirmed correct — no clamp, no second bisection, no
  new guard:** this is the `B-03-03` class and the card's "no clamp" line. **`B-03-03` updated:**
  F05 discharged its expectation for the B-goal table (propagation confirmed, nothing clamped);
  practical Phase 4 horizons (≤ ~52 weeks) return finite results. The Phase 9 predicted-times screen
  still owns the display handling.
- **N3 — `tests/f01` full-suite timing.** The full `tests/f01` run takes ~59 s (clean-copy
  install/test/build); one run launched concurrently with `pnpm build` timed out on the wall clock,
  not a test failure; sequential run **77/77** with zero `not ok`. **Accepted, no test/edit action:**
  covered by the existing standing rule that build-bearing suites run sequentially
  (`--test-concurrency=1`, DR-42 C note N4 → `B-03-05`); no new backlog item, nothing weakened.
- **Red-first note (QA).** The implementation pre-existed QA, so the eight new F05 acceptance files
  could not be observed failing against missing behaviour; bite is proven by **20/20 mutants killed**
  (both label boundaries, the negative/zero branch, hard-coded thresholds and rate list, the
  `Number.isInteger` and `weeksAvailable <= 0` guards, both off-by-one bounds, rounded gain and rate,
  table fixed to 30 weeks, distance swap, `goalVdot = currentVdot`, the null fallback, the dropped
  re-export, `currentVdot <= 0`, `fiveKTime_s` at the 10K distance, the removed `goalDistance` guard)
  **plus** the red-before measurement of the nine adapted pins. Accepted as sufficient bite evidence.

## 5. Standing gate checks re-confirmed

- `pnpm install --frozen-lockfile` 0, lockfile untouched (no dependency — DR-37). ✔
- `pnpm lint` 0; `pnpm format:check` 0 (after Prettier-formatting the six new QA files). ✔
- `pnpm typecheck` → **8** `Done` (B-01-01). ✔
- `pnpm test` from the repo root with `NODE_ENV` unset / `development` / `test` / `production` →
  **55 files / 1398 tests** in all four (B-01-15, DR-12 B rule 5); `packages/fitness` **7 files /
  259 tests**. ✔
- Every `node --test` claim reports **zero `not ok`** lines (DR-33 C): F05 **38/38** ×3, Phase 3
  guards **169/169**, `tests/f01` **77/77**. ✔
- The Phase 3 Vitest runner runs **isolated** (DR-35 C): **36 files / 594 tests** ×3 identical, F05
  alone **8 files / 100 tests** ×3; no retry used to obtain green. ✔
- `pnpm build` = pinned baseline (`dist/index.html` 0.57 kB, CSS 7.22 kB, JS 348.14 kB │ gzip
  108.18 kB, precache 7 entries / 347.71 KiB). ✔
- No UI / network / storage / secret surface: 375 px, offline and privacy manual checks remain not
  applicable (DR-39); privacy invariants proven by the purity scan over all 14
  `packages/fitness/src` files with synthetic Appendix A/C values only. ✔
- `tests/phase-02` guards and `tests/f02…f07`: **not re-measured in the F05 QA round** and **not
  invalidated** — F05 touches only `packages/fitness/src` plus `tests/f01/workspace-contract.test.mjs`
  and `tests/phase-03/**` (no `packages/shared`, `packages/storage`, `README.md`, manifest or
  lockfile change), so the two `packages/shared/src`-wide scans, the `tests/f04` lockfile-importer
  guard and the README/root-script guards are unaffected (PM re-check, DR-39). Re-measured at the
  Phase 03 regression. Recorded as a scope statement, not a claim. ✔
- Mutation controls **20/20 killed**, scratch mirror only — repository never mutated. ✔

## 6. Guard watch — next extension (F06, last feature)

F06 adds `volume.ts` + `volume.test.ts` and **one** runtime barrel name (`volumeReadiness`) plus the
three erased types (`VolumeReadinessProfile`, `VolumeReadinessConstraints`, `VolumeReadiness`), so
the pins move additively (QA-owned except one):

- `tests/f01/workspace-contract.test.mjs`: exact `packages/fitness/src` set **14 → 16**;
- `tests/phase-03/f0{1,2,3,4,5}-*/f0N-package-contract.test.mjs`: each `F0N_SRC_FILES` exact set
  **14 → 16** (incl. its `length` assertion) — **now five suites**, the F05 suite's own
  `f05-package-contract.test.mjs` joins the set it must extend;
- `tests/phase-03/f0{1,2,3,4,5}-*/f0N-barrel.acceptance.test.ts`: each exact runtime-surface array
  gains `volumeReadiness` (**eight** names) — the F05 suite's `f05-barrel.acceptance.test.ts` joins;
- **developer-owned** (already in F06's Allowed Files, DR-41 A forward rule):
  `packages/fitness/src/index.test.ts` — the exact array gains exactly `'volumeReadiness'` (eight
  names).

**F06 card amended at this gate:** its QA-owned line said "seven names at F06" (7 + 1 = **eight**)
and named the earlier suites generically — it now says **eight** names and names **five** earlier
suites explicitly (the F05 suite's two pins included). No scope or criterion change. The barrel-line
regex needs **no** further edit. **End of the guard watch:** after F06 the `src` set is **16** files
and the runtime surface **8** names, and the Phase 03 QA suites (`tests/phase-03/f01…f06/**`) become
the **six** point-in-time suites the Phase 4 cards must name. Not invalidated: the two Phase 02
package-wide scans (`packages/shared/src` only), `tests/f04/dependency-contract.test.mjs`
(`packages/fitness` importer stays `{}`), `tests/f01/clean-clone.test.mjs`,
`tests/f01/scope-boundary.test.mjs` (no `negative|scratch|tmp|probe` file names), `tests/f07/**`,
`tests/phase-02/f11-readme-phase2-refresh/**` (README untouched — `B-03-01`).

## 7. Fresh-clone status — NOT clean (`B-03-09`)

- QA Environment: **clean clone: no** — branch `phase-03-fitness-model`, working tree at HEAD
  `7683733 phase-03: baseline VDOT selection and smoothing [F04]`; F05 source and tests uncommitted.
  Every F05 number above is working-tree evidence; same class as `B-03-04` / `B-03-07` / `B-03-08`.
  **The F03 commit landed at `ee437ba` and the F04 commit landed at `7683733`** — only the
  fresh-clone re-checks remain for both.
- **`B-03-09` (opened, must close before the Phase 03 gate — commit AUTHORIZED)** — orchestrator
  commit `phase-03: feasibility label and B-goal table [F05]`, **explicit paths only**, never
  `git add -A` (`apps/web/.vite/`, `.openidea/` and the pre-existing
  `.commandcode/taste/taste.md` modification stay out): `packages/fitness/src/feasibility.ts`,
  `packages/fitness/src/feasibility.test.ts`, `packages/fitness/src/index.ts`,
  `packages/fitness/src/index.test.ts`, `tests/f01/workspace-contract.test.mjs`,
  `tests/phase-03/f01-package-skeleton-and-vdot/{f01-package-contract.test.mjs,f01-barrel.acceptance.test.ts}`,
  `tests/phase-03/f02-equivalent-time/{f02-package-contract.test.mjs,f02-barrel.acceptance.test.ts}`,
  `tests/phase-03/f03-training-paces/**`, `tests/phase-03/f04-baseline-vdot/**`,
  `tests/phase-03/f05-feasibility/**`, the F05 reports (card, dev report, test report, gate) and the
  PM doc updates. `packages/fitness/package.json`, `packages/fitness/tsconfig.json` and
  `pnpm-lock.yaml` are **unchanged and must stay out**.
- **Recommended: ONE clone after the F05 commit (or after F06) closes every outstanding item** —
  `B-03-02` (F01, `59dbb3a`), `B-03-04` (F02), `B-03-07` (F03, `ee437ba`), `B-03-08` (F04,
  `7683733`) and `B-03-09` (F05). Expected from a fresh `git clone` at that HEAD: clone
  `git status --porcelain` empty before and after; `pnpm install --frozen-lockfile` 0; `pnpm lint` 0;
  `pnpm format:check` 0; `pnpm typecheck` **8** `Done`; `pnpm test` **55 files / 1398 tests** with
  `NODE_ENV` unset / `development` / `test` / `production` (`packages/fitness` **7 files / 259
  tests**); `pnpm build` = pinned baseline (`dist/index.html` 0.57 kB, CSS 7.22 kB, JS 348.14 kB │
  gzip 108.18 kB, precache 7 entries / 347.71 KiB); `pnpm test:e2e` 0 with the Phase 9 notice;
  `tests/f01` **77/77** (exact flat **14**-file `src` set, type-aware barrel regex), `tests/f02`
  38/38, `tests/f03…f07` **436/436** with `--test-concurrency=1` (total **513/513**);
  `tests/phase-02` **264/264 with zero `not ok`**; Phase 3 QA Vitest **36 files / 594 tests**
  (isolated, ×3); Phase 3 QA `node --test` **169/169** (F05 **38/38**) with **zero `not ok`**.

## 8. Backlog / records

- **`B-03-09`** — NEW (F05 uncommitted; commit AUTHORIZED + fresh-clone re-check; one clone
  recommended to close `B-03-02`, `B-03-04`, `B-03-07`, `B-03-08`, `B-03-09`) — §7. Must close
  before the Phase 03 gate.
- **`B-03-06`** — EXTENDED (F05 gate): the `Symbol`/`TypeError` class now also covers the four
  `feasibility.ts` guard sites; owner and recommended form unchanged (§4 N1). Non-blocking, no
  Phase 3 code action required.
- **`B-03-03`** — updated: F05 discharged its expectation for the B-goal table — the
  `equivalentTime` `RangeError` propagates for unphysical VDOTs, **no clamp added** (QA note N2);
  the Phase 9 predicted-times screen still owns the display handling. Non-blocking.
- **`B-03-05`** — unchanged, and N3 confirmed the sequential rule covers `tests/f01`'s clean-copy
  build suite (77/77 sequential, zero `not ok`). Non-blocking.
- **CLOSED / not reopened:** `B-03-08`'s commit **landed at `7683733`** (F04) and `B-03-07`'s at
  `ee437ba` (F03); both keep only their fresh-clone re-checks, discharged by the clone above.
- Unchanged: **`B-03-01`** (README drift → Phase 4 card), **`B-03-02`** (F01 commit `59dbb3a`,
  re-check outstanding), **`B-03-04`** (F02 commit + re-check, AUTHORIZED), **`B-02-22`**
  (phase-02 runner isolated). Non-blocking observations carried: `B-02-05`, `B-02-08`, `B-02-10`,
  `B-02-12`, `B-02-18`, `B-01-03`, `B-01-05`, `B-01-09`, `B-01-10`, `B-01-13`, `B-01-15`.
- Records: **DR-45** (this gate — ACCEPT at rework loop 0, the nine confirmed QA-owned pin
  adaptations, the assumptions/gaps rulings, notes N1-N3 ruled, `B-03-06` extended, `B-03-03`
  updated, `B-03-09` authorized, F06 card arithmetic and suite-count amendment).
- Repo hygiene: `apps/web/.vite/` (DR-22) and `.openidea/` are not Phase 3 work and appear in no
  card, commit or evidence. No git, code, test or config change by PM.

## 9. Next feature — F06 (`volumeReadiness`, last feature)

Card `docs/reports/phase-03/features/F06-volume-readiness.md` (§6 amendments: **eight** names at
F06, **five** earlier suites named; no scope change): `packages/fitness/src/volume.ts` +
`src/volume.test.ts`, the barrel re-export lines + three types, the one additive name in the
dev-owned `index.test.ts` pin, QA-owned `tests/phase-03/f06-volume-readiness/**` plus the additive
pin extensions of §6 (src **14 → 16** in `tests/f01/workspace-contract.test.mjs` and in all five
`f0N-package-contract.test.mjs` suites; runtime surface **7 → 8** in all five barrel suites).
Headline evidence expected: the owner readiness (`weeksNeededVolume` 9, `weeksNeededLongRun` 18 at
+10 %, long-run share **0.682**), the +10 % rule biting at 8 weeks, boundaries and the
long-run-share flag reporting without applying. Rework loop 0; no escalation open. After F06 is
accepted the phase goes to the Phase 03 regression, `phase-report.md` and `phase-gate.md`
(`awaiting_owner`) — and **no owner approval is implied by this gate**.
