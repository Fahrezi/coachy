# F03 Developer Report

## Task

F03 — readiness §6.1 and rules R15–R22 (`docs/reports/phase-08/features/F03-readiness-and-r15-r22.md`).

Delivered: `src/readiness.ts` (`computeReadiness`, green/amber/red with reason codes), the eight
rule modules `r15-pain-escalation.ts` … `r22-low-feel-streak.ts` (each `id` / `code` / plain-English
`why` / `evaluate`), the shared pure `rules/strength-helpers.ts`, 55 new colocated tests, and the
additive barrel export of `computeReadiness`. No UI/AI/network/logging, no config or shared edit,
no new dependency; only F03 Allowed Files were touched (`tests/**` and PM docs untouched).

## Files Added / Changed

- `packages/coach-engine/src/readiness.ts` (+ `readiness.test.ts`, 11 tests) — `computeReadiness`
  plus the review-projection helpers the rules share (`collectReadinessReviews`,
  `matchedSessionForReview`, `expectedRpeForReview`, `sorenessObservations`, `loadRatio`) and the
  frozen `REVIEW_SERIES_THRESHOLDS`.
- `packages/coach-engine/src/rules/strength-helpers.ts` (+ `.test.ts`, 7 tests) — DR-97 lower-body
  pattern, plate steps / rounding, the per-exercise session log in "consecutive" order,
  working-set checks, future strength target + phase, `isPeakOrTaper`, `trailingMatches`,
  `STRENGTH_THRESHOLDS`.
- `packages/coach-engine/src/rules/r15-pain-escalation.ts` (5 tests), `r16-challenge-pattern.ts`
  (5), `r17-skip-pattern.ts` (4), `r18-strength-progress.ts` (5), `r19-strength-add-set.ts` (4),
  `r20-strength-overreach.ts` (5), `r21-strength-to-run-conflict.ts` (5), `r22-low-feel-streak.ts`
  (3). Codes exactly: `pain_escalation`, `challenge_pattern`, `skip_pattern`, `strength_progress`,
  `strength_add_set`, `strength_overreach`, `strength_to_run_conflict`, `low_feel_streak`.
- `packages/coach-engine/src/index.ts` — one added line: `export { computeReadiness } from
  './readiness'` (the three readiness types were already in the type-only `./types` re-export).
  `index.test.ts` extended additively (runtime surface 6 → 7 names + identity test).
- This report.

## Behaviour / Assumptions

- **Pure & deterministic.** No clock (`context.now` only), host TZ, randomness, I/O or mutation;
  repeated calls deep-equal; malformed `now` throws `RangeError` (via `parseNow`).
- **Ordering key (DR-97):** session date, then record `id` (string compare); the same key is used
  for every "consecutive" series. Duplicate dates fall back to `id`; unsorted input is sorted
  inside. Deleted and future-dated records are ignored; malformed dates skip the record.
- **Readiness (§6.1, DR-97 §7).** Red arms first: derived `pain` in any run/strength review inside
  `painWindowDays` (7, inclusive both ends); `feltStrength <= lowFeel` with RPE ≥ expected +
  `lowFeelRunRpeDelta` in `lowFeelRunMinCount` (2) of the last `lowFeelRunWindow` (3) runs with
  values; next-day `legSoreness === soreRed` (3) on the last `soreRedConsecutive` (2) soreness
  observations. Amber arms otherwise: `niggle` in the last `niggleWindowDays` (7); `feltStrength <=
  lowFeel` on any of the last `lowFeelStreak` (2) rated reviews; any next-day soreness ≥ `soreAmberMin`
  (2) after strength; 7-day km ÷ (28-day km ÷ 4) > `loadRatioAmber` (1.3, zero chronic load
  disables the arm); `tank === 'empty'` on an easy run in the last `emptyTankWindowDays` (7).
  - Reason codes: red `pain_recent`, `low_feel_high_rpe`, `soreness_high`; amber `niggle_recent`,
    `low_feel_recent`, `soreness_after_strength`, `load_ratio_high`, `empty_tank_easy_run`.
    Reason order = the arm order above, so it is stable.
  - **Green carries `reasons: []`** (nothing triggered; the card's "otherwise" arm). Red returns
    only its red reasons; amber is evaluated only when no red arm fired.
  - Expected RPE: matched planned session first (`plannedSessionId`, then same-date non-strength
    session) → `/race|test|time_trial/` race 9, `classifySession` long 7 / quality 8 / easy 5;
    unmatched → default 6 (`ENGINE_CONFIG.expectedRpe`). Unmatched run reviews count as easy for the
    `tank` arm (same default as F02's `classifyActivity`).
  - Load day windows are exact: recent = `daysBetween(date, today)` in `[0, 7)`; chronic = `[7, 35)`.
    Soreness red/amber arms use the 4-week context as given (the spec states no window there).
  - The "last N" review windows only count reviews that actually carry the field (a skipped
    review's null `feltStrength`/`rpe` neither qualifies nor dilutes the run tail).
- **R15.** Alert only on a derived `pain` review (rest + qualified professional + `reduce_volume`
  or `swap_quality_for_easy` for the next session: `swap_quality_for_easy` when the next future run
  session is `quality`, else `reduce_volume` pct 10). Niggle-level triggers — same `area` in ≥ 2
  reviews within `REVIEW_CONFIG.pain.sameAreaDays` (14), or severity rising across 3 consecutive
  reviews in one area — give `warn` advice only, no draft. No pain window is applied (the spec's
  R15 trigger has none; the 7-day blocking is the F01 guardrail's job).
- **R16.** Counts challenge ids over the last `challenge.window` (6) run reviews, fires at
  `challenge.repeatCount` (3). Text = shared `challenges[id].label` + shared `.tip`; `tip === null`
  (`other`) emits nothing. Cooldown: `recentAdvice` entries with `ruleId: 'R16'` and the same `key`
  dated within `tipCooldownDays` (14, inclusive) suppress; when `recentAdvice` is absent nothing is
  suppressed (DR-97). No tip table of its own.
- **R17.** Run reviews with `completion` `skipped` or `shortened`, a `completionReason`, and a date in
  the last 28 days, grouped by reason; ≥ 3 gives one `info` advice per qualifying reason (label from
  the shared translation). `repeat_week` draft only when ≥ 2 of those sessions matched a planned
  `quality` or `long` session.
- **R18.** Per exercise (its own session series), trailing `repsInReserve >= rirProgressMin` (2),
  all working sets at planned reps (`plannedReps === null` cannot be confirmed → not qualifying),
  `form !== 'breaking_down'` on 2 consecutive sessions, readiness **green**, phase `base` or `build`.
  Draft `strength_increase_weight`: `+2.5 kg` upper / `+5 kg` lower (`plateStepKg`, `lowerBodyPlateStepKg`),
  params `{ exerciseId, increaseKg, plateStepKg, isLowerBody }` plus `currentWeightKg` and the
  plate-rounded `weightKg` when a positive weight was logged. Never in `peak`/`taper`.
- **R19.** `extraSetsPossible >= extraSetsMin` (2) and `repsInReserve >= rirAddSetMin` (3) on 2
  consecutive sessions, phase **base** only, readiness green, `sets.length < maxStrengthSets` (4).
  Draft `strength_add_set` `{ exerciseId, currentSets, sets: currentSets + 1, addSets: 1 }`.
- **R20.** Session signal = `repsInReserve === 0`, a working set below planned reps,
  `form === 'breaking_down'`, or `difficulty === 'harder'`. Triggered on 2 consecutive signals, or on
  a single `form === 'breaking_down'`. `strength_hold` `{ exerciseId, keepWeight: true }`, switching
  to `strength_reduce` `{ exerciseId, reducePct: 10 }` on the third consecutive occurrence and in
  `peak`/`taper` (never a hold there).
- **R21.** Lower-body strength review (DR-97 pattern) whose linked live follow-up has
  `legSoreness >= soreAmberMin` (2) and a planned `quality`/`long` session within 48 h (epoch-ms
  arithmetic, inclusive) → `warn` per incident. ≥ 2 incidents → `strength_move_earlier`
  `{ sessionId, daysEarlier, earliestWeekday: 'mon' }` for the earliest future strength session in
  the horizon, `daysEarlier` = days back to its week start; when it already sits on that first
  weekday, the "lighter version" arm is `strength_reduce` `{ reducePct: 5 }`.
- **R22.** `feltStrength <= lowFeel` (2) on the trailing 3 rated reviews of both kinds (`runReviews`
  `feltStrength`, `strength.reviews` `strengthFeel`) → `warn` + `extend_recovery`
  `{ factor: 0.7 }` on the next future week.
- **Strength target/phase gate.** The draft points at the earliest future planned strength session
  inside `ENGINE_CONFIG.horizonDays`; when none is in the horizon the week of the earliest future
  strength session is used (no session id), then the next future week, the current week and the last
  week — always with that week's phase, so a peak/taper gate cannot be skipped. No usable plan week →
  the rule emits nothing (fail closed).
- **R18/R19/R20 never increase load while readiness is not green**; R18/R19 require green explicitly.
- **Thresholds.** Everything that exists in `ENGINE_CONFIG` / shared `REVIEW_CONFIG` is read from there.
  The spec-silent numbers live once, frozen, in two documented objects (F02's `RULE_THRESHOLDS`
  precedent): `REVIEW_SERIES_THRESHOLDS` in `readiness.ts` (`severityRiseReviews` 3, `skipCount` 3,
  `skipWindowDays` 28, `missedKeySessions` 2, `lowFeelConsecutive` 3) and `STRENGTH_THRESHOLDS` in
  `strength-helpers.ts` (`consecutiveSessions` 2, `overreachThirdOccurrence` 3,
  `conflictOccurrencesForMove` 2).
- Advice/reason text is plain text, bounded (≤ 400 chars, via `rule-helpers` builders), labels come
  from the shared `REVIEW_TRANSLATION_EN`; no HTML, no free-text echo, no logging.

## Known Gap / PM-QA Action

1. **No `ENGINE_CONFIG` key for the lower-body pattern** (DR-97 §8 asks for a "configurable
   `ENGINE_CONFIG` pattern/allowlist"; F01's frozen config has none and `config.ts` is outside F03
   Allowed Files). The single editable copy is `LOWER_BODY_EXERCISE_PATTERN` in
   `rules/strength-helpers.ts`, matching DR-97's listed ids (squat, deadlift, rdl, lunge, leg, glute,
   hip, hamstring, quad, calf). Recommend adding the key in a later config pass.
2. **QA pins that now fail and are outside F03 Allowed Files** (my run of them, unchanged by me):
   - `tests/phase-08/f01-engine-foundation/f01-source-pins.test.mjs` — F01 flat `src` file set (11 →
     13 with `readiness{,.test}.ts`), rules-dir inventory, and "exports exactly the six F01 runtime
     names" (now seven).
   - `tests/phase-08/f02-r01-r14/f02-source-pins.test.mjs` — the same three arms (rules inventory,
     "leaves the F01 src file set untouched", barrel six-name pin).
   - `tests/f01/workspace-contract.test.mjs` — already pre-authorized for QA's additive extension
     (src file set + per-file import allowlist).
   F03's card names only the workspace-contract arm, so the two phase-08 source pins need a PM/QA
   ruling; nothing else in `tests/**` was touched.
3. **`pnpm format:check`** fails on 12 untracked QA-owned files in
   `tests/phase-08/f03-readiness-r15-r22/**` (authored in parallel). Every F03 file I own is
   Prettier-clean; QA owns the formatting of its directory (same as F02).

## Commands Run

| Command | Result | Evidence |
|---|---|---|
| `pnpm install --frozen-lockfile` | PASS | `Lockfile is up to date … Already up to date` |
| `pnpm lint` | PASS | clean (`eslint .`) |
| `pnpm typecheck` | PASS | **8 × `Done`** (api, agent, fitness, shared, storage, web, coach-engine, planner) |
| `pnpm vitest run --project packages/coach-engine` | PASS | 30 files, **156/156** (was 101; +55 F03 tests) |
| `npx vitest run --config tests/phase-08/vitest.config.ts f03-readiness` | PASS | QA F03 acceptance **12 files / 49 tests** (early QA build; one R15 expectation was folded in) |
| `node --test tests/phase-08/f03-readiness-r15-r22/f03-source-pins.test.mjs` | PASS | **17/17** |
| `env -u NODE_ENV pnpm test` | PASS | 141 files, **2762/2762** |
| `NODE_ENV=production pnpm test` | PASS | 141 files, **2762/2762** |
| `pnpm format:check` | Blocked outside scope | 12 QA-owned untracked files in `tests/phase-08/f03-readiness-r15-r22/**`; all F03 files formatted |
| `pnpm build` | PASS | `apps/web build: Done`, precache 8 entries (973.70 KiB) |
| `node --test tests/phase-08/f01-engine-foundation/f01-source-pins.test.mjs …/f02-…/f02-source-pins.test.mjs tests/f01/workspace-contract.test.mjs` | Expected failures | 6 arms pinning the pre-F03 `src` file set / six-name barrel — see "Known Gap" item 2 |
