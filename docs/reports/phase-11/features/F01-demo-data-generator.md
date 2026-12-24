# F01 — Deterministic demo-data generator (`packages/shared/src/demo`)

## Goal

One pure, seeded generator that builds the M1 demo dataset for the Appendix A demo profile — 12
weeks of review history (planned sessions, activities with pace/HR/laps, run and strength reviews,
next-day follow-ups, weekly reviews) covering every scenario the roadmap and the review spec name,
plus a 104-week (2-year) dataset for the F04 performance test. Used by the F02 button and by every
Phase 11 QA suite.

## Spec References

- `COACH_APP_ROADMAP.md` §"Phase 11 prompt (new)" (lines 41–49); §"M1 definition of done".
- `COACH_APP_REVIEW_SPEC.md` §"Phase 11 addition: Demo data" (lines 332–334) — the scenario list
  and "every rule fires at least once, nothing fires when it should not".
- `COACH_APP_CLINE_PLAYBOOK.md` Step 6 (`dev2` generator lane) and Step 8.
- `COACH_APP_BUILD_PLAN_V2.md` Appendix A (demo profile), Appendix B (weekly structure), Appendix D
  (strength templates).
- DR-130 (location, no dependency), DR-131 (contract defaults), DR-133 (pins).

## Requirements

- **REQ-F01-1 Layout.** New directory `packages/shared/src/demo/` with exactly
  `index.ts` (barrel), `prng.ts` (seeded PRNG), `generator.ts` and one colocated `*.test.ts` per
  module. Every file lives under `packages/shared/src/demo/**`; `packages/shared/src/index.ts`
  gains exactly one re-export line (`export * from './demo';`).
- **REQ-F01-2 Self-contained and pure.** No `@coach/*` import, no `node:*` import, no I/O, no
  `Date.now()`, no `new Date()`, no `Math.random()`, no `process`, no `crypto` (the F01 purity scan
  covers `packages/shared/src/**`). `zod` (already a shared dependency) and relative imports inside
  `packages/shared` are the only imports. The PRNG is a small documented seeded generator local to
  `prng.ts` (e.g. mulberry32) returning deterministic integers/floats.
- **REQ-F01-3 Determinism.** Same `{ seed, startDate, weeks }` → deep-equal `DemoData`, on every
  run and in every process (no host clock, no host timezone, no locale); a different `seed` →
  different records; the seeded byte source is the only randomness. `generateDemoData` never
  mutates its input and returns fresh objects on each call.
- **REQ-F01-4 Inputs.** `generateDemoData({ seed, startDate, weeks })` — `seed`: integer;
  `startDate`: `LocalDate` (`YYYY-MM-DD`), **Monday** of week 1; `weeks`: `12` (review dataset) or
  `104` (2-year dataset). Invalid input fails closed with a `RangeError` naming the argument
  (non-integer/negative seed, non-Monday or malformed `startDate`, `weeks` outside `{12, 104}`).
- **REQ-F01-5 Dataset shape (`DemoData`).** Exactly these keys: `profile`, `goal`, `settings`,
  `plan`, `activities`, `laps`, `strengthSessions`, `runReviews`, `strengthReviews`, `followUps`,
  `weeklyReviews`. **No `advice`, no `adjustments`, no `drafts`** — the app's own `evaluate` run
  produces advice and proposed adjustments from the loaded history.
  - `profile` = the Appendix A values verbatim (goal 42195 m / 14400 s / raceDate `2027-06-20`;
    one result 21097.5 m / 8542 s / `2026-08-23` / `allOut: true`; `longestRecentRunKm` 12;
    `avgWeeklyKm4w` 20; `runsPerWeek` 2; `runDays` `['sat','sun']`; `strengthDays`
    `['mon','wed','thu']`; `experienceMonths` 7; `injuryHistory` `'none'`).
  - `goal` = 42195 m / 14400 s / `2027-06-20`.
  - `settings` = `units: 'metric'`, `timezone: 'Asia/Jakarta'`, `defaultSessionTimes`
    `{ quality: '05:30', long: '05:00', strength: '18:00' }`, AI fields off/default; the record
    itself is ordinary `UserSettings` (no schema change).
  - `plan` = a `Plan` whose weeks are the generator's own weeks: Saturday quality, Sunday long run
    (Appendix B), Strength A/B/C on Mon/Wed/Thu, every 4th week a recovery week; week dates match
    `startDate`; `templateId` = the built-in template id, `version` 1, `inputHash` a deterministic
    string. Planned sessions are the ones the activities and reviews refer to.
- **REQ-F01-6 Scenario coverage — 12-week dataset.** Documented week-by-week in the module header
  and pinned by tests. Required scenarios (roadmap prompt + review-spec addition):
  1. **normal block** — two clean weeks: all planned sessions done, mid RPE, green readiness, no
     pain, no challenge, no skip;
  2. **missed long run** — one Sunday long run not executed (no activity, no review);
  3. **two low-strength high-RPE weeks** — `feltStrength` 1–2 with RPE 8–9 on the run reviews;
  4. **niggle then pain** — a left-calf niggle run review, then a later run review with a pain
     entry (area left calf, severity ≥ 4, "stopped the run"/equivalent `didWhat` value per
     `review/enums.ts`), followed by a follow-up;
  5. **recovery week** — a week at ~70 % of the previous week's volume (every 4th week);
  6. **heat-and-stomach challenge pattern** — `heat` + `stomach` challenges on ≥ 3 of the last 6
     run reviews (R16 cooldown/tip table from review spec §2.3);
  7. **skipped session with a reason pattern** — ≥ 2 planned sessions with a recorded skip reason
     (the skip-reason enum in the review schema);
  8. **strength RIR and extra sets** — sessions carrying per-exercise `repsInReserve`, `extraSets`
     and `form` such that R18 (progress), R19 (add set), R20 (overreach) and R21 (strength-to-run
     conflict) each have a reachable trigger in the dataset;
  9. **next-day soreness answers** — `followUps` and strength-review next-morning soreness present
     where the review spec offers them (R10 uses next-day soreness when present);
  10. **the R01–R14 triggers** the roadmap prompt names — a volume jump, a missed quality session,
      an easy run with high HR, a slow quality session, an easy run too fast, a high-RPE run, a
      strength conflict, a back-to-back pair, a stale-fitness date span, a long run at the fueling
      threshold — reached through the real thresholds in `packages/coach-engine/src/rules/*` and
      `REVIEW_CONFIG` (read them; never guess a threshold).
  A trigger that cannot be reached honestly is reported in the dev report, not forced.
- **REQ-F01-7 Every record validates.** `generateDemoData` validates each emitted record with its
  shared schema (`fitnessProfileSchema`, `goalSchema`, `userSettingsSchema`, `planSchema`,
  `activitySchema`, `activityLapSchema`, `strengthSessionSchema`, `runReviewSchema`,
  `strengthReviewSchema`, `nextDayFollowUpSchema`, `weeklyReviewSchema`) and throws a `RangeError`
  naming the record and field when one would be invalid (fail-closed, never a partial dataset).
  Free text is synthetic ASCII within each schema's cap, no control characters, no HTML.
- **REQ-F01-8 Deterministic ids and envelopes.** Ids via `createUlid(nowMs, randomBytes)` with a
  seeded byte source: canonical ULID, unique inside the dataset, identical for the same seed and
  input, different for a different seed. Every record carries the envelope the schema declares
  (`id`, `schemaVersion: RECORD_SCHEMA_VERSION`, `createdAt`, `updatedAt`, `deletedAt: null`);
  `createdAt`/`updatedAt` are derived from the record's own local date and fixed session time as
  ISO instants (`Z`), never from a clock.
- **REQ-F01-9 Review-data volume and realism.** 12 weeks: every planned run in the weeks that are
  not skipped/missed has one activity with distance, duration, average HR and `2–4` laps; every
  executed run has a `RunReview`; strength sessions have sets with weight/reps and a
  `StrengthReview`; `followUps` where the 72-hour follow-up window applies; a `WeeklyReview` for
  each completed week (the Sunday weekly review is optional and present in the demo data).
- **REQ-F01-10 2-year dataset (`weeks: 104`).** The same generator, no second fixture: ≥ 200
  activities, ≥ 200 run reviews, ≥ 140 strength sessions with reviews, 104 plan weeks. Deterministic
  and documented size (record count and JSON size in the dev report). Used by F04's 2-year render
  budget.
- **REQ-F01-11 Counts helper.** `demoDatasetCounts(data)` returns a plain
  `Record<'activities'|'laps'|'strengthSessions'|'runReviews'|'strengthReviews'|'followUps'|'weeklyReviews'|'planWeeks', number>`
  — the F02 status line and the QA assertions read it.
- **REQ-F01-12 Synthetic only.** No real health data, no names, no emails, no ids, no URL string
  (`https?://`, `//host`) anywhere in the demo modules (F02/F03 scan it), no AI/coach wording.

## Scope In

- `packages/shared/src/demo/{index,prng,generator}.ts` + colocated `*.test.ts`.
- `packages/shared/src/index.ts` (one additive re-export line), `packages/shared/src/index.test.ts`
  (the new names, additive).

## Scope Out

- No `advice`/`adjustments`/`drafts` records, no engine call, no `@coach/fitness` /
  `@coach/planner` / `@coach/coach-engine` import (impossible by layer and forbidden by the purity
  scan).
- No schema, config, threshold or rule change; no `REVIEW_CONFIG`/`ENGINE_CONFIG` edit.
- No manifest, `tsconfig.json`, exports-map, lockfile or dependency change (DR-130).
- No UI, no storage write, no network, no `apps/web` change.

## Interface Contract

```ts
// packages/shared/src/demo/index.ts
export { DEMO_SEED, DEMO_PROFILE, generateDemoData, demoDatasetCounts } from './…';
export type { DemoData, DemoDataCounts, GenerateDemoDataInput } from './generator';
```

Runtime surface added to the `@coach/shared` barrel: **exactly 4 names** — `DEMO_SEED`,
`DEMO_PROFILE`, `generateDemoData`, `demoDatasetCounts` (types are erased). `DemoData`,
`DemoDataCounts`, `GenerateDemoDataInput` as in the plan's §Interface Contracts.

## Allowed Files

- `packages/shared/src/demo/**`
- `packages/shared/src/index.ts`
- `packages/shared/src/index.test.ts`
- `docs/reports/phase-11/features/F01-demo-data-generator-dev-report.md`

## Acceptance Criteria

| Id | Criterion | Planned test |
|---|---|---|
| AC-F01-1 | The module set is exactly the six files under `packages/shared/src/demo/`; the barrel re-exports it | `tests/f01/workspace-contract.test.mjs` (exact `src` set 51 → 57, top-level `'demo'`, floor 57) + QA barrel pin |
| AC-F01-2 | Same input → deep-equal dataset; different seed → different dataset; no clock, no `Math.random` in the demo modules | F01 colocated Vitest ×2 + QA source scan + QA determinism test |
| AC-F01-3 | `weeks` 12 and 104 both yield the contracted shape with the contracted key set | QA shape test (exact key set, no `advice`/`adjustments`) |
| AC-F01-4 | Every record passes its shared schema; a would-be invalid record throws `RangeError` naming record and field | QA schema-validity test + colocated negative vectors |
| AC-F01-5 | Ids are canonical ULIDs, unique, stable for a seed and distinct across seeds | QA id test (`isUlid`, uniqueness, rerun equality) |
| AC-F01-6 | The 12-week dataset carries scenarios 1–10 (each asserted by a named marker: the missed long Sunday, the low-feel weeks, the niggle and the pain entry, the recovery week volume ratio, the heat+stomach reviews, the skipped sessions with reasons, the RIR/extra-set strength sessions, the follow-ups, the R01–R14 triggers) | QA scenario-marker suite (one test per scenario) |
| AC-F01-7 | Every R01–R22 trigger condition is reachable in the dataset (read from the rule modules and `REVIEW_CONFIG`, not guessed) — asserted in F03 against `evaluate` | F03 rule matrix (cross-feature); F01 asserts the dataset-level facts the rules read |
| AC-F01-8 | The 2-year dataset has ≥ 200 activities, ≥ 200 run reviews, ≥ 140 strength sessions, 104 plan weeks, and is deterministic | QA volume test + rerun equality |
| AC-F01-9 | No URL, no real identifier, no AI wording in the demo modules; `demoDatasetCounts` matches the actual array lengths | QA scan + counts test |
| AC-F01-10 | Invalid input (`seed` non-integer/negative, `startDate` not a Monday or malformed, `weeks` not 12/104) throws `RangeError` naming the argument | QA invalid-input vectors |
| AC-F01-11 | `@coach/shared` keeps the exact DR-14 dependency (`zod`), no manifest/tsconfig/lockfile change; `pnpm typecheck` **8** `Done` | `tests/f01`, `tests/f04/dependency-contract`, dev report command table |

## Required Test Coverage

- happy path (12-week and 104-week datasets); boundaries (`weeks` 12 / 104, week 1 / week 12,
  recovery-week ratio, volume thresholds); invalid input (each argument); failure modes
  (schema-invalid record → `RangeError`, nothing partially returned);
- determinism (two calls, two processes, seed change); purity scan (no clock, no `Math.random`,
  no I/O, no `@coach/*`, no `node:*`);
- security/untrusted text (all strings synthetic, within caps, no control characters, no HTML, no
  URL); privacy invariants (no real data, no identifiers, no emails, nothing leaves the module);
- no UI ⇒ no 375 px/offline test in this card (F02 covers them).

## Pins (pre-authorized in DR-133)

- `tests/f01/workspace-contract.test.mjs`: shared `src` exact set **51 → 57**, top-level
  `readdirSync` array `+ 'demo'`, floor **51 → 57** — exact, additive.
- `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts`: exact runtime surface
  **103 → 107** (`DEMO_SEED`, `DEMO_PROFILE`, `generateDemoData`, `demoDatasetCounts`), additive,
  plus the `it.each` entries for the four names.
- Anything else red in `tests/f01`, `tests/phase-02/**` or the purity/barrel pins: **QA stops and
  reports**; PM rules.

## Risks / Notes

- Threshold reading: the rules' own constants are the contract. If a roadmap scenario cannot reach
  a rule's trigger with realistic values, the dev report says which and why; the demo dataset is
  never distorted into nonsense to force a rule.
- The 2-year dataset is deliberately built by the same code path (no separate fixture) so the F04
  performance number measures the product, not a bespoke generator.
