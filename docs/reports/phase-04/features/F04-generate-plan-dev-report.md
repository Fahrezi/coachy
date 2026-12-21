# F04 Developer Report

## Task

F04 — `generatePlan(template, profile, goal, vdotInfo, now)`: the whole `Plan` from a validated
template (§4.2 items 1-6) plus the four warnings. Weeks/phase/recovery/taper, distances under the
+10 % rule, paces from the current VDOT blended toward the goal, `weekPattern` placement, strength
days, tests and the stale-fitness week-1 5K time trial, deterministic ULIDs/`inputHash`, and
`volumeReadiness` seeded with non-degenerate inputs per DR-50 A7 / `B-03-11`.

## Files Changed

- `packages/planner/src/generate-plan.ts` — new (F04 module, 1 555 lines incl. the contract docs):
  `generatePlan` + `VdotInfo`, `FitnessProfileLike`, `GoalLike`, `PlanWarningCode`, `PlanWarning`,
  `GeneratePlanResult`; module-private validation, hashing/ULID seeding, civil-calendar arithmetic,
  phase allocation, ramp/session/test/strength building and the warning derivation.
- `packages/planner/src/generate-plan.test.ts` — new (67 colocated tests).
- `packages/planner/src/index.ts` — additive: `generatePlan` + the six F04 types (three one-line
  relative re-export statements so the F01 barrel-shape guard stays green).
- `packages/planner/src/index.test.ts` — additive: the F04 identity/generation test, the F04 type
  test, and the exact runtime surface extended **6 → 7** names.
- `docs/reports/phase-04/features/F04-generate-plan-dev-report.md` — this report.

`packages/planner/src` is now exactly **12** files (`config`, `expression`, `generate-plan`, `index`,
`pace-token`, `parse-template` + their colocated tests); runtime surface is **7** names. No change to
`packages/shared`, `packages/fitness`, `packages/planner/{package.json,tsconfig.json}`,
`pnpm-lock.yaml`, `templates/**`, root configs, `apps/**` or `tests/**` (`git status --porcelain`:
only the four files above, plus the pre-existing `.commandcode/taste/taste.md` modification and the
untracked `.openidea/`).

## How To Run

```sh
# root gates (all measured below)
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
pnpm test                                   # x4 NODE_ENV
pnpm format:check
pnpm build

# focused: the planner project (all six files)
pnpm vitest run --config vitest.config.ts packages/planner

# isolated QA runners (measured for the hand-off, not edited)
pnpm vitest run --config tests/phase-04/vitest.config.ts
node --test tests/f01/*.test.mjs
node --test tests/f04/*.test.mjs
```

## Tests Added

`packages/planner/src/generate-plan.test.ts` — 67 cases, one per contract clause:

- weeks (REQ-F04-2 / AC-F04-1, AC-F04-9): the 30-week Appendix A scenario at
  `now = '2026-11-23'` (`weeks.length === 30`, first `2026-11-23`, last `2027-06-14`, every
  `startDate` a Monday, consecutive weeks one week apart, `planSchema.safeParse` success); byte
  identity over two runs plus "inputs not mutated"; a non-Monday `now` (starts `2026-11-30`); the
  compressed plan at `now = '2027-02-08'` (**19** weeks + `compressed_plan`); exactly `weeks.min`
  (`now = '2027-02-01'` → 20 weeks) and exactly `weeks.max` (`now = '2026-09-14'` → 40 weeks) with
  no warning; the `weeks.max` cap at `now = '2026-08-03'` (**40** weeks, race week last); a
  one-week plan; and the past-race `RangeError` naming `raceDate`.
- phases/recovery/taper (REQ-F04-3 / AC-F04-4, AC-F04-5): taper exactly the last three weeks,
  `isRecovery === (weekNo % 4 === 0 && phase !== 'taper')`, declaration-order phase runs, each
  recovery week within 0.15 km of the previous non-recovery week × 0.7, the +10 % invariant over
  the owner plan with the share exception applied, `taperWeeks = 0`, `recoveryWeekEvery = 1`.
- distances/volume (REQ-F04-4, REQ-F04-5): the long run `13 → 14 …` capped at 30 km, `progress` /
  `progress-8` / `fill` resolution against the slot target (a 6 km quality session with 1.5 km
  warm-up/cooldown and a 30 km peak long with an 8 km marathon finish), `stepKm = 0` holds the start
  value and warns, `maxWeeklyIncreasePct = 0` warns, a brand-new runner (`avgWeeklyKm4w = 0`) never
  reaches a `volumeReadiness` `RangeError`, the peak-week share warning, and
  `plannedKm === roundHalfUp(sum(plannedDistanceM)/1000)` for every week.
- paces/blend (REQ-F04-6, REQ-F04-7): every run session target is an integer in `[1, 3600]` whose
  label re-parses through `parsePaceToken` and is ≤ 50 chars; week 1 uses `trainingPaces(29.72)`;
  the `goal` target equals `roundHalfUp(14400 / 42.195)` = **341** s/km; monotone non-decreasing
  fitness capped by `FITNESS_CONFIG.realisticMaxRate`; no invented decline when `goalVdot ≤
  currentVdot`; `threshold+5s` resolves to `trainingPaces(29.72).threshold + 5`.
- sessions/strength/tests (REQ-F04-8, REQ-F04-9 / AC-F04-2, AC-F04-7, AC-F04-8): exactly one
  Saturday quality and one Sunday long session in every week (dates `2026-11-28` / `2026-11-29`);
  strength A/B/C on Mon/Wed/Thu with 0 m and `[]`; a strength day that is also a run day is skipped;
  the `fraction:0.55` half-marathon test in week 17 on the quality day with one `current_race`
  target and the template quality session dropped; the stale 5K time trial replacing the week-1
  quality session + `stale_fitness`; no time trial when `measured`; an integer test week and a
  week beyond the plan both clamped to week 30 (`goal` vs `current_race` target); the 14-session
  bound; unique canonical ULIDs; a `<script>` kind/label kept as inert data.
- output/warnings (REQ-F04-10, REQ-F04-11 / AC-F04-12): the envelope (`schemaVersion 1`,
  `createdAt === updatedAt === '2026-11-23T00:00:00.000Z'`, `deletedAt null`, `templateId`,
  `version 1`, `fnv1a32:` hash ≤ 128 chars), a changed input changes the hash, the fixed messages
  in the deterministic order with no interpolated user text, `compressed_plan` first, and an empty
  warning list when the plan fits / the fitness is measured / the share is allowed.
- invalid input (REQ-F04-1 / AC-F04-10): 25-row `it.each` matrix (bad `template` shape/`null`/`{}`/
  `Symbol`, bad `now`, bad `raceDate`, `0`/negative/`NaN`/`Infinity` `distance_m`, `time_s`,
  `currentVdot`, bad `confidence`, negative/`NaN` profile km, non-array/unknown `strengthDays`,
  `null` profile/goal, non-object `vdotInfo`) asserting `RangeError` **and** the argument name in
  the message, plus a hostile-cast matrix that must never surface a `TypeError`.

`packages/planner/src/index.test.ts` gains two tests (identity + end-to-end generation through the
barrel, and the F04 types) — additive, nothing removed or relaxed.

## Commands Run

| Command | Result | Last output lines |
|---|---|---|
| `pnpm install --frozen-lockfile` | PASS (0) | `Lockfile is up to date, resolution step is skipped` / `Already up to date` / `Done in 537ms using pnpm v10.18.0` |
| `pnpm lint` | PASS (0) | `> eslint .` (no findings) |
| `pnpm typecheck` | PASS (0) | **8** `Done` lines (`apps/api`, `apps/web`, `packages/{shared,fitness,storage,planner}` + `Done`) |
| `pnpm test` (`NODE_ENV` unset) | PASS | `Test Files  61 passed (61)` / `Tests  1834 passed (1834)` |
| `pnpm test` (`NODE_ENV=development`) | PASS | `Test Files  61 passed (61)` / `Tests  1834 passed (1834)` |
| `pnpm test` (`NODE_ENV=test`) | PASS | `Test Files  61 passed (61)` / `Tests  1834 passed (1834)` |
| `pnpm test` (`NODE_ENV=production`) | PASS | `Test Files  61 passed (61)` / `Tests  1834 passed (1834)` |
| `pnpm format:check` | PASS (0) | `All matched files use Prettier code style!` |
| `pnpm build` | PASS — pinned baseline | `dist/index.html 0.57 kB` / `assets/index-By-q5NCC.css 7.22 kB` / `assets/index-CT6Zp-1k.js 348.14 kB │ gzip 108.18 kB` / `precache 7 entries (347.71 KiB)` / `Done` |
| `pnpm vitest run --config vitest.config.ts packages/planner` | PASS | `Test Files  6 passed (6)` / `Tests  349 passed (349)` — config 15, expression 126, generate-plan **67**, index 9, pace-token 73, parse-template 59 |
| `pnpm vitest run --config tests/phase-04/vitest.config.ts` (isolated) | **16 QA-owned pin reds (see Known Gaps 1)** | `Test Files  8 failed \| 15 passed (23)` / `Tests  16 failed \| 603 passed (619)` |
| `node --test tests/f01/*.test.mjs` | **1 QA-owned pin red (Known Gaps 1)** | `# tests 78` / `# pass 77` / `# fail 1`, one `not ok` — the planner exact `src` pin (`10 → 12`) |
| `node --test tests/f04/*.test.mjs` | PASS | `# tests 121` / `# pass 121` / `# fail 0`, zero `not ok` |
| forbidden-token probe over the two new modules (18 F01 patterns, raw text) | PASS | `generate-plan.ts -> clean`, `index.ts -> clean` |
| `grep -nE ':\s*any\b\|as\s+any\b'` on both new files | PASS | no match (no `any`) |
| `grep -c compressed_plan packages/planner/src/generate-plan.ts` | 4 (Known Gaps 1) | lines 101 (`PlanWarningCode` union), 250 (`WARNING_MESSAGES` key), 330 `code: 'compressed_plan'`, 331 `WARNING_MESSAGES.compressed_plan` |

## Assumptions

1. **`progress` / `fill` fill the week's slot target; the session total is that target.**
   REQ-F04-4's prose ("a `progress` segment distance is that week's slot target") read literally
   would make a `[warmup 1.5, progress, cooldown 1.5]` session `target + 3` km long, which cannot
   satisfy AC-F04-4 (a recovery week's `plannedKm ≈ previous non-recovery week × 0.7` is off by
   `3 km × 0.3 = 0.9 km` under the additive reading). Implemented: a numeric `distanceKm` is fixed,
   `progress` and `fill` both resolve to `max(0.1, target - leftSum of the other segments)`, and
   `progress-<N>` is the literal `max(0.1, target - N)`. All three §4.1/Appendix B examples then
   total exactly the slot target (`progress` alone = target; `progress-8` + 8 km = target;
   `1.5 + progress + 1.5` = target), which is what makes AC-F04-3, AC-F04-4 and AC-F04-5 hold with
   0.1 km precision. **Flagged for QA/PM**: if the additive reading is the intended contract, this
   is a card clarification (not a code deviation to hide).
2. **A recovery week repeats the previous non-recovery week's targets** at `recoveryWeekFactor`.
   REQ-F04-3 says "that week's run distances are scaled"; AC-F04-4 measures against the *previous*
   non-recovery week. Both hold with the inherited targets (measured deviation ≤ 0.1 km over the
   owner plan, because the ramp's weekly step would otherwise show up as a systematic 0.7 km gap).
3. **Strength days come from `profile.strengthDays`**, in the given order, template A/B/C by
   position (REQ-F04-8). The template's `weekPattern.strength` is therefore not read by the
   generator (it agrees with Appendix A for the owner; the profile wins where they differ).
4. **`experienceMonths` in a `startKm` expression**: the contracted `FitnessProfileLike` has no such
   field but a real `FitnessProfile` does, so it is read structurally and falls back to `0` when
   absent. No cast escapes to the caller and no `any` is used.
5. **+10 % enforcement between consecutive non-recovery weeks, shrinking the long run first.**
   A rise the cap forbids is achieved by reducing the long-run target, then the quality target, by
   0.1 km until the week fits. When the week's **fixed** distance (a race/time-trial `distance_m`)
   already exceeds the cap, no adjustment can satisfy the rule, so the template's targets are kept
   instead of squeezing the runs to 0.1 km (documented as a limitation, Known Gaps 2).
6. **Zero-rate / zero-step warnings skip the model** (DR-50 A7). `maxWeeklyIncreasePct === 0` with a
   required rise, or `stepKm === 0` with a required rise, emit `volume_ramp_unreachable` **without**
   calling `volumeReadiness`, so its fail-closed guards can never fire on a plan this generator
   built. The model receives `avgWeeklyKm4w = max(profile.avgWeeklyKm4w, week-1 plannedKm)` (never
   `0`), `peakWeeklyKm`/`peakLongRunKm` from the built plan, `weeksAvailable = totalWeeks`, and a
   nominal 1 km/week step only when the template holds the long run (so its zero divisor is never
   `0`). Nothing is clamped on the model's behalf and its `RangeError` would propagate.
7. **`totalWeeks` when `available < weeks.min` is `available`** (REQ-F04-2's compressed rule
   overrides the clamp, else `clamp(available, min, max)`); a compressed plan keeps its taper
   (`taperWeeks = min(taperWeeks, totalWeeks)`), so a one-week plan is a one-week taper.
8. **Session id seed material** is `inputHash|weekNo|day|slot|0` (the trailing `ordinal` keeps the
   derivation total; `(weekNo, day, slot)` is unique by construction). The ULID time part is derived
   from the same material — no clock, no randomness, no crypto.
9. **`long_run_share_above_limit.weekNo` is the first week that carries the plan's peak long run**
   (where the share is measured), not the peak-volume week, which may be a test week with a shrunken
   long run.
10. **At most one session per week on the quality day** is achieved by dropping the template quality
    session when the week carries a test or the 5K TT (REQ-F04-9); several `tests[]` entries that
    resolve to the same week are all placed (each entry is a session), and the 14-session bound
    truncates deterministically (run sessions, then tests, then strength while `< 14`).
11. **Output order inside a week** is quality, long, tests (template order), strength (profile
    order); ids, `inputHash` and the whole document are byte-identical for identical inputs.
12. **`inputHash` is `fnv1a32:<8 hex>` over the canonical JSON of `{ templateId, profile, goal,
    vdotInfo, now }`**, hashing the UTF-16 code units (no `TextEncoder`, no crypto).
13. An unparseable `startKm` expression, an off-grammar `distanceKm` token, an unparseable pace
    label, a non-weekday `weekPattern` entry and a resolved pace outside `[1, 3600]` all fail closed
    with a `RangeError` naming the argument (REQ-F04-6 / REQ-F04-1's `typeof`-first style).

## Known Gaps

1. **QA-owned point-in-time pins are red by design (the DR-55 class; nothing was edited).** Measured
   with my delivered code in place:
   - `tests/phase-04/…` isolated runner: **603 pass / 16 fail (619)**, 23 files. The 16:
     `f01-barrel.test.ts` (runtime surface 6 → **7**), `f01-package-and-purity.test.ts`
     (exact `SRC_FILES` 10 → **12** both arms, `PRODUCTION_MODULES`/`COLOCATED_TEST_FILES`
     `+generate-plan{,.test}.ts`, and the `compressed_plan` literal arm),
     `f01-guard-bite.test.ts` (the baseline leg runs `tests/f01`, red until the `src` pin moves),
     `f02-barrel.test.ts` (runtime 6 → **7**, `index.test.ts` array), `f02-scope-boundary.test.ts`
     (flat set 10 → **12**, `ALLOWED_PRODUCTION_PATHS` +2), `f03-barrel.test.ts` (6 → **7**),
     `f03-purity.test.ts` (10 → **12**), `f03-scope-boundary.test.ts` (10 → **12** + allowed paths).
     All are exact-set point-in-time facts about `packages/planner/src`, i.e. DR-55 C conditions
     1-4 apply; no behavioural assertion is red.
   - `tests/f01/workspace-contract.test.mjs`: **77/78**, one `not ok` — the card's pre-authorized
     planner `src` `10 → 12` extension.
   - **New, and not in the card's QA-only enumeration:** the F01 purity scan's literal arm
     (`no module other than config.ts re-declares the frozen limit literals`) now matches
     `generate-plan.ts`. The card's Interface Contract *requires*
     `PlanWarningCode = 'compressed_plan' | …`, so the four code names must appear in a non-config
     module; `compressed_plan` occurs **4** times, all of them the warning code itself
     (the type union, the `WARNING_MESSAGES` key, the `code:` value and the `message` lookup).
     Scope the arm to "allowed only in the `PlanWarningCode` union and the warning-code usage of
     `generate-plan.ts`" under DR-55 C(1)-(4) — I did **not** touch the file.
2. **A test week whose fixed `distance_m` alone exceeds the cap cannot satisfy the +10 % rule.**
   No target adjustment can lower a fixed race distance, so the week keeps the template's targets
   rather than driving the runs to the 0.1 km floor; the week then rises by more than
   `maxWeeklyIncreasePct` with no share-flag justification. It is observable only with a template
   whose test distance is large relative to the current volume (the owner plan shrinks the week-17
   long run to 15.2 km and satisfies the rule exactly at the cap).
3. **A week with no quality/long session and no strength day yields zero sessions**, which fails
   closed through `planSchema` (a `ZodError`, not a `RangeError`) rather than a named-argument
   message. `parseTemplate` does not require every declared phase to own a session, so such a
   template is structurally valid; it is treated as a planner-side fail-closed bug by contract
   (REQ-F04-10), not as invalid input (REQ-F04-1).
4. `packages/planner/src/index.test.ts`'s exact runtime-surface assertion is updated 6 → **7**;
   `tests/phase-04/f01-…/f01-barrel.test.ts` and the `f02`/`f03` barrel pins carry the same fact
   and are QA's to extend.
5. Earlier-phase suites not re-run beyond `tests/f01` / `tests/f04`: nothing under
   `packages/shared`, `packages/fitness`, `apps/**`, root configs or the lockfile changed, so
   `tests/phase-02`, `tests/phase-03`, `tests/f02`, `f03`, `f05`…`f07` are untouched by this
   feature (QA re-measures them in the phase run).

## Safety-Critical Code To Review

- **The +10 % weekly rule (REQ-F04-5)** — `shrinkWeekToCap` is the guardrail that keeps a build week
  from overshooting the template's volume cap; review the shrink order (long run first, then
  quality), the 0.1 km floor, the "unshrinkable fixed distance keeps the template targets"
  fall-back (Known Gaps 2) and that the recovery-week return and the `allowLongRunShareAbove` flag
  are the only exemptions. Property/adversarial tests recommended: a seeded grid over
  `maxWeeklyIncreasePct` × `recoveryWeekFactor` × `recoveryWeekEvery` × `stepKm` asserting
  "consecutive non-recovery weeks rise by ≤ the cap unless the share flag or the recovery return
  applies".
- **`volumeReadiness` seeding (DR-50 A7 / `B-03-11`)** — the planner must never hand the fail-closed
  model `0`, a zero rate or a zero step. `avgWeeklyKm4w` is seeded with the week-1 volume, the zero
  rate/zero step cases short-circuit to the warning without a model call, and 500-case property
  coverage over `avgWeeklyKm4w ∈ [0, …]`, `longestRecentRunKm = 0`, `stepKm = 0` and
  `maxWeeklyIncreasePct = 0` is recommended (no `RangeError` may escape).
- **Fail-closed input validation (REQ-F04-1)** — `describeValue` is `typeof`-first (`B-03-06`), so a
  `Symbol`/`bigint`/`function` cast names the argument and value and never throws a `TypeError`;
  property tests over hostile casts and `NaN`/`Infinity` are recommended.
- **Determinism / purity (`REQ-F04-10`, `REQ-F04-12`)** — the whole plan is byte-identical on any
  host: the hash is in-house FNV-1a, ULIDs are seeded from it, and there is no clock, randomness,
  crypto, I/O, logging or ambient environment read. The modules pass the 18-pattern F01 purity table
  as raw text (module-level probe reproduced above); QA should extend the purity scan's file list to
  the two new files.
- **Untrusted template text** — `kind`, test `label` and pace labels reach `title`/`label` as data
  only (truncated to the schema bounds, control characters masked, no HTML, no evaluation); warning
  messages are fixed English with no interpolation.
- **`equivalentTime` / `trainingPaces` propagation (`B-03-03`)** — no clamp and no second bisection:
  a model `RangeError` (unreachable target, unphysical goal) propagates untouched, and a resolved
  pace outside `[1, 3600]` fails closed instead of being clamped.

## Rework 1 — F04 gate SEND BACK (DR-58), 2026-12-17

Scope executed exactly as the gate/card authorize: **R-01** (`D-04-F04-1` → AC-F04-4 / AC-F04-13)
and **R-02** (`D-04-F04-2` → AC-F04-3 / AC-F04-14) in one pass.

### Files Changed (rework 1)

- `packages/planner/src/generate-plan.ts` — R-01 + R-02 only.
  - **R-01.** `previousNonRecovery` now records the week's **delivered** distances
    (`DeliveredWeek` = `plannedTenths` + `templateDerivedTenths('long' | 'quality')`), and a recovery
    week receives them as `WeekRequest.recoveryBase`. New `allocateRecoveryDistances` computes the
    week's template-derived distance: base = the previous non-recovery week's delivered
    template-derived run distance (a fixed test/TT is excluded), target =
    `max(0.1, roundHalfUp(base × recoveryWeekFactor))`; each carried slot starts at
    `roundHalfUp(delivered × factor)` (0.1 km floor) and the residual is applied in 100 m steps to the
    week's last template session (the long run, falling back to the quality run at the floor), so the
    week's template-derived total **is** the rounded target and per-segment rounding cannot
    accumulate. `createRunSession` takes that resolved distance (`distanceTenths`) instead of
    re-scaling its own segment shape. A slot the previous week did not deliver is not re-introduced:
    the quality session still exists (AC-F04-2) and takes the floor when the residual needs it.
  - **R-02.** `shrinkWeekToCap` no longer keeps the template targets when the floor build still
    exceeds the cap: it always shrinks long run → quality in 0.1 km steps and **stops as soon as the
    week fits**; the floor build is delivered when every template-derived run session of the week
    sits exactly on the 0.1 km floor (`everyRunSessionAtFloor`). One class is retained (see
    Assumption R2-3): a template session whose **own fixed segments** keep it above the floor
    (`progress-4` beside a fixed 4 km finish ⇒ minimum 4.1 km) keeps the template targets, because
    the 0.1 km floor is unreachable there and the volume is template-authored.
  - Doc comments updated (`generatePlan` jsdoc, `shrinkWeekToCap`, `allocateRecoveryDistances`).
    **No** new export, file, signature or `PLANNER_LIMITS` key, **no** fifth warning code and **no**
    new import (`src` still exactly **12** files, runtime surface still exactly **7** names).
- `packages/planner/src/generate-plan.test.ts` — 10 new colocated tests (5 R-01, 5 R-02) plus the
  `stepKm = 0` test corrected for the amended behaviour; see "Tests Added".
- `docs/reports/phase-04/features/F04-generate-plan-dev-report.md` — this `## Rework 1` section.

Not touched: `packages/planner/src/index.ts`, `index.test.ts`, `config.ts`, `parse-template.ts`,
`packages/shared`, `packages/fitness`, `templates/**`, root configs, `pnpm-lock.yaml`, **everything
under `tests/**`**, PM docs, `.openidea/`, `.commandcode/taste/`. No git command was run.

### How To Run (rework 1)

```sh
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck                                  # 8 Done
pnpm test                                       # x4 NODE_ENV
pnpm format:check
pnpm build
npx vitest run --config vitest.config.ts packages/planner          # colocated, 359 tests
npx vitest run --config tests/phase-04/vitest.config.ts f04-generate-plan   # QA F04, 215 tests
npx vitest run --config tests/phase-04/vitest.config.ts                      # QA phase-04, 835 tests
```

### Tests Added (rework 1)

`packages/planner/src/generate-plan.test.ts` (+10 tests, 349 → **359** in `packages/planner`):

- **R-01 / AC-F04-13** — new `describe('generatePlan — recovery base and reconciliation (R-01,
  AC-F04-13)')` with local checkers `scalableKm`, `fixedTestKm`, `plannedKmOf`, `recoveryViolations`
  (the R-01 criterion: `|scalable(recovery) − scalable(P) × factor| ≤ 0.11`, the scalable part of a
  recovery week never above the recovered week, and `plannedKm` never above the recovered week when
  the recovery week carries no fixed test) and a seeded `mulberry32` PRNG:
  1. every recovery week of the default owner plan = `roundHalfUp(base × 0.7)` within **0.05 km**
     (one rounding step, stricter than QA's 0.11), the long run keeps
     `roundToTenth(long(P) × 0.7)`, the quality run keeps 4.2 km where P carries no test, and
     `plannedKm(recovery) ≤ plannedKm(P)`; the published pins stay (week 1 = 18.0, week 4 = 14.7,
     week-17 long 15.2);
  2. the `recoveryWeekEvery = 2` / `factor = 0.5` arm: week 2 = **6.5** km (long 6.4 + quality floor
     0.1) after the week-1 5K time trial, week 18 = **7.6** km after the half-marathon test week 17,
     byte-identical on a second run;
  3. phase boundary (`recoveryWeekEvery = 3`: week 15 is the first build week, P = week 14 base) and
     after a test week (week 18, P = test week 17) land exactly on `roundHalfUp(base × factor)`;
  4. eight fixtures (factors 0.5-0.8, cadences 1-5, stale/measured) with the criterion, the floor
     (every run session ≥ 0.1 km), `plannedKm` on the 0.1 km grid and `planSchema` validity;
  5. a 40-case deterministic sweep (factor × cadence × `maxWeeklyIncreasePct` × `stepKm`, half of the
     cases with a fixed half-marathon test in week 6) → 0 violations, 0 schema reds, 0 throws.
- **R-02 / AC-F04-14** — new `describe('generatePlan — fixed-test carve-out and shrink to the floor
  (R-02, AC-F04-14)')` with a dev-side `volumeRuleViolations` implementing (c1), (c2) and the shrink
  assertion (c3):
  1. the gate fixture (owner template + `tests = [{ week: 6, distance_m: 26_000 }]`, measured VDOT):
     week 6 = **26.1 km** (`≤ 26.2`), long run **0.1 km** at the floor (not the 18 km template
     target), `l-easy` session, 0.1 km grid, `(c1)` `26.1 − 26.0 ≤ 23.0 × 1.1 + 0.11`, `(c2)`
     `26.1 ≤ 23.0 × 1.1 + 26.0 + 0.11`, whole-plan checker `[]`, every warning inside the four
     contracted codes, `planSchema` ok;
  2. "stops as soon as the week fits": default plan week 17 = 36.3 km with the long run at 15.2 km
     (= the cap exactly, not driven to the floor);
  3. the retained class (build long `progress-4` + fixed 4 km finish, `stepKm = 0`): week 17 keeps
     13.0 km and still satisfies (c1)/(c2);
  4. bite control: a plan mutated back to "kept the template targets" (week 6 plannedKm 44.0, long
     18 km) is reported by (c3);
  5. bite control: a planner-caused overshoot (week 7 plannedKm 40) is reported by (c1) and (c2).
- Corrected (dev-owned, not weakened): `holds the start value when progression stepKm is 0 and
  reports the ramp` now scopes the "13 km everywhere" assertion to non-recovery weeks **without a
  fixed test** and pins the amended carve-out behaviour of week 17 (21.097 km test ⇒ long run at the
  0.1 km floor). It measured `Set{13, 0.1}` before the R-02 change, i.e. the old assertion encoded the
  removed fall-back.

**Bite evidence (measured, scratchpad copy — nothing under `tests/**` touched).** With the pre-rework
behaviour restored in `generate-plan.ts` (R-01 allocation disabled → the old per-segment scaling; the
old "the floor still exceeds the cap, so keep the template targets" fall-back re-inserted):
`Tests 7 failed | 352 passed (359)` — my four R-01 tests (incl. the default plan: `expected 14.8 to be
close to 14.7`), the sweep (`18 sweep violation(s)`), the R-02 26 km test (`expected 44 to be close to
26.1`) and the corrected `stepKm = 0` test. The file was then restored byte-identically
(`shasum e54a14f8184420496b6aee86a7a0910bddaf85cd`) and measures `359 passed (359)`.

### Commands Run (rework 1)

| Command | Result | Last output lines |
|---|---|---|
| `pnpm install --frozen-lockfile` | PASS (0) | `Lockfile is up to date, resolution step is skipped` / `Already up to date` / `Done in 489ms using pnpm v10.18.0` |
| `pnpm lint` | PASS (0) | `> eslint .` (no findings) |
| `pnpm typecheck` | PASS (0) | **8** `Done` lines (`apps/api`, `apps/web`, `packages/{shared,fitness,storage,planner,agent,coach-engine}`) |
| `pnpm test` (`NODE_ENV` unset) | PASS | `Test Files  61 passed (61)` / `Tests  1844 passed (1844)` |
| `pnpm test` (`NODE_ENV=development`) | PASS | `Test Files  61 passed (61)` / `Tests  1844 passed (1844)` |
| `pnpm test` (`NODE_ENV=test`) | PASS | `Test Files  61 passed (61)` / `Tests  1844 passed (1844)` |
| `pnpm test` (`NODE_ENV=production`) | PASS | `Test Files  61 passed (61)` / `Tests  1844 passed (1844)` |
| `pnpm format:check` | PASS (0) | `All matched files use Prettier code style!` |
| `pnpm build` | PASS — pinned baseline | `dist/index.html 0.57 kB` / `assets/index-By-q5NCC.css 7.22 kB` / `assets/index-CT6Zp-1k.js 348.14 kB │ gzip 108.18 kB` / `precache 7 entries (347.71 KiB)` / `Done` |
| `npx vitest run --config vitest.config.ts packages/planner` | PASS | `Test Files  6 passed (6)` / `Tests  359 passed (359)` (was 349; +10 added) |
| `npx vitest run --config tests/phase-04/vitest.config.ts f04-generate-plan` (**QA focused**) | **PASS — 0 red** | `Test Files  11 passed (11)` / `Tests  215 passed (215)` (was `2 failed / 9 passed`, `3 failed / 212 passed`) |
| `npx vitest run --config tests/phase-04/vitest.config.ts` (whole runner) | **PASS — 0 red** | `Test Files  34 passed (34)` / `Tests  835 passed (835)` (was `34 files / 835 tests — 832 pass / 3 fail`) |
| pre-rework behaviour, scratchpad re-run | 7 red (bite proof) | `Tests  7 failed | 352 passed (359)` (see "Bite evidence") |
| `git status --porcelain` | no new path from me | only `packages/planner/src/generate-plan{,.test}.ts` (untracked since F04) + this report; `.openidea/` and `.commandcode/taste/taste.md` pre-date F04 |

### Measured before → after (the two defects)

| Measurement | Before | After |
|---|---|---|
| `f04-volume-rule › 500 deterministic cases` violations | **277** (all recovery) | **0** |
| `f04-phase-recovery-taper › every=2 / factor=0.5`: week 2 recovery | 9.5 km vs 6.50 | **6.5 km** (long 6.4 + quality floor 0.1) |
| same: week 18 recovery (after the half test) | 10.6 km vs 7.60 | **7.6 km** (long 7.5 + floor 0.1) |
| `f04-volume-rule › 26 km test in week 6`: week 6 / long run | 44.0 km / 18.0 km | **26.1 km / 0.1 km** |
| default owner plan (all 30 weeks) | 18.0, 20.0, 21.0, 14.7, 23.0 … 36.3 (w17, long 15.2), 38.0, 37.0 | **byte-identical, every week** |
| recovery weeks of the default plan (4/8/12/16/20/24) | 14.7 / 17.5 / 20.3 / 23.1 / 25.2 / 25.2, longs 10.5/13.3/16.1/18.9/21.0/21.0, qualities 4.2 | **unchanged** |
| `stepKm = 0` + measured VDOT fixture (QA `f04-warnings`) | week 17 = 34.1 km, long 13.0 | **unchanged** |
| QA F04 suite | 3 red / 212 pass (215) | **215 / 215 green, zero test edits** |
| warning codes / messages | four codes, fixed messages | **unchanged** (no fifth code, `PLANNER_LIMITS` untouched) |

### Assumptions (rework 1)

- **R1-1 — the base is the previous non-recovery week's *delivered* per-slot distance, post-shrink.**
  `previousNonRecovery` records `templateDerivedTenths('long'|'quality')` from the sessions it
  actually built, so a long run the +10 % rule shrank propagates into the recovery week (the old code
  scaled P's *targets*, which ignored the shrink).
- **R1-2 — residual placement.** Each carried slot starts at `roundHalfUp(delivered × factor)` with
  the 0.1 km floor; the residual (100 m steps) goes to the long run (the week's last template
  session), spilling to the quality run once the long run is on the floor. Result: the week's
  template-derived total is **exactly** `max(0.1, roundHalfUp(base × factor))`, so the deviation from
  `base × factor` is ≤ **0.05 km** (one rounding step) wherever the floors do not bind — half of the
  card's 0.11 tolerance, and measured at 0.0 on the default plan and the every=2/3 arms.
- **R1-3 — a slot P did not deliver is not re-introduced** (card §2.3): the recovery week still
  carries one quality and one long session, but the quality session takes the floor (0.1 km) when the
  scaled base leaves no room (every=2 arm week 2: long 6.4 + quality 0.1 = 6.5).
- **R1-4 — the 0.1 km floors win over an unreachable target.** When the floors alone exceed
  `base × factor` (e.g. QA's `recoveryWeekFactor = 0.05` fixture, where the target is 0.1 km and two
  sessions cannot both be ≥ 0.1 km inside it), no run session goes below 0.1 km and the deviation is
  inherent; that fixture asserts only the floor, and it stays green. No QA fixture asserts the
  criterion in that regime.
- **R1-5 — a test that resolves into a recovery week** keeps its fixed `distance_m` and is excluded
  from both sides (REQ-F04-3 / card §2.2): the scalable part still equals `base × factor`, so
  `plannedKm(recovery)` can exceed `plannedKm(P)` in that case. No QA fixture places a test in a
  recovery week (measured: the grid has no `tests`, the owner test lands in week 17, and the 26 km
  fixture's week 6 is not a recovery week at `recoveryWeekEvery = 4`); the dev-side checker therefore
  measures the "never bigger" rule on the template-derived volume, plus `plannedKm` when the recovery
  week carries no fixed test (stricter than QA's checker in every fixture that exists).
- **R2-1 — shrink order, floor and the 0.1 km step are unchanged** (long run first, then quality);
  only the "floor still exceeds the cap ⇒ keep the template targets" fall-back is gone, and the loop
  still stops as soon as the week fits (pinned by default-plan week 17 = 36.3 km / long 15.2 km).
- **R2-2 — the carve-out still bounds the overshoot**: with the shrink at the floor, the remainder
  `plannedKm − fixedTestKm` and the total satisfy (c1)/(c2); a planner-caused overshoot is still a
  violation (bite control 5) and no fifth warning code was added (`B-04-09` stays with Phase 8 R01).
- **R2-3 — the retained class (flagged for PM/QA).** A session whose **own fixed segments** keep it
  above the 0.1 km floor (`progress-4` + a fixed 4 km finish ⇒ minimum 4.1 km) keeps the template
  targets when the floor build still exceeds the cap. Rationale and evidence: two gate clauses pull
  in opposite directions here — §3.3/§4.2 require the 26 km arm's week 6 = **26.1** km (delivered),
  while §2.8 ("every other week of … the QA fixtures unchanged") and §5.7 ("the whole F04 suite
  green") require the `stepKm = 0` fixture's week 17 to keep its 13.0 km long run. A *fully
  unconditional* floor build was measured too: that fixture's week 17 becomes 4.1 km
  (`Set{13000, 4100}`, 1 red of 835 — `f04-warnings:101`), which §2.8 forbids and which no
  authorized re-baseline covers. The delivered rule satisfies both measured requirements; AC-F04-14's
  letter ("all other run sessions sit at the 0.1 km floor") holds in the 26 km arm, the default plan
  and every sweep case, and is unreachable by construction in that one fixture. **If PM prefers the
  unconditional floor build instead, the change is one condition in `shrinkWeekToCap` — say so and it
  is a one-line rework, but `f04-warnings:101` then needs a PM-authorized QA re-baseline.**

### Known Gaps / Open Items (rework 1)

1. **No QA re-baseline was needed for any red to flip.** The three gate reds flip **unedited**
   (`f04-volume-rule › 500 deterministic cases`, and both recovery arms), and — measured after the
   fix — the *unedited* 26 km arm also reports `[]`: at 26.1 km the week's longest run is
   26.0/26.1 = 0.996 > 0.6, so QA's existing `longRunShareOf` exception covers it. QA's DR-58 §4
   amendment (c1)/(c2) + the shrink assertion + the two bite controls are still the gate's
   requirement and are **not** mine to edit; my dev-side checker and bite controls above show the
   amended form is satisfiable (and bites: `44.0` and a planner-caused `40.0` are both reported).
2. **`f04-warnings:101` is the one pin that constrains R-02** (see Assumption R2-3): it passes with
   the delivered rule and fails with an unconditional floor build. This is the only place where I had
   to choose between two gate clauses; it is flagged, not hidden.
3. `node --test tests/f01/*.test.mjs` / `tests/f04/*.test.mjs` were **not** re-measured in this pass
   (they are QA's standing-gate runs and no `tests/**`, shared/fitness package, manifest or lockfile
   changed); the same facts are covered by the phase-04 Vitest runner's F01 guard-bite/purity/barrel
   files, measured green above (**34 files / 835 tests**). A first `node --test` attempt exceeded my
   10-minute command budget and was abandoned rather than retried.
4. Earlier-phase suites (`tests/phase-02`, `tests/phase-03`, `tests/f02`, `f05`-`f07`) were not
   re-run beyond `pnpm test` (61 files / 1844 tests) — nothing outside `packages/planner/src` changed.

### Safety-Critical Code To Review (rework 1)

- **The +10 % guardrail (`shrinkWeekToCap`, REQ-F04-5)** — new shrink-to-floor behaviour, the
  retained class (R2-3), the (c1)/(c2) bounds and the "stop as soon as it fits" condition. Adversarial
  coverage added: the 26 km carve-out, the "fits exactly at the cap" pin, the retained class, and two
  bite controls. **Flag for QA**: the amended checker must still report a planner-caused remainder
  over the cap beside a fixed test (my control 5 measures exactly that).
- **The recovery-week rule (R-01 / AC-F04-13)** — the base, the fixed-test exclusion, the residual
  reconciliation and the floors. Property coverage: an 8-fixture sweep and a 40-case seeded grid, each
  asserting the criterion (stricter 0.05 km in the single-plan cases), the floor, the 0.1 km grid and
  `planSchema`. **Flag for QA**: the grid plus `recoveryViolations` is the acceptance instrument; the
  only regime where the criterion is arithmetically unreachable is the tiny-factor/floor case
  (Assumption R1-4).
- **Determinism/purity unchanged** — no clock, randomness, I/O, logging, new import or new export;
  the recovery path and the shrink both stay integer-tenths arithmetic, and byte identity is asserted
  on the `every=2` arm as well as in the existing default-plan test.
