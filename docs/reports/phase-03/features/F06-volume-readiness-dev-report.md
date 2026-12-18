# F06 Developer Report — `volumeReadiness`

## Task

F06 — `volumeReadiness`: the +10 % weekly rule, the long-run ramp and the long-run share flag
(`docs/reports/phase-03/features/F06-volume-readiness.md`), Phase 3 `COACH_APP_BUILD_PLAN_V2.md`
§3.3 / §4.1 / Appendix B, DR-37, DR-38 item 4, DR-39, DR-41 A forward rule.

Implemented to the card's exact Interface Contract: `VolumeReadinessProfile`,
`VolumeReadinessConstraints`, `VolumeReadiness` and
`volumeReadiness(profile, templateConstraints, weeksAvailable)`, the two barrel re-export lines
(one value + one typed line for the three types) and the single additive runtime name
`volumeReadiness` in the developer-owned `src/index.test.ts` exact runtime-surface array (now
**eight** names, DR-41 A forward rule / card Allowed Files). Root gates
(`install --frozen-lockfile`, `lint`, `typecheck` **8** `Done`, `test` ×4 `NODE_ENV`,
`format:check`, `build` = pinned baseline) are green. The QA-owned point-in-time pins the card
names are red as expected and were not touched (Known Gaps 1-2).

## Files Changed

| File | Change |
|---|---|
| `packages/fitness/src/volume.ts` | **new** (249 lines) — `VolumeReadinessProfile`, `VolumeReadinessConstraints`, `VolumeReadiness`, `volumeReadiness`, module-private `weeksForVolume` / `weeksForLongRun` / `roundShare` / `assertFiniteNumber` / `assertFiniteNonNegative` / `assertPositiveFinite` / `assertWeeksAvailable` / `PERCENT_SCALE` / `SHARE_SCALE` / `HALF_UNIT` / `NO_WEEKS`; **no imports at all** |
| `packages/fitness/src/volume.test.ts` | **new** — **79** colocated Vitest tests (measured) |
| `packages/fitness/src/index.ts` | **+2 lines** — `export { volumeReadiness } from './volume';` and `export type { VolumeReadiness, VolumeReadinessConstraints, VolumeReadinessProfile } from './volume';` (Prettier keeps the typed line on one line at 100 columns) |
| `packages/fitness/src/index.test.ts` | **+1 line** — the exact runtime-surface array gains `'volumeReadiness'` (now eight names, exact `toEqual` set, additive only per card Allowed Files / DR-41 A); no other line changes |
| `docs/reports/phase-03/features/F06-volume-readiness-dev-report.md` | this report |

Not touched: every other `packages/fitness/src/*` file, `packages/fitness/package.json`,
`packages/fitness/tsconfig.json`, `pnpm-lock.yaml`, `tests/**` (QA-owned), root configs/scripts,
PM docs/memory-bank, `.openidea/`, `.commandcode/`, specs, `.env`. No git commit/push/rebase,
deploy or secret command was run.

### Implementation notes (requirement by requirement)

- **REQ-F06-1** — `volume.ts` exports the structural inputs
  `VolumeReadinessProfile = { avgWeeklyKm4w; longestRecentRunKm }` and
  `VolumeReadinessConstraints = { maxWeeklyIncreasePct; allowLongRunShareAbove; maxLongRunKm;
  peakWeeklyKm; peakLongRunKm; longRunStepKm }` (no shared/zod import; a real `FitnessProfile`
  with extra fields is assignable without a cast, asserted in the colocated test), plus the
  eleven-field `VolumeReadiness` result in the contracted key order.
- **REQ-F06-2** — `volumeReadiness(profile, templateConstraints, weeksAvailable)` — the prompt's
  three parameters, no config parameter, no extra export.
- **REQ-F06-3** — `weeksForVolume`: `0` when `peakWeeklyKm <= avgWeeklyKm4w`; otherwise
  `Math.ceil(Math.log(peakWeeklyKm / avgWeeklyKm4w) / Math.log(1 + maxWeeklyIncreasePct /
  PERCENT_SCALE))` (the documented +10 % formula, `PERCENT_SCALE = 100`); `volumeReady =
  weeksNeededVolume <= weeksAvailable`.
- **REQ-F06-4** — `weeksForLongRun`: `0` when `peakLongRunKm <= longestRecentRunKm`; otherwise
  `Math.ceil((peakLongRunKm - longestRecentRunKm) / longRunStepKm)` (linear km/week ramp, not a
  percentage); `longRunReady = weeksNeededLongRun <= weeksAvailable`.
- **REQ-F06-5** — `volumeMissingWeeks = max(0, weeksNeededVolume - weeksAvailable)`,
  `longRunMissingWeeks = max(0, weeksNeededLongRun - weeksAvailable)`, `missingWeeks =
  max(volumeMissingWeeks, longRunMissingWeeks)`, `ready = volumeReady && longRunReady`.
- **REQ-F06-6** — `peakLongRunShare = Math.floor(share * 1000 + 0.5) / 1000` (half-up to 3
  decimals); `longRunShareExceedsLimit = peakLongRunShare > allowLongRunShareAbove` (strict on the
  rounded share, so 30/50 with 0.6 is not flagged); `longRunRampAllowed =
  longRunShareExceedsLimit`. Reported only — `ready` never reads the flag.
- **REQ-F06-7** — the +10 % rule is never silently relaxed: at 8 weeks the owner case returns
  `volumeReady: false`, `volumeMissingWeeks: 1` with `longRunRampAllowed: true`; the result is
  otherwise identical for `allowLongRunShareAbove` 0.6 (flagged) and 0.7 (unflagged).
- **REQ-F06-8** — input guards (all `RangeError`, naming the argument and the offending value):
  non-finite or negative `avgWeeklyKm4w` / `longestRecentRunKm` / `maxLongRunKm` /
  `allowLongRunShareAbove`; non-finite or `<= 0` `peakWeeklyKm` / `peakLongRunKm`;
  `peakLongRunKm > peakWeeklyKm` (message names both); `avgWeeklyKm4w === 0` while
  `peakWeeklyKm > avgWeeklyKm4w`; `maxWeeklyIncreasePct <= 0` **when** the volume target rises;
  `longRunStepKm <= 0` **when** the long-run target rises; `weeksAvailable` not a non-negative
  integer (`0` accepted, `-1`/`-0.5`/`1.5`/`NaN`/`±Infinity` rejected). `maxWeeklyIncreasePct` and
  `longRunStepKm` must always be finite, but positivity is enforced only while the corresponding
  target rises (both conditional guards covered as valid when flat). No `NaN`, `Infinity` or
  negative week count escapes a successful result.
- **REQ-F06-9** — `volume.ts` has **no import declaration** (`config.ts` not imported; the
  thresholds come from the caller's constraints). No clock, `Date`, randomness, I/O, storage,
  `console`, `process`, `any`, `eval`, loop or threshold literal; only named unit constants
  (`PERCENT_SCALE = 100`, `SHARE_SCALE = 1_000`, `HALF_UNIT = 0.5`, `NO_WEEKS = 0`) and the
  documented `1 +` formula base — no `1.1` and no `10` magic number in code. Inputs are never
  mutated.
- **REQ-F06-10** — `src/index.ts` re-exports `volumeReadiness` and the three types as the card
  Interface Contract shows; the developer-owned runtime-surface pin gains only `'volumeReadiness'`;
  colocated `src/volume.test.ts` covers the owner scenario, the 8-week / 18-week cases, every
  boundary, the formula table, the share edges, the invalid-input matrix, determinism and the
  barrel.

## How To Run

```sh
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck                     # expect 8 "typecheck: Done" lines
pnpm test                          # 56 files / 1477 tests measured
env -u NODE_ENV pnpm test
NODE_ENV=development pnpm test
NODE_ENV=test pnpm test
NODE_ENV=production pnpm test
pnpm format:check
pnpm build                         # pinned baseline

# F06 in isolation
pnpm vitest run --project packages/fitness
pnpm vitest run packages/fitness/src/volume.test.ts
```

## Tests Added

`packages/fitness/src/volume.test.ts` — **79 tests** (measured by Vitest, `it.each` expanded),
all green:

| Group | Coverage |
|---|---|
| Owner scenario (AC-F06-1) | profile `{avgWeeklyKm4w: 20, longestRecentRunKm: 12}`, constraints `{maxWeeklyIncreasePct: 10, allowLongRunShareAbove: 0.6, maxLongRunKm: 30, peakWeeklyKm: 44, peakLongRunKm: 30, longRunStepKm: 1}`, 30 weeks → `toEqual` the full expected object (`weeksNeededVolume` **9**, `weeksNeededLongRun` **18**, both ready, `missingWeeks` 0, `ready` true, `peakLongRunShare` **0.682**, `longRunShareExceedsLimit` true, `longRunRampAllowed` true); exact eleven keys in order; comfortable case (60 km → 50 km, longest 25 → 30 at step 1, 10 weeks: 0 / 5 weeks, ready, share 0.6, unflagged) |
| +10 % rule bites (AC-F06-2) | at 8 weeks: `volumeMissingWeeks` **1**, `longRunMissingWeeks` **10**, `missingWeeks` **10**, `ready` false, flag true; result unchanged between `allowLongRunShareAbove` 0.6 (flagged) and 0.7 (unflagged) on every readiness/missing field (no silent relaxation); at 18 weeks ready true with 0 missing; at 9 weeks volume ready, long run 9 weeks short |
| Boundaries (AC-F06-3) | `peakWeeklyKm === avgWeeklyKm4w` → `weeksNeededVolume` 0; `peakLongRunKm === longestRecentRunKm` → `weeksNeededLongRun` 0; `weeksAvailable === weeksNeededVolume` (9) ready / 8 → `missingWeeks` 1; `weeksAvailable === weeksNeededLongRun` (18) ready / 17 → `missingWeeks` 1; `weeksAvailable: 0` ready only with 0/0 needs, else `missingWeeks` = larger need (18) |
| Formula table (AC-F06-4) | volume 20→40 @10 % → 8, @20 % → 4; 20→25 @10 % → 3; 50→60 @10 % → 2; long run 12→30 at step 1 → 18, step 2 → 9, step 0.5 → 36, step 5 → 4 (ceil) |
| Share edges (AC-F06-5) | 30/50 with 0.6 → share 0.6, `longRunShareExceedsLimit` false; 601/1000 with 0.6 → 0.601 true; 30/30 (share 1) → true; 301/1000 → 0.301; rounding before comparison: 30.02/50 → 0.6 false, 30.03/50 → 0.601 true, 1/3 → 0.333, 2/3 → 0.667; `peakLongRunKm 45 > peakWeeklyKm 44` → `RangeError` naming both values |
| Invalid input (AC-F06-6) | `peakWeeklyKm` `0`/`-1`/`NaN`/`±Infinity`; `peakLongRunKm` `0`/`-1`/`NaN`/`±Infinity`; negative and non-finite `avgWeeklyKm4w`, `longestRecentRunKm`, `maxLongRunKm`, `allowLongRunShareAbove`; `avgWeeklyKm4w: 0` with a rising target → `RangeError` (not `Infinity` weeks); `maxWeeklyIncreasePct` `0`/`-5`/`NaN`/`Infinity` while rising → `RangeError`, `0` accepted when flat; `longRunStepKm` `0`/`-1`/`NaN`/`Infinity` while rising → `RangeError`, `0` accepted when flat; `weeksAvailable` `-1`/`-0.5`/`1.5`/`NaN`/`Infinity` → `RangeError`; non-number casts on `weeksAvailable` and `avgWeeklyKm4w` → `RangeError` naming the argument (no `TypeError`); every error message asserts the argument name and value text |
| Failure-mode / output invariant | varied valid grid (owner at 30/8/18/0 weeks, comfortable, step 0.5, step 5) → all numeric fields finite and `>= 0`, whole-week fields integers, `missingWeeks = max(...)`, `longRunRampAllowed === longRunShareExceedsLimit`, `ready === volumeReady && longRunReady` |
| Determinism / immutability (AC-F06-7) | two identical calls `toEqual` and fresh objects (`not.toBe`); deeply frozen profile and constraints unchanged; no state between calls; fractional step 0.5 exact (36 ready / 35 missing 1) and large step 5 exact (4 ready / 3 missing 1) |
| Barrel (REQ-F06-10) | `barrel.volumeReadiness` is the module export by identity and serves the owner scenario; a structural `FitnessProfile`-shaped object with extra fields is assignable to `VolumeReadinessProfile` and returns a typed `VolumeReadiness` |

No test is skipped, focused or `todo`; expected values come from the card's ACs, the §4.1 /
Appendix A/B numbers, or the contracted formulas — none is copied from implementation output.

## Commands Run

Environment: macOS, Node **v22.19.0**, pnpm **10.18.0**, branch `phase-03-fitness-model` (F06 is
**uncommitted working-tree evidence**, Known Gap 3). All commands from the repo root, after the
final edit (one constant refactor `SHARE_SCALE = 1_000` followed by a re-run of every gate below).

| Command | Result | Last output lines |
|---|---|---|
| `pnpm install --frozen-lockfile` | **PASS** (exit 0) | `Lockfile is up to date, resolution step is skipped` / `Already up to date` / `Done in 487ms using pnpm v10.18.0` (no dependency change) |
| `pnpm prettier --write packages/fitness/src/volume.ts packages/fitness/src/volume.test.ts packages/fitness/src/index.ts packages/fitness/src/index.test.ts` | **PASS** (exit 0) | `packages/fitness/src/volume.ts`, `volume.test.ts`, `index.ts` written; `index.test.ts (unchanged)` |
| `pnpm lint` | **PASS** (exit 0) | `> eslint .` — no findings |
| `pnpm typecheck` | **PASS** (exit 0), **8** `Done` | `apps/web typecheck: Done` / `packages/storage typecheck: Done` / `packages/shared typecheck: Done`; `grep -c "typecheck: Done"` → **`8`** |
| `env -u NODE_ENV pnpm test` | **PASS** (exit 0) | `Test Files  56 passed (56)` / `Tests  1477 passed (1477)` |
| `NODE_ENV=development pnpm test` | **PASS** (exit 0) | `Test Files  56 passed (56)` / `Tests  1477 passed (1477)` |
| `NODE_ENV=test pnpm test` | **PASS** (exit 0) | `Test Files  56 passed (56)` / `Tests  1477 passed (1477)` |
| `NODE_ENV=production pnpm test` | **PASS** (exit 0) | `Test Files  56 passed (56)` / `Tests  1477 passed (1477)` |
| `pnpm format:check` | **PASS** (exit 0) | `Checking formatting...` / `All matched files use Prettier code style!` |
| `pnpm build` | **PASS** (exit 0) = pinned baseline | `dist/index.html 0.57 kB │ gzip: 0.34 kB` / `dist/assets/index-By-q5NCC.css 7.22 kB │ gzip: 2.29 kB` / `dist/assets/index-CT6Zp-1k.js 348.14 kB │ gzip: 108.18 kB` / `precache  7 entries (347.71 KiB)` / `Done` |
| `pnpm vitest run --project packages/fitness` | **PASS** 8 files / **338** tests | `✓ |packages/fitness| src/volume.test.ts (79 tests)` / `Test Files  8 passed (8)` / `Tests  338 passed (338)` |
| `ls packages/fitness/src \| wc -l` | **16** | `baseline.test.ts`, `baseline.ts`, `config.test.ts`, `config.ts`, `equivalent-time.test.ts`, `equivalent-time.ts`, `feasibility.test.ts`, `feasibility.ts`, `index.test.ts`, `index.ts`, `paces.test.ts`, `paces.ts`, `vdot.test.ts`, `vdot.ts`, `volume.test.ts`, `volume.ts` |
| `git status --porcelain -- packages/fitness` | tracked edits + two new files | `M packages/fitness/src/index.test.ts`, `M packages/fitness/src/index.ts`, `?? packages/fitness/src/volume.test.ts`, `?? packages/fitness/src/volume.ts` |

Root `pnpm test` arithmetic: F05 baseline **55 files / 1398 tests** → now **56 files / 1477
tests** (+1 file / +79 tests = `volume.test.ts`; no existing test removed). Root
`packages/fitness` arithmetic: F05 baseline 7 files / **259** tests → now 8 files / **338** tests.
`packages/fitness/src` = exactly **16** files (flat). `tests/f01` and QA `tests/phase-03` were not
run or edited by the developer; the card-named pins they must extend are listed in Known Gaps
1-2.

## Assumptions

1. **Guard set and ordering follow REQ-F06-8 literally, in the style of F03-F05.** Every numeric
   input is checked for finiteness first; `avgWeeklyKm4w`, `longestRecentRunKm`, `maxLongRunKm`
   and `allowLongRunShareAbove` must also be `>= 0`; `peakWeeklyKm` and `peakLongRunKm` must be
   `> 0`; `peakLongRunKm > peakWeeklyKm` is rejected naming both; then the three conditional
   checks run (`avgWeeklyKm4w === 0` while rising; `maxWeeklyIncreasePct <= 0` while the volume
   target rises; `longRunStepKm <= 0` while the long-run target rises); `weeksAvailable` must be a
   non-negative integer (`0` allowed, as AC-F06-3 requires `weeksAvailable: 0` to be accepted).
2. **`maxWeeklyIncreasePct` and `longRunStepKm` are finite-checked unconditionally but
   positivity-checked only when the corresponding target rises.** This makes the two conditional
   guards accept both `0` and a negative value while the target is flat (the card's "only invalid
   when the corresponding target rises"), while still refusing `NaN`/`±Infinity` everywhere
   (REQ-F06-8 "No `NaN`, no `Infinity`"). No arithmetic ever reads either value when the target
   does not rise, so a flat target never yields `NaN`/`Infinity`.
3. **`avgWeeklyKm4w === 0` is a `RangeError` whenever the volume target rises — which is every
   valid call, because `peakWeeklyKm > 0` always.** The error names `avgWeeklyKm4w` and `0`
   (card §Risks / DR-38 item 4: division by zero resolved as `RangeError`, not `Infinity` weeks).
   `avgWeeklyKm4w === 0` with a flat target is impossible without violating `peakWeeklyKm > 0`,
   so no separate branch is needed.
4. **`allowLongRunShareAbove` has no upper bound invented.** REQ-F06-8 rejects only non-finite
   and negative values; a value above 1 (or > the share) simply never flags, matching the strict
   `peakLongRunShare > allowLongRunShareAbove`.
5. **`maxLongRunKm` is validated even though no output formula reads it.** It is part of the
   structural input contract (REQ-F06-1/8); the function does not check
   `peakLongRunKm <= maxLongRunKm` because the card states no such guard (that is the caller's
   template resolution, Scope Out).
6. **Share rounding is half-up on the positive share** (`Math.floor(share * 1000 + 0.5) / 1000`,
   the same convention as `paces.ts` / `equivalentTime`), and the strict comparison is applied to
   the **rounded** 3-decimal share, exactly in the order REQ-F06-6 states (30.02/50 → 0.6 not
   flagged, 30.03/50 → 0.601 flagged). A binary-float midpoint exactly at `.xxx5` is subject to
   the usual double representation; the card's ACs use values off the midpoint (30/50, 601/1000,
   30/44).
7. **`RangeError` messages name the argument and the received value** in the existing module
   style (e.g. `Expected peakWeeklyKm to be greater than 0, received 0`), so a QA assertion can
   match either the argument name or the value. For the cross-field `peakLongRunKm > peakWeeklyKm`
   error the message names both argument names and both values.
8. **No extra export is invented.** `volume.ts` exports exactly the four contracted names;
   helpers and unit constants are module-private; the barrel runtime surface changes by exactly
   `'volumeReadiness'` (eight names) and the three types are erased at runtime.
9. **Prettier collapses the typed barrel re-export to one line** (100 columns) in `src/index.ts`;
   the set of exported names is exactly the card's Interface Contract. `src/index.test.ts` differs
   by the one additive runtime name only.
10. **`pnpm install --frozen-lockfile` is a no-op** (no dependency change; DR-37 keeps
    `packages/fitness` dependency-free and the lockfile importer `{}`), so no registry access was
    needed.

## Known Gaps

1. **QA-owned `src`-set pins are red as designed (card-named, no developer action):** the exact
   `packages/fitness/src` set **14 → 16** in `tests/f01/workspace-contract.test.mjs` and in the
   **five** earlier QA suites' own `F0N_SRC_FILES` exact sets plus their `length` assertions
   (`tests/phase-03/f01-package-skeleton-and-vdot/`, `f02-equivalent-time/`,
   `f03-training-paces/`, `f04-baseline-vdot/`, `f05-feasibility/` — the F05 suite joins at F06
   per the card's QA-owned line). The developer did not edit `tests/**` (DR-10 rule 1 / DR-14
   item 5).
2. **QA-owned barrel runtime-surface pins are red as designed (card-named):** the exact runtime
   arrays in `tests/phase-03/f01-…/f01-barrel.acceptance.test.ts` and the earlier `f02` / `f03` /
   `f04` / `f05` barrel suites gain the single runtime name `volumeReadiness` (**seven → eight**
   names at F06, DR-45 B arithmetic). The developer-owned `src/index.test.ts` array was updated
   additively (eight names, exact set, sorted) per the card Allowed Files / DR-41 A forward rule.
3. **F06 is uncommitted** — every number above is working-tree evidence at branch
   `phase-03-fitness-model`; the orchestrator owns git and QA's fresh-clone re-check.
4. **No colocated test asserts the type-level barrel exports** (`VolumeReadinessProfile`,
   `VolumeReadinessConstraints`, `VolumeReadiness` are erased at runtime); `pnpm typecheck`
   compiles the `export type` line and the colocated test's type annotations, and QA owns the
   formal barrel surface/type probes.
5. **Not in scope and untouched:** warning text, a compressed plan, dropping base weeks, choosing
   a recovery week, clamping to `weeks.min`/`weeks.max`, any `Plan`/`PlanWeek` output, resolving
   `peakWeeklyKm` from the template progressions → Phase 4 (`generatePlan`); reading `FitnessProfile`
   / `Template` zod schemas or `@coach/shared` → DR-37 structural types; injury history, experience,
   HR or strength days → Phase 8; README refresh → `B-03-01`.
6. **`avgWeeklyKm4w: 0` for a brand-new runner (no four-week history)** is reported as `RangeError`
   per the card; how Phase 4 seeds a starting volume from such a profile is a Phase 4 card decision
   (card §Risks).

## Safety-Critical Code To Review

- **The +10 % weekly rule must never be silently relaxed — flagged for QA adversarial testing.**
  `volumeReady` is `weeksNeededVolume <= weeksAvailable` with no reference to
  `longRunRampAllowed` / `longRunShareExceedsLimit` / `allowLongRunShareAbove`; at 8 weeks the owner
  case is `volumeReady: false`, `volumeMissingWeeks: 1` even with the flag true, and the full
  result except the three share/flag fields is identical for an allowance of 0.6 (flagged) and
  0.7 (unflagged). QA should attempt to make the flag relax the volume ramp (e.g. low
  `maxWeeklyIncreasePct`, allowance ≥ share, allowance > 1) and confirm `volumeReady` /
  `volumeMissingWeeks` / `missingWeeks` never move; and that the flag is reported, not applied
  (`ready` unaffected by the share).
- **Ramp arithmetic and boundary choices.** `ceil` on the log ratio (exact formula per REQ-F06-3)
  and on the linear km/step ratio (REQ-F06-4); `weeksAvailable` equal to each need is ready,
  one week less misses exactly 1; `weeksAvailable: 0` is ready only when both needs are 0; the
  share comparison is strict on the rounded 3-decimal value (exactly at the allowance is not
  flagged, 0.601 is). QA should re-derive the AC-F06-4 table independently and probe the
  boundaries on both sides.
- **Fail-closed input guards (division-by-zero and impossible-week defences).** `avgWeeklyKm4w: 0`
  with a rising target is a `RangeError` naming the argument and value (never `Infinity` weeks);
  non-finite/negative profile and constraint fields, non-positive `peakWeeklyKm` / `peakLongRunKm`,
  `peakLongRunKm > peakWeeklyKm`, conditional `maxWeeklyIncreasePct <= 0` / `longRunStepKm <= 0`
  while rising, and non-integer/negative `weeksAvailable` all throw before any arithmetic. QA
  should sweep `0`, `-0`, negatives, `NaN`, `±Infinity`, fractions, numeric strings and
  `null`/`undefined` casts (the `B-03-06` Symbol class is the same latent pattern as F03-F05:
  typed signatures only, no untyped entry point), and assert no `NaN`/`Infinity`/negative count
  ever escapes a successful result.
- **Purity and determinism.** `volume.ts` imports nothing (no `./config`, no `zod`, no `@coach/*`,
  no `node:`), has no clock/`Date`/randomness/I-O/`console`/`process`/`any`/loop, and reads no
  ambient environment; identical inputs return equal values in fresh objects; inputs are never
  mutated. QA owns the source scan and the `NODE_ENV` × `TZ` environment matrix.
- **Numbers only (security/XSS).** The function accepts numbers only; it produces no strings,
  parses nothing and renders nothing; the only strings are `RangeError` messages that echo the
  argument name and the offending value verbatim (never executed, stored or returned in a
  successful result). Privacy invariants: no network, no storage, no `console`, no clock.

## Rework 1 — `D-03-F06-1` (DR-46 / gate instruction R-01)

Scope: close the AC-F06-6 / REQ-F06-8 invariant breach — three guard-valid input classes returned
**successfully** with `Infinity` week counts. Files changed (Allowed Files §3 only):

| File | Change |
|---|---|
| `packages/fitness/src/volume.ts` | 249 → **283** lines: guard (a) growth-factor collapse, guard (b) volume ratio overflow, guard (c) long-run quotient overflow, and the final finite-result invariant for `weeksNeededVolume` / `weeksNeededLongRun`; docblock `@throws` updated. No export, signature, config parameter, import, or `Math.log1p`/formula change. |
| `packages/fitness/src/volume.test.ts` | 79 → **88** measured tests (+9): fail-before/pass-after pins for guards (a)-(c) and the finite-not-magnitude boundaries. |
| `docs/reports/phase-03/features/F06-volume-readiness-dev-report.md` | this "## Rework 1" section. |

Not touched: `src/index.ts`, `src/index.test.ts` (runtime surface stays exactly **8** names; `src`
stays exactly **16** files), every other `packages/fitness/src/*`, `tests/**` (QA-owned), package
manifests, lockfile, root configs, specs, PM docs, memory-bank, `.openidea/`, `.env`. No
`1e-14` (or equivalent) literal and no `Math.log1p` in `volume.ts` (grep: no matches). No git /
deploy / secret command run.

### Guards as implemented (fail closed with `RangeError`, DR-46; no clamp, no formula rewrite)

1. **Guard (a) — `weeksForVolume`, after the flat-target early return, before the ratio/logs:**
   `const growthFactor = 1 + maxWeeklyIncreasePct / PERCENT_SCALE; if (growthFactor === 1)` →
   `RangeError` naming `maxWeeklyIncreasePct` and the received value. Tolerance-free form exactly
   as ruled (no new constant; `maxWeeklyIncreasePct: 1e-15`, `Number.MIN_VALUE` now throw).
2. **Guard (b) — `weeksForVolume`, after computing `growthRatio = peakWeeklyKm / avgWeeklyKm4w`:**
   `if (!Number.isFinite(growthRatio))` → `RangeError` naming `avgWeeklyKm4w` and its value (the
   near-zero divisor; `avgWeeklyKm4w: Number.MIN_VALUE` now throws instead of `Infinity`).
3. **Guard (c) — `weeksForLongRun`, after `remainingKm = peakLongRunKm - longestRecentRunKm`:**
   `const weeksNeededLongRun = remainingKm / longRunStepKm; if (!Number.isFinite(...))` →
   `RangeError` naming `longRunStepKm` and its value (`longRunStepKm: Number.MIN_VALUE` now throws).
4. **Final finite-result invariant — `volumeReadiness`, immediately after both week counts:**
   `if (!Number.isFinite(weeksNeededVolume))` and `if (!Number.isFinite(weeksNeededLongRun))` →
   `RangeError` naming the result field and the non-finite value. The remaining numeric outputs are
   derived only from these finite counts, the finite non-negative integer `weeksAvailable` and
   the bounded share (`peakLongRunKm <= peakWeeklyKm` with both positive finite), so no
   non-finite number can appear in any of the eleven fields on a successful call.

All four new messages are template literals inside `throw new RangeError(...)` only (no new quoted
literal, so the AC-F06-7 quoted-literal source scan stays green with the nine contracted argument
names); guards (a)-(c) run before the protected arithmetic, and nothing changed for accepted
inputs (owner scenario, 8/18-week cases, formula table, share edges all byte-identical — QA F06
suite 131/131 unchanged).

### Tests added (colocated, `packages/fitness/src/volume.test.ts`)

New describe `volumeReadiness — fail-closed non-finite ramp guards (D-03-F06-1, DR-46)` (+9
expanded tests, 79 → 88):

- **Guard (a) pins:** `maxWeeklyIncreasePct` `1e-15` and `Number.MIN_VALUE` (`5e-324`) while rising
  → `RangeError` naming `maxWeeklyIncreasePct` and the value text. **Fail-before:** both returned
  normally before the fix (measured below).
- **Guard (a) boundary success:** `maxWeeklyIncreasePct: 1e-13` (`1 + 1e-15 > 1`) → succeeds with a
  finite positive whole-week count and a valid result (`expectValidResult`: all numeric fields
  finite, non-negative, whole-week integers).
- **Guard (b) pin:** `avgWeeklyKm4w: Number.MIN_VALUE` with `peakWeeklyKm: 44` → `RangeError`
  naming `avgWeeklyKm4w` and `5e-324`. **Fail-before:** returned normally with `Infinity` before.
- **Guard (b) boundary success (finiteness, not magnitude):** `avgWeeklyKm4w: 1e-9` →
  `peakWeeklyKm: 1e9` at 10 %, long run flat, `weeksAvailable: 1e9` → `weeksNeededVolume` **435**,
  `weeksNeededLongRun` 0, ready, 0 missing.
- **Guard (c) pin:** `longRunStepKm: Number.MIN_VALUE` with rising long run (12 → 30 km) →
  `RangeError` naming `longRunStepKm` and `5e-324`. **Fail-before:** returned normally with
  `Infinity` before.
- **Guard (c) boundary success:** `longRunStepKm: 1e-9` (finite tiny step) → succeeds with a finite
  whole-week count `> 1e9` and a valid result.
- **Conditional guards unchanged while flat:** `maxWeeklyIncreasePct` `1e-15` and `-5` with a flat
  volume target succeed (0 volume weeks); `longRunStepKm` `Number.MIN_VALUE` and `-1` with a flat
  long-run target succeed (0 long-run weeks). No guard fires when the target does not rise.

No test skipped, focused or `todo`; no tolerance weakened; expected values come from DR-46 / the
card's formulas (435 = `ceil(ln(1e9 / 1e-9) / ln(1.1))`), not from implementation output.

### Fail-before / pass-after evidence

Fail-before (tests added, fix not yet in `volume.ts`):

```text
$ pnpm vitest run packages/fitness/src/volume.test.ts
 FAIL ... rejects maxWeeklyIncreasePct 1e-15 when the compounded growth factor collapses to 1
 FAIL ... rejects maxWeeklyIncreasePct 5e-324 when the compounded growth factor collapses to 1
 FAIL ... rejects avgWeeklyKm4w Number.MIN_VALUE when the volume ratio overflows to Infinity
 FAIL ... rejects longRunStepKm Number.MIN_VALUE when the long-run quotient overflows
Error: Expected a RangeError, but the call returned normally
 Test Files  1 failed (1)
      Tests  4 failed | 84 passed (88)
```

Pass-after (fix in place; note Prettier left `volume.ts` unchanged):

```text
$ pnpm vitest run packages/fitness/src/volume.test.ts
 ✓ |packages/fitness| src/volume.test.ts (88 tests) 24ms
 Test Files  1 passed (1)
      Tests  88 passed (88)
```

### Re-measured commands (after the final edit)

Environment: macOS, Node **v22.19.0**, pnpm **10.18.0**, branch `phase-03-fitness-model` (F06 is
uncommitted working-tree evidence; no commit authorized while the gate is SEND BACK, `B-03-10`).

| Command | Result | Last output lines |
|---|---|---|
| `pnpm install --frozen-lockfile` | **PASS** (exit 0) | `Lockfile is up to date, resolution step is skipped` / `Already up to date` / `Done in 489ms using pnpm v10.18.0` |
| `pnpm prettier --write packages/fitness/src/volume.ts packages/fitness/src/volume.test.ts` | **PASS** (exit 0) | `packages/fitness/src/volume.ts 73ms (unchanged)` / `packages/fitness/src/volume.test.ts 101ms` |
| `pnpm lint` | **PASS** (exit 0) | `> eslint .` — no findings |
| `pnpm typecheck` | **PASS** (exit 0), **8** `Done` | `packages/fitness typecheck: Done` / `apps/web typecheck: Done` / `packages/storage typecheck: Done`; `grep -c "typecheck: Done"` → **`8`** |
| `env -u NODE_ENV pnpm test` | **PASS** (exit 0) | `Test Files  56 passed (56)` / `Tests  1486 passed (1486)` |
| `NODE_ENV=development pnpm test` | **PASS** (exit 0) | `Test Files  56 passed (56)` / `Tests  1486 passed (1486)` |
| `NODE_ENV=test pnpm test` | **PASS** | `Test Files  56 passed (56)` / `Tests  1486 passed (1486)` |
| `NODE_ENV=production pnpm test` | **PASS** | `Test Files  56 passed (56)` / `Tests  1486 passed (1486)` |
| `pnpm format:check` | **PASS** (exit 0) | `Checking formatting...` / `All matched files use Prettier code style!` |
| `pnpm build` | **PASS** (exit 0) = pinned baseline | `dist/index.html 0.57 kB │ gzip: 0.34 kB` / `dist/assets/index-By-q5NCC.css 7.22 kB │ gzip: 2.29 kB` / `dist/assets/index-CT6Zp-1k.js 348.14 kB │ gzip: 108.18 kB` / `precache  7 entries (347.71 KiB)` / `Done` |
| `pnpm vitest run --project packages/fitness` | **PASS** 8 files / **347** tests | `✓ \|packages/fitness\| src/volume.test.ts (88 tests)` / `Test Files  8 passed (8)` / `Tests  347 passed (347)` |
| `ls packages/fitness/src \| wc -l` | **16** (unchanged) | runtime surface unchanged at **8** names (`index.ts` / `index.test.ts` untouched) |
| `npx vitest run --config tests/phase-03/vitest.config.ts f06-volume-readiness` | **PASS** 7 files / **131** tests (unchanged) | `f06-invalid-input.acceptance.test.ts (72 tests)` / `f06-property.acceptance.test.ts (1 test)` / `Test Files  7 passed (7)` / `Tests  131 passed (131)` — QA's red repro pins for `D-03-F06-1` are not committed (as noted by the task); all previously accepted F06 evidence still green against the reworked code |
| `node --test tests/phase-03/f06-volume-readiness/f06-source-scan.test.mjs` | **PASS** 14/14 | `# tests 14` / `# pass 14` / `# fail 0` — includes the no-magic-literal scan (no `1.1`/`10`/`0.6`/`30`) and the quoted-literal scan (only the nine contracted argument names) |
| `grep -n "1e-14\|log1p" packages/fitness/src/volume.ts` | **no matches** | exit 1 (no output) — no threshold literal, no `Math.log1p` rewrite |

Arithmetic: root `pnpm test` **1477 → 1486** (+9 colocated tests, same 56 files);
`packages/fitness` **8 files / 338 → 347 tests**. `src` stays exactly **16** files, runtime surface
**8** names. No QA-owned test or pin was edited.

### Assumptions / known gaps (rework-specific)

1. Guard (a) uses `growthFactor === 1` where `growthFactor = 1 + maxWeeklyIncreasePct /
   PERCENT_SCALE` — the tolerance-free rule from DR-46 (`maxWeeklyIncreasePct > 0` is already
   enforced just before, so `growthFactor` is `>= 1`). No new constant was added.
2. Guard (b)/(c) reject on **non-finiteness** of the quotient only; finite-but-huge quotients and
   finite-but-huge whole-week counts stay accepted (the `1e-9 → 1e9` → 435 pair and the `1e-9`
   step pin are the bite proof).
3. The final finite-result invariant is placed immediately after the two week counts; the
   missing-week fields and the share are derived from finite inputs and remain finite, so no
   separate check is needed for them (the existing valid-grid test and QA's property oracle assert
   all six numeric fields finite on every successful call).
4. `D-03-F06-1` fix is developer-reported; the closure verdict is QA round 2 / the PM gate. F06 is
   still **not accepted** and no commit is authorized here (`B-03-10`).
5. QA round-2 owned work is untouched by this rework: `tests/phase-03/f06-volume-readiness/**` (the
   two-sided repro pins and the finite-invariant sweep) and the `F06-volume-readiness-test-report.md`
   round-2 addendum.

### Safety-critical flags for QA round 2

- Two-sided pins: run the three repro calls (`maxWeeklyIncreasePct: 1e-15`, `avgWeeklyKm4w:
  Number.MIN_VALUE`, `longRunStepKm: Number.MIN_VALUE`) against the delivered code (all three now
  throw `RangeError` naming the argument and value) and confirm the pre-rework code succeeded with
  `Infinity` (recorded QA repro).
- Boundary bites: `maxWeeklyIncreasePct: 1e-13` still succeeds; `avgWeeklyKm4w: 1e-9` →
  `peakWeeklyKm: 1e9` at 10 % still returns `435` within `1e9` available; conditional guards still
  accept `0`/negative/`Number.MIN_VALUE`/`1e-15` while the corresponding target is flat.
- Finite-invariant sweep: every one of the eleven fields finite, week counts whole and
  non-negative, on every successful call (valid grid + 10 000 seeded property cases); if a
  generated case is degenerate (`1 + pct/100 === 1`, overflowing ratio/quotient), the oracle must
  expect the `RangeError`.
- Adversarial attempts: try to make any non-finite value escape without a throw (e.g. subnormal
  divisors, `Number.MAX_VALUE` magnitudes, `weeksAvailable: 0`, `peakLongRunKm` near
  `peakWeeklyKm`); confirm the +10 % rule is still never relaxed and no clamp/saturation was added.
