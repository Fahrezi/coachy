# F02 Developer Report

## Task

F02 — rules R01–R14 (`docs/reports/phase-08/features/F02-rules-r01-r14.md`).

Delivered: 14 pure rule modules (`id`, `code`, plain-English `why`, `evaluate`) plus 42 colocated
rule tests (3 each: trigger / no-trigger / edge), shared pure `rule-helpers.ts` + 5 tests, and
deterministic non-mutating advice/draft output. No barrel, UI/storage/network/AI change.

## Files Added

- `packages/coach-engine/src/rules/rule-helpers.ts` (+ `.test.ts`, 5 tests) — pure civil-calendar
  dates (strict `now` with `Z`/`±HH:MM`, no host TZ/rollover), plan/activity/review matching, pace
  math, advice/draft builders and deterministic ordering.
- `packages/coach-engine/src/rules/r01-volume-jump.ts` … `r14-stale-fitness.ts` (+ `.test.ts`, 3
  tests each): R01 `volume_jump`, R02 `missed_quality`, R03 `missed_long`, R04 `easy_hr_high`,
  R05 `quality_too_slow`, R06 `easy_too_fast`, R07 `high_rpe`, R08 `pain`, R09 `fueling_reminder`,
  R10 `strength_conflict`, R11 `readiness_check`, R12 `easy_trend`, R13 `back_to_back`,
  R14 `stale_fitness`.
- This report. All edits stay inside F02 Allowed Files; `tests/**` and PM docs other than this
  report were not touched.

## Behaviour / Assumptions

- **Pure:** no mutating input writes, no clock/randomness/host TZ/I/O; same input → deep-equal
  output. Advice text is bounded plain text ≤ 400 chars, no HTML/free-text echo. Advice carries
  `why`, links `plannedSessionId`/`activityId` when known else `null`. Malformed `now` throws
  `RangeError` naming `now` and value; future-dated/deleted records are ignored.
- **R01:** trailing 7-day activity km > `1.10 ×` average planned km of the previous 4 non-recovery
  plan weeks; fewer than 4 non-recovery weeks or average 0 → no trigger; exactly 110% → no trigger;
  `reduce_volume` pct 10.
- **R02/R03:** missed planned quality/long session strictly in the past within 7 days, no matching
  activity (explicit `plannedSessionId` or same local date), not reviewed `skipped`; `repeat_week`
  targets the next future week (never skip forward). R03 params `{ scope: 'long', distanceKm }`
  use the previous planned long-run distance (fallback: the missed session distance).
- **R04 (DR-97 default):** requires `profile.maxHr`; ceiling = `restingHr` (default 60) +
  0.75 × (`maxHr - restingHr`). Last 2 easy runs both above ceiling → `warn`; 3 high-HR easy runs
  within 21 days also adds an `info` early-recovery-week advice; missing HR/maxHr → no trigger.
- **R05/R06:** R05 compares quality moving pace with the fastest non-null target, strict `> 15`
  s/km on the last 2 quality runs (`adjust_pace` `{ slowBySecondsPerKm: 10, weeks: 2 }`); R06 warns
  when easy/long pace is strictly faster than `fitness.paces.easyFast - 15` s/km.
- **R07:** RPE ≥ 9 once, or RPE ≥ 8 on 2 sessions within 5 days (inclusive); activity RPE
  preferred, linked run-review RPE used as fallback without double counting.
- **R08:** activity `painFlag` or derived/stored `pain` run review → `alert` + `reduce_volume`
  pct 10.
- **R09:** run ≥ 18 km → `info` fueling advice (latest qualifying run linked).
- **R10 (Review §6.2):** heavy leg strength = template A or a non-skipped lower-body exercise
  pattern; quality session 1–2 days after it, 48 h via epoch-ms arithmetic. A linked next-day
  follow-up overrides the assumption: `legSoreness ≥ 2` warns, `< 2` suppresses; no follow-up →
  the 48 h assumption applies.
- **R11 (DR-97 default):** race/test activity in the last 7 days when matched planned kind matches
  `/race|test|time_trial/i` or activity note / matched title has a race/test/time-trial marker.
  Recomputes VDOT (`vdotFromResult`), predicts goal time (`equivalentTime`) and labels via
  `feasibility` (`realistic → on_track`, `ambitious → borderline`, `unlikely → off_track`);
  advice-only. Computation failures fail closed (no advice).
- **R12:** easy runs in the recent 14 days vs the prior 14 days; reports pace trend (and average HR
  when available in both); missing data in either window → no advice.
- **R13:** Saturday quality activity slower than target by strict `> 10` s/km with a Sunday long
  session in the plan → `warn` about Sunday fatigue.
- **R14:** `confidence === 'stale'` or latest (non-future) race result date strictly more than
  56 days before `now` local date; exactly 56 days → no trigger.

## Known Gap / PM Action

`ENGINE_CONFIG` (F01-owned, not in F02 Allowed Files) exposes no per-rule thresholds for most
R01–R14 numbers (e.g. R04 0.75/60, R05 15, R06 15, R07 9/8/5, R09 18 km, R10 48 h, R12 14 days,
R13 10 s/km, R14 56 days). To stay inside Allowed Files, all rule numbers live once in the frozen
`RULE_THRESHOLDS` object in `rule-helpers.ts`, reading existing values from `ENGINE_CONFIG`
(`maxWeeklyIncreasePctDefault`, `weeklyLimitDays`, `adjustPaceDefaultWeeks`, `soreAmberMin`) where
they overlap; no magic thresholds sit inside rule files. Recommend F01/PM add these keys to
`ENGINE_CONFIG` in a later config pass (single edit point already isolated).

## Commands Run

| Command | Result | Evidence |
|---|---|---|
| `pnpm install --frozen-lockfile` | PASS | `Lockfile is up to date … Already up to date` |
| `pnpm vitest run --project packages/coach-engine` | PASS | 20 files, **90/90** tests (F01 43 + F02 47) |
| `pnpm typecheck` | PASS | **8 × `Done`** (api, agent, fitness, shared, storage, web, coach-engine, planner) |
| `env -u NODE_ENV pnpm test` | PASS | 131 files, **2696/2696** |
| `NODE_ENV=production pnpm test` | PASS | 131 files, **2696/2696** |
| `pnpm build` | PASS | `apps/web build: Done`, precache 8 entries (973.70 KiB) |
| `pnpm lint` | Blocked outside scope | 3 errors all in QA-owned `tests/phase-08/f02-r01-r14/**` (unused `expect`); `packages/coach-engine/src/rules` clean |
| `pnpm format:check` | Blocked outside scope | 6 unformatted QA-owned files in `tests/phase-08/f02-r01-r14/**`; all F02 rule files formatted |

Note: the QA acceptance suite was being authored in parallel (`tests/phase-08/f02-r01-r14/**`,
untracked); per F02 Allowed Files the developer did not edit or format it. Re-run root lint/format
after QA finishes that directory.

---

# Rework Round 1

## Scope

Gate `F02-rules-r01-r14-gate.md` (SEND BACK, rework loop 1 of one) / **DR-101**: close
`D-08-F02-1` (**R-01**) and `D-08-F02-2` (**R-02**). Both defects lived in the dev-owned
`packages/coach-engine/src/rules/rule-helpers.ts`; no REQ, AC, interface, cap or threshold moved,
no rule module, no `tests/**` file, no config/barrel file and no other package was edited.

Files touched (all inside the gate's rework Allowed Files):

- `packages/coach-engine/src/rules/rule-helpers.ts` — the two production fixes.
- `packages/coach-engine/src/rules/rule-helpers.test.ts` — classification matrix, activity
  classification and follow-up link tests (5 → 8 tests).
- `packages/coach-engine/src/rules/r02-missed-quality.test.ts`, `r04-easy-hr-high.test.ts`,
  `r05-quality-too-slow.test.ts`, `r06-easy-too-fast.test.ts`, `r10-strength-conflict.test.ts`,
  `r12-easy-trend.test.ts`, `r13-back-to-back.test.ts` — one new regression row each plus, for
  R10, the corrected follow-up fixture (r10 3 → 5 tests).
- This report.

## R-01 — kind-first session classifier (`D-08-F02-1`, REQ-F02-5/6/9, AC-F02-3/4)

`rule-helpers.ts` no longer tests `slot` before `kind`. New **exported** helper
`classifySession(session): 'strength' | 'long' | 'quality' | 'easy'` (helper only — the barrel is
untouched and has no new symbol) applies the exact DR-101 order over the trimmed, lower-cased
`kind`:

1. **strength** — `slot === 'strength'` or kind contains `strength` (never a run class);
2. **long** — kind contains `long`;
3. **quality** — `QUALITY_KIND_PATTERN` widened to
   `/(quality|tempo|threshold|interval|repetition|cruise|strides|race|test|time_trial)/i`;
4. **easy** — kind contains `easy`;
5. **fallback** (unrecognised kind label only) — slot `long` → long, slot `quality` → quality,
   else easy.

`isQualitySession` = classifier `'quality'`, `isLongSession` = classifier `'long'`.
`classifyActivity` maps a matched session to `'long' | 'quality' | 'easy'` and, for a matched
**strength** session (not a run class), falls through to the note-marker path (`race|test|time_trial`
marker in `activity.note` → `'quality'`, else `'easy'`); unmatched activities unchanged.

Required outcomes confirmed by tests: the built-in template's easy/strides run
(`{ slot: 'quality', kind: 'easy' }`, `q-base-strides`) is **easy**, never quality; `{quality,
'quality'}` stays quality; `{quality, 'race' | 'test' | 'time_trial'}` stays quality (R11's
`isRaceOrTestSession` untouched); `{long, 'long'}` stays long; `{strength, 'strength'}` is strength;
an unknown kind (`fartlek-ish`, `steady`, `off day`) falls back to its slot.

Follow-on effects now covered by colocated rows: R04/R06/R12 treat a matched kind-easy session as
easy (R04 warns on two high-HR easy runs, R06 warns on a fast easy run, R12 emits the trend info);
R02 stays silent on a missed kind-easy session in the quality slot; R05 does not count kind-easy
runs among the two consecutive quality runs; R13 stays silent on a Saturday kind-easy run (the
Sunday long session still exists, and the kind-quality case still warns); R10 does not treat a
kind-easy planned session as its conflict target; R03 (`isLongSession`) behaviour unchanged.

## R-02 — R10 follow-up linked through the planned session id (`D-08-F02-2`, REQ-F02-8, AC-F02-5)

`followUpsForStrengthSession(context, session)` now links a live strength review by:

- **link (a)** `session.plannedSessionId !== null && review.plannedSessionId ===
  session.plannedSessionId` (both name the same planned strength session, the real stored shape);
- **link (b)** fallback unchanged: `review.plannedSessionId === null` with the same local `date`
  and the same `template` as the logged session;
- the `review.plannedSessionId === session.id` clause is **removed** — the logged
  `StrengthSession.id` is never a review's `plannedSessionId`, and a review carrying it does not
  link.

Everything downstream is unchanged: follow-ups filtered to the linked review ids, sorted by date
then id, the latest follow-up's `legSoreness` decides (`>= 2` warns, `< 2` suppresses), and no
linked follow-up falls back to the 48 h assumption.

Fixture fix (`r10-strength-conflict.test.ts`): the logged session now carries the planned strength
session id (`plannedSessionId = sid(30)`) and `reviewFor(session)` stores that same planned id;
new negative row asserts a review whose `plannedSessionId` is the logged session's own `id` does
not link (the 48 h assumption warns even with a soreness-1 follow-up present).

## Colocated tests added (11 new rows)

- `rule-helpers.test.ts` (5 → 8): full classification matrix incl. `{slot: 'quality', kind: 'easy'}`,
  every quality label, the unknown-kind slot fallback, `isQualitySession`/`isLongSession` parity;
  `classifyActivity` per class + race/test note marker + matched-strength fall-through;
  `followUpsForStrengthSession` link (a) / fallback (b) / wrong-id negative / no-follow-up case.
- `r02` (3 → 4): missed kind-easy session in the quality slot is not `missed_quality`.
- `r04` (3 → 4): matched kind-easy sessions count as easy; kind-quality still excluded.
- `r05` (3 → 4): kind-easy runs excluded from the two consecutive quality runs.
- `r06` (3 → 4): matched kind-easy run triggers; kind-quality stays silent.
- `r10` (3 → 5): kind-easy planned session is not a conflict target; corrected follow-up fixture
  through the planned session id; wrong-id review does not link.
- `r12` (3 → 4): matched kind-easy sessions count as easy runs in both 14-day windows.
- `r13` (3 → 4): Saturday run matched to a kind-easy session is silent; kind-quality still warns.

Every pre-existing test kept its intent; only the wrong R10 fixture changed.

## Commands Run (rework round 1)

| Command | Result | Evidence |
|---|---|---|
| `npx vitest run --config tests/phase-08/vitest.config.ts f02-r01-r14` (before) | 4 files failed / 5 tests failed of 48 | baseline: the 5 gate-named reds (r04 triggers+edge, r06 triggers, r12 triggers, r10 soreness-1) |
| `npx vitest run --config tests/phase-08/vitest.config.ts f02-r01-r14` (after) | PASS | 15 files, **48/48** — all 5 reds flipped unedited |
| `npx vitest run --config tests/phase-08/vitest.config.ts` | PASS | **20 files / 98 tests** (F01 50 + F02 48) |
| `npx vitest run --project packages/coach-engine` | PASS | 20 files, **101/101** (was 90; +11 new rows) |
| `node --test tests/f01/*.test.mjs` | PASS | **79/79** (incl. workspace-contract 59/59; `src` tree still 11 flat files + 30 in `src/rules`) |
| `node --test tests/phase-08/f02-r01-r14/f02-source-pins.test.mjs` | PASS | **22/22** (purity, rule exports, threshold sourcing, barrel unchanged) |
| `pnpm install --frozen-lockfile` | PASS | `Lockfile is up to date … Already up to date` |
| `pnpm lint` | PASS | clean (`eslint .`) |
| `pnpm format:check` | PASS | `All matched files use Prettier code style!` |
| `pnpm typecheck` | PASS | **8 × `Done`** (api, agent, fitness, shared, storage, web, coach-engine, planner) |
| `env -u NODE_ENV pnpm test` | PASS | 131 files, **2707/2707** (was 2696; +11) |
| `NODE_ENV=production pnpm test` | PASS | 131 files, **2707/2707** |
| `pnpm build` | PASS | `apps/web build: Done`, precache 8 entries (973.70 KiB) |

Unchanged invariants: 30-file `src/rules` tree (no new file), coach-engine barrel untouched, no
rule module edited, no threshold moved, no `tests/**`, config, shared/planner/storage, app, db,
template or lockfile edit. No git write, no deploy, no secrets.

## Tests Added

14 rule files × 3 tests (trigger/no-trigger/edge) covering every pinned boundary: R01 110% and
recovery-week exclusion, R02/R03 7-day/future/skipped-match boundaries, R04 missing maxHr/HR and
3-week recovery advice, R05 15 s/km boundary, R06 exact `easyFast - 15`, R07 5-day pair boundary,
R08 pain alert + derived review pain, R09 18 km boundary, R10 48 h and follow-up soreness override,
R11 labels/freshness, R12 two 14-day windows, R13 > 10 s/km and Sunday long requirement, R14
8-week (56-day) boundary. Determinism and non-mutation are asserted inside each trigger test;
`rule-helpers.test.ts` covers `now` offset/local date, malformed dates, civil math and frozen
thresholds.
