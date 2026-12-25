# F01 — Deterministic demo-data generator — dev report

**Status:** implemented, all F01 checks green except two QA-owned files outside F01 Allowed Files (see
Commands / QA-owned notes). **No manifest, tsconfig, lockfile, schema, config, rule or dependency
change.**

## Files changed (F01 Allowed Files only)

- New `packages/shared/src/demo/` (exact six files):
  - `prng.ts` — local documented mulberry32 PRNG (`createPrng(seed)`): `nextUint32`, `nextFloat`,
    inclusive `nextInt`, `nextBoolean`, `pick`, `nextBytes`; pure integer arithmetic, no imports.
  - `generator.ts` — `DEMO_SEED` (`20261101`), frozen `DEMO_PROFILE`, `generateDemoData({ seed,
    startDate, weeks })`, `demoDatasetCounts(data)`; plus internal `assertDemoRecord` for the
    colocated negative vectors (not re-exported by the barrel).
  - `index.ts` — relative barrel: exactly the four runtime names + the three type-only names from
    `./generator`.
  - `prng.test.ts`, `generator.test.ts`, `index.test.ts` — colocated Vitest coverage.
- `packages/shared/src/index.ts` — exactly one additive line: `export * from './demo';`.
- `packages/shared/src/index.test.ts` — additive test naming the four runtime symbols and checking
  `demoDatasetCounts`.
- This dev report.

## Implementation notes / assumptions

- **Self-contained and pure:** relative imports inside `packages/shared` only (no `@coach/*`, no
  `node:*`, no I/O, no clock, no `Math.random`, no `Date`, no `Intl`, no `process`/`crypto`).
  `zod` is not imported by the demo modules themselves; record validation runs through the
  existing shared schemas, fail-closed with `RangeError` naming the record and field. Ids come from
  `createUlid(epochMs, seededBytes)`; input is never mutated and every call returns fresh objects.
- **Calendar/timestamps:** civil day arithmetic with no host timezone/clock. Envelope
  `createdAt`/`updatedAt`, activity `startTime` and `reviewedAt` are derived from the record's own
  local date plus the fixed default session time (`05:30` quality, `05:00` long, `18:00` strength;
  follow-ups `07:00`, weekly review `19:00`) as `Z` instants. `localDate` is authoritative.
- **Appendix A profile:** the listed values are verbatim. Two optional schema fields are added:
  `restingHr: 58`, `maxHr: 188` — required for R04 (`easyHrCeiling` returns `null` without
  `maxHr`, DR-97 §8), so the easy-HR trigger is reachable honestly. If PM/QA require the strictly
  minimal Appendix A key set, removing the pair makes R04 unreachable and must be reported, not
  forced.
- **12-week scenario layout** (also documented in the `generator.ts` module header; week 1 =
  `startDate` Monday):
  - W1–W2 clean normal block: all runs done, felt 4/mid RPE, no pain/challenges/skips, easy HR
    below the ceiling, easy pace inside range.
  - W3–W4: two low-strength high-RPE weeks (`feltStrength` 1–2, RPE 8–9 on every run review);
    W4 is recovery at exactly 70% of W3 planned km.
  - W5: left-calf niggle on the slow Saturday quality run (severity 3, tightness, changed form);
    Thursday strength conflict.
  - W6: second slow quality + 18 km fast Sunday long run (exact fueling threshold, easy-range
    fast limit exceeded); R01 volume jump reachable at the W6/W7 boundary and later Sundays.
  - W7: both runs missed (no activity, no review) — R02/R03 reachable W7–W8.
  - W8: recovery (70% of W7); 5K time trial stopped early with left-calf pain (severity 5, sharp,
    stopped, `painFlag`), R08/R11/R15 reachable; follow-ups follow; second Thursday conflict.
  - W9–W12: skipped/shortened sessions with reason `time` (W9 Sun skipped, W10 Sat shortened,
    W11 Sat skipped) for R17, hot easy/long runs with `heat_humidity` + `stomach` on 4 of the last
    6 run reviews (R16), Saturday quality planned within 48 h of Thursday strength with soreness 2
    (R10/R21), trailing low-feel streak (R22), back-squat overreach in W11–W12 (R20), and
    R18/R19 qualifying calf-raise sessions in W1 (base, green readiness; rules emit adjustments).
  - Weekly reviews 1–12 present; every strength session has sets/weight/reps and a review; every
    follow-up is linked to a strength review and dated the next morning.
- **104-week dataset:** same loop, no second fixture. Weeks 1–12 keep the scenario layout, weeks
  13–104 use the generic base/build progression with recovery every fourth week; every record is
  still schema-validated.
- **Synthetic only:** no advice/adjustments/drafts, no URL, email, HTML, control character or
  AI/coach wording in data or demo modules; free text is short printable ASCII.

## Dataset size (the dev report’s documented size for F01/F04)

At `DEMO_SEED`, `startDate: 2026-12-07`:

| weeks | activities | laps | strengthSessions | runReviews | strengthReviews | followUps | weeklyReviews | planWeeks | JSON bytes |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 12 | 20 | 62 | 36 | 22 | 36 | 36 | 12 | 12 | 207,634 |
| 104 | 204 | 623 | 312 | 206 | 312 | 312 | 104 | 104 | 1,815,134 |

Record counts are seed-independent; lap counts vary 2–4 per activity with the seed. The 104-week
set meets the thresholds (≥200 activities/run reviews, ≥140 strength sessions/reviews, 104 plan
weeks).

## Rule trigger reachability (read from rule modules / `REVIEW_CONFIG`, not guessed)

A local sweep of `evaluate` over every plan date (with the app’s 84-day activity/review and
28-day strength windows) produces every `R01`–`R22` at least once: R01 (W6/W11/final Sunday),
R02/R03 (W7–W8), R04 (final, last two easy runs above 155.5 bpm), R05/R13 (W5–W6 and W6/W8 slow
quality pairs), R06 (W6 long 415 s/km < easyFast−15), R07 (W11 Sunday RPE 9), R08/R15 (W8 pain +
earlier calf niggle), R09 (W6 18 km long), R10/R21 (Thursday C strength with follow-up soreness 2
and Saturday quality within 48 h), R11 (W8 time trial), R12 (easy runs in both 14-day windows),
R14 (result older than 56 days at final), R16 (heat+stomach 4/6), R17 (three `time` skips in 4
weeks), R18/R19 (base W1 calf-raise pair with RIR 3 / extra sets 2; emit as adjustment drafts),
R20 (W11–W12 overreach; draft from W12), R22 (trailing low-feel streak). R18/R19/R20 emit
adjustments only, matching the rules; every rule id is present in `advice ∪ adjustments`.

## Commands run

| Command | Result |
|---|---|
| `pnpm install --frozen-lockfile` | PASS — lockfile up to date, already up to date |
| `pnpm lint` | PASS — exit 0 |
| `pnpm typecheck` | PASS — **8 `Done`** (`apps/api`, `apps/web`, `packages/{agent,coach-engine,fitness,planner,shared,storage}`) |
| `pnpm test` (NODE_ENV unset) | PASS — **175 files / 3045 tests** (includes new demo/prng/barrel tests 38) |
| `NODE_ENV=production pnpm test` | PASS — **175 files / 3045 tests** |
| `pnpm format:check` | **FAIL** — only QA-owned `tests/phase-11/f01-demo-data-generator/f01-shape-schema.acceptance.test.ts` (Prettier warning). F01 paths (`packages/shared/src/demo`, `index.ts`, `index.test.ts`) pass `prettier --check`; `tests/**` is outside F01 Allowed Files and untouched. |
| `pnpm build` | PASS — web Vite build `✓ built in 2.55s`, PWA precache 8 entries / 1301.46 KiB, existing chunk-size warning only |

## QA-owned notes (not edited by F01)

- `tests/phase-11/f01-demo-data-generator` acceptance suites (Vitest) passed **49/49** when run with
  a local scratch alias config; the QA phase-11 config itself is not yet in the tree.
- `node --test` QA pin files currently fail two **guard-bite self-tests** (not F01 assertions):
  `f01-barrel-pins` rejects the existing semicolon-terminated `export * from './…';` lines via its
  statement grammar, and `f01-source-pins`’ guard-bite table misses its own planted `node:` import.
  The F01 target assertions in those files pass (flat six-file set, barrel surface, purity/import
  scan, synthetic-text scan, dependency/manifest pins).
- DR-133 pre-authorized QA pins in `tests/f01/workspace-contract.test.mjs` (shared `src` 51 → 57,
  `+ 'demo'`) and `tests/phase-02/…/barrel.test.ts` (103 → 107) remain QA-owned; no `tests/**` edit
  was made here.

## Post-gate hardening note (phase-11 M1, `strict: false` probe)

**Issue.** The Phase 04 environment-matrix probe (`tests/phase-04/f04-generate-plan/f04-environment-matrix.test.ts`)
compiles `packages/planner/src/generate-plan.ts` (and therefore `@coach/shared`) out of tree with
`strict: false`. `packages/shared/src/demo/generator.ts:359` failed with
`TS2339: Property 'error' does not exist on type '{ success: false; error } | { success: true; data }'`:
under `strict: false` the `success` boolean-literal discriminant does not narrow the union after the
early return, so `result.error` stayed inaccessible. Root `--strict` was unaffected.

**Fix (only `packages/shared/src/demo/generator.ts`, `assertDemoRecord`).** Replaced the discriminant
early return with `in` narrowing, which works under both compiler modes:

```ts
const result = schema.safeParse(value);
if ('error' in result) {
  // existing RangeError construction from result.error.issues[0]
}
return result.data;
```

No behavior, message text, error type (`RangeError`), exported signature (`SchemaLike<T>` unchanged),
schema, generated data or record shape changed; the colocated test was not modified.

**Verification (after the fix).**

| Command | Result |
|---|---|
| `pnpm typecheck` | PASS — **8 `Done`** |
| `pnpm vitest run packages/shared/src/demo` (×2) | PASS — 3 files / 31 tests both runs |
| `pnpm lint` | PASS — exit 0 |
| `pnpm format:check` | PASS — all matched files use Prettier code style |
| `npx vitest run --config tests/phase-04/vitest.config.ts f04-generate-plan/f04-environment-matrix.test.ts` | PASS — 2/2 (was 1 failed suite, `expected 2 to be +0`) |

No `tests/**`, other source, or config files were edited.
