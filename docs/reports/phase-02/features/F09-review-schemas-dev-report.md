# F09 Developer Report

## Task
F09 — Review schemas: `PainEntry`, `RunReview`, `StrengthExerciseReview`, `StrengthReview`,
`NextDayFollowUp`, `WeeklyReview`

## Files Changed
- `packages/shared/src/review/schemas.ts` (new, 351 lines) — the six Review §5 records:
  - `painEntrySchema` (`z.strictObject`): `area` (`bodyAreaSchema`), `side` (`painSideSchema`),
    `severity` (module-private `painSeveritySchema` = integer 0-10), `.optional()` `character`
    (`painCharacterSchema`) and `when` (`painWhenSchema`), `effect` (`painEffectSchema`). No
    refine, no envelope, six fields exactly. Module-private constant
    `MIN_PAIN_SEVERITY`/`MAX_PAIN_SEVERITY`; the same `painSeveritySchema` is reused for
    `jointDiscomfort.severity`.
  - `runReviewSchema` (refined `z.strictObject`): envelope + `plannedSessionId|activityId`
    (`ulidSchema.nullable()`), `sessionDate` (`localDateSchema`), `reviewedAt`
    (`isoDateTimeSchema`), `lateByHours` (number 0-8760), `feltStrength` (`feltStrengthSchema`
    or `null`), `rpe` (`rpeSchema` or `null`), `.optional()` `completion`
    (`completionValueSchema`) and `completionReason` (`completionReasonSchema`), `painLabel`,
    `pain` (≤ 3 `painEntrySchema`), `painLevel`, `.optional()` `legSoreness`, `challenges`
    (`challengeIdSchema`, ≤ 4, duplicate refine), `.optional()` `tank`/`sleepQuality`/`note`
    (`safeTextSchema(200)`).
  - `strengthExerciseReviewSchema` (refined `z.strictObject`): `exerciseId` (1-100),
    `.optional()` `skipped`/`skipReason` (`strengthSkipReasonSchema`), `sets` (F04
    `strengthSetSchema`, ≤ 20), `.optional()` `repsInReserve`/`extraSetsPossible`/`form`/
    `difficulty`, `.nullable().optional()` `jointDiscomfort` (module-private strict object
    `{ area: bodyAreaSchema, severity: painSeveritySchema }`).
  - `strengthReviewSchema` (refined `z.strictObject`): envelope + `plannedSessionId`, `date`,
    `template` (F04 `strengthTemplateSchema`), `exercises` (≤ 30), `strengthFeel`, `rpe`,
    `.optional()` `energyBefore` (`oneToFiveSchema`), `challenges`
    (`strengthChallengeIdSchema`, ≤ 4, duplicate refine), `painLabel`, `pain` (≤ 3),
    `painLevel`, `.optional()` `note`, `reviewedAt`, `lateByHours`.
  - `nextDayFollowUpSchema` (`z.strictObject`): envelope + `strengthReviewId`
    (`ulidSchema`), `date`, `legSoreness` (`legSorenessSchema`), `.optional()` `areas`
    (`nextDayAreaSchema`, ≤ 5, duplicate refine).
  - `weeklyReviewSchema` (`z.strictObject`): envelope + `weekNo` (integer 1-104), `energy`,
    `motivation` (`oneToFiveSchema`), `.optional()` `sleepAvg`, `stress` (`oneToFiveSchema`),
    `topChallenge` (`challengeIdSchema`), `note` (`safeTextSchema(200)`).
  - Cross-field rules as a `.superRefine` that still returns the same `ZodObject` (so `.shape`
    works, as in F04/F05): run review — (1) `feltStrength`/`rpe` non-null unless
    `completion === 'skipped'` (paths `feltStrength`, `rpe`), (2) `completion` present and
    `!== 'as_planned'` requires `completionReason` (path `completionReason`), (3)+(4) the two
    shared pain rules; strength exercise review — `repsInReserve`/`extraSetsPossible` require
    a `done: true` set (path `sets`), `skipped: true` requires `skipReason` (path
    `skipReason`); strength review — the same two shared pain rules.
  - The pain rules live in one module-private helper `painIssues({ painLabel, pain, painLevel })`
    returning `{ path, message }` pairs: label `niggle`/`pain` with `pain.length === 0` → path
    `pain`; `painLevel !== derivePainLevel(pain)` → path `painLevel` with the derived value in
    the message. `derivePainLevel` is imported from F08 and never re-implemented; the
    module-private `hasDuplicate(values)` backs the three duplicate refines.
  - No other runtime export: the module adds exactly the six contracted schema values to the
    barrel. The six inferred types (`PainEntry`, `RunReview`, `StrengthExerciseReview`,
    `StrengthReview`, `NextDayFollowUp`, `WeeklyReview`) are `z.infer` aliases and erased.
- `packages/shared/src/index.ts` — one added line, `export * from './review/schemas';` in the
  existing alphabetical order (between `./review/pain` and `./review/translation.en`). Barrel
  runtime surface 97 → **103**.
- `packages/shared/src/review/schemas.test.ts` (new, 1530 lines) — 97 colocated tests (detail
  below).
- `docs/reports/phase-02/features/F09-review-schemas-dev-report.md` (this file).

No other file was touched (`git status --short` shows only the three files above plus the
pre-existing `.commandcode/taste/taste.md` modification and `.openidea/`, neither read nor
edited). No dependency, lockfile, config, root script, `tests/**`, spec or PM-owned file
changed.

## How To Run
```sh
pnpm install --frozen-lockfile
pnpm vitest run packages/shared/src/review/schemas   # the F09 colocated suite (97)
pnpm vitest run packages/shared/src/review           # all colocated review tests (209)
pnpm lint
pnpm typecheck
pnpm test                                           # NODE_ENV unset/development/test/production
pnpm format:check
pnpm build
```

## Tests Added
`packages/shared/src/review/schemas.test.ts` (97 tests, colocated, no `node:` import — QA owns
the source scans).
- `painEntrySchema` (10): exact six-field shape; parse with and without the optional fields;
  all 13 `BODY_AREAS` and all 4 `PAIN_EFFECTS` accepted; severity 0/3/4/10 accepted;
  severity 11/-1/4.5/'4'/null/NaN rejected on `severity`; `area: 'elbow'`, unknown effect and a
  missing `effect` rejected; `character: null` and `when: null` rejected (optional, not
  nullable); extra key reported on the parent path; non-object input never throws;
  `PainEntry` assignable to `PainEntryLike` with `derivePainLevel` type-checking without a cast.
- `runReviewSchema` shape/happy path (6): exact 22-key shape; the minimal quick review
  (`plannedSessionId: null`, `activityId: null`, `feltStrength: 3`, `rpe: 6`, `painLabel: 'none'`,
  `pain: []`, `painLevel: 'none'`, `challenges: []`) parses and round-trips; the full review
  (completion + reason + one pain entry + leg soreness + tank + sleep + note) parses and
  round-trips; the skipped review (`feltStrength: null`, `rpe: null`, `completionReason: 'pain'`)
  parses; non-null `plannedSessionId`/`activityId` accepted; nested pain entry errors report
  `['pain','0','character']`.
- `runReviewSchema` required fields (6): rpe 1/10 and feltStrength 1/5 accepted; rpe 0/11/6.5/'6'
  rejected on `rpe`; feltStrength 0/6/3.5/'3' rejected on `feltStrength`; `null` values rejected
  without `completion` and with each of `as_planned`/`shortened`/`extended`/`stopped_early`;
  both null paths reported together with `skipped` in each message.
- `runReviewSchema` completion rules (4): every value accepted with a reason, `as_planned`
  accepted with and without; absent `completion` accepted; all four non-`as_planned` values
  without a reason rejected on `completionReason`; unknown completion and unknown reason
  rejected.
- `runReviewSchema` challenges (4): `[]` and 4 valid ids accepted; 5 rejected on `challenges`;
  duplicate rejected on `challenges` with "at most once"; unknown `'legs_heavy_2'` and a strength
  id `'grip'` rejected on `['challenges','0']`.
- `runReviewSchema` pain rules (9): 3 entries accepted / 4 rejected on `pain`; `niggle` and
  `pain` labels with `[]` rejected on `pain`; `none` + `[]` + `painLevel: 'none'` accepted;
  `painLevel` not the derived level rejected (severity 4 with `niggle`; a `none` label with one
  entry); severity 3 + `ache` + `none` accepted as `niggle`; `sharp`, `burning`, `slowed` and
  `stopped` each require `painLevel: 'pain'` (and pass with it); the derived level overrides the
  user label (`painLabel: 'niggle'`, derived `pain`); the `painLevel` message names the derived
  level.
- `runReviewSchema` note and other fields (12): 200-char note accepted, 201 and 500 rejected on
  `note`; control characters stripped with `\n`/`\t` kept; `<script>alert(1)</script>` accepted
  and returned unchanged; absent note accepted, `null`/number rejected; `legSoreness` 0/3
  accepted, 4/-1/1.5 rejected; `tank` and `sleepQuality` enums accepted/rejected; `lateByHours`
  0/8760/42.25 accepted (stored as given, never computed) and -1/8760.5 rejected; non-ULID
  `plannedSessionId`/`activityId`, `2026-02-30`, a `+07:00` `reviewedAt` rejected; broken
  envelope, `deletedAt: undefined`, a missing `deletedAt`, unknown key and an own `__proto__`
  key from parsed JSON rejected.
- `runReviewSchema` failure modes (2): `safeParse(null/undefined/42/'review'/[]/arr/true/fn)`
  fails without throwing; `safeParse({})`, `safeParse('{')`, `pain: 'none'` never throw.
- `strengthExerciseReviewSchema` (13): exact nine-field shape; full and skipped exercise
  round-trip; `repsInReserve` and `extraSetsPossible` each without a `done: true` set rejected
  on `sets`, with one completed set and with `sets: []` accepted; `repsInReserve` 0/4 and
  `extraSetsPossible` 0/3 accepted; `repsInReserve` 5 and `extraSetsPossible` 4 rejected on
  their own paths; `skipped: true` without `skipReason` rejected on `skipReason`; a lone
  `skipReason` accepted and an unknown one rejected; `jointDiscomfort` `null`, absent and
  `{ area: 'knee', severity: 5 }` accepted, severity 11 and `'elbow'` rejected on the nested
  paths, an extra key inside it reported on `['jointDiscomfort']`; 20 sets accepted / 21
  rejected; unknown `form`/`difficulty`, empty and 101-char `exerciseId`, extra key and
  non-object input rejected.
- `strengthReviewSchema` (13): exact 19-key shape; template A with two exercises and
  `energyBefore: 2` round-trips; all three templates accepted and absent `energyBefore`/`note`
  accepted; `template: 'D'` and `energyBefore` 0/6/2.5 rejected; `strengthFeel` 0/6 and `rpe`
  0/11 rejected; 4 strength challenges accepted, 5 / duplicate / a run id `'legs_heavy'`
  rejected; non-ULID `plannedSessionId`, `2026-13-01` and `lateByHours: -1` rejected;
  `painLabel: 'pain'` with `[]` and a non-derived `painLevel` rejected; 3 pain entries
  accepted / 4 rejected; 30 exercises accepted / 31 rejected and a nested broken exercise
  reported on `['exercises','0','skipReason']`; 500-char note, unknown key and bad `updatedAt`
  rejected; control characters stripped, HTML kept as text; non-object input rejected.
- `nextDayFollowUpSchema` (7): exact nine-field shape; `legSoreness: 2` with `['quads','calves']`
  round-trips; absent areas, `legSoreness` 0/3 and all five areas accepted; `legSoreness`
  4/-1/2.5 rejected; `'quad'` rejected on `['areas','0']`, six areas and duplicate areas
  rejected on `areas`; non-ULID `strengthReviewId`, bad date and extra key rejected; non-object
  input rejected.
- `weeklyReviewSchema` (10): exact 12-key shape; `weekNo: 12`, `energy: 3`, `motivation: 4`
  round-trips; `sleepAvg`/`stress`/`topChallenge`/`note` accepted present and absent;
  `weekNo` 1/104 accepted and 0/105/12.5 rejected; `energy`/`motivation` 1/5 accepted and 0/6
  rejected; `stress: 5.5` and `sleepAvg: 0` rejected; unknown `topChallenge` and a strength id
  rejected; 200-char note accepted / 500 rejected; control characters stripped, HTML kept as
  text, extra key rejected; non-object input rejected.
- error shape (2) and barrel (3): the stable refine paths (`feltStrength`, `rpe`,
  `completionReason`, `pain`, `painLevel`, `sets`) are pinned; a multiply-invalid review reports
  ≥ 6 issues each with a non-empty message; the six schemas are re-exported as the exact module
  bindings, the six type names are absent from the runtime surface, and a review validates
  through the barrel.

## Commands Run
| Command | Result | Last output lines |
|---|---|---|
| `pnpm install --frozen-lockfile` | PASS | `Scope: all 9 workspace projects` / `Lockfile is up to date, resolution step is skipped` / `Already up to date` / `Done in 502ms using pnpm v10.18.0` |
| `pnpm vitest run packages/shared/src/review/schemas` | PASS (97/97) | `✓ \|packages/shared\| src/review/schemas.test.ts (97 tests)` / `Test Files 1 passed (1)` / `Tests 97 passed (97)` |
| `pnpm vitest run packages/shared/src/review` | PASS (209/209) | `Test Files 6 passed (6)` / `Tests 209 passed (209)` (was 112) |
| `pnpm lint` | PASS (exit 0) | `> eslint .` — no findings |
| `pnpm typecheck` | PASS (8 `Done`, exit 0) | `packages/shared typecheck: Done` + `apps/api`, `apps/web`, `packages/agent`, `packages/coach-engine`, `packages/fitness`, `packages/planner`, `packages/storage` `Done` |
| `env -u NODE_ENV pnpm test` | PASS (46 files / 1090) | `Test Files 46 passed (46)` / `Tests 1090 passed (1090)` |
| `NODE_ENV=development pnpm test` | PASS | `Test Files 46 passed (46)` / `Tests 1090 passed (1090)` |
| `NODE_ENV=test pnpm test` | PASS | `Test Files 46 passed (46)` / `Tests 1090 passed (1090)` |
| `NODE_ENV=production pnpm test` | PASS | `Test Files 46 passed (46)` / `Tests 1090 passed (1090)` |
| `pnpm format:check` | PASS (exit 0) | `Checking formatting...` / `All matched files use Prettier code style!` |
| `pnpm build` | PASS, pinned baseline | `dist/assets/index-CT6Zp-1k.js 348.14 kB │ gzip: 108.18 kB` / `precache 7 entries (347.71 KiB)` / `apps/web build: Done` |

Baseline delta: F08 ended at 45 files / 993 tests; F09 adds 1 test file / 97 tests → **46 /
1090**.

Mutation controls (dev-side, safety-critical rules; `review/schemas.ts` restored to the exact
pre-mutation sha afterwards, `git status --short` unchanged):

| Mutant | Colocated suite result |
|---|---|
| M1 `painLevel !== derived` refine disabled | 5 failed / 92 passed (killed) |
| M2 label-needs-entries rule disabled | 3 failed / 94 passed (killed) |
| M3 skipped-nullable conditional dropped on `feltStrength` | 1 failed / 96 passed (killed) |
| M4 completed-set rule for `repsInReserve`/`extraSetsPossible` dropped | 2 failed / 95 passed (killed) |
| M5 duplicate-challenge refine disabled | 1 failed / 96 passed (killed) |
| M6 `MAX_PAIN_ENTRIES` 3 → 4 | 2 failed / 95 passed (killed) |
| M7 `skipped: true` requires `skipReason` dropped | 2 failed / 95 passed (killed) |

Informational (QA-owned suites, **not** edited by me — see Known Gaps):
| Command | Result | Last output lines |
|---|---|---|
| `node --test tests/f01/*.test.mjs` | 74/75 (1 expected red pin) | `not ok 5 - src contains only .ts files in the Phase 02 plan layout (… + F07 + F08 set, extended per feature)` — measured diff is exactly `+ 'review/schemas.test.ts'`, `+ 'review/schemas.ts'`; the `not ok 9 - REQ-F01-7 placeholder packages` suite line wraps the same single leaf failure |
| `pnpm vitest run --config tests/phase-02/vitest.config.ts f01-record-envelope-and-ulid` | 205/206 (1 expected red pin) | `FAIL f01-record-envelope-and-ulid/barrel.test.ts > AC-F01-10 — public barrel exports > exports exactly the contracted runtime surface (plus ULID_LENGTH), nothing extra`; measured diff exactly `+ "nextDayFollowUpSchema"`, `+ "painEntrySchema"`, `+ "runReviewSchema"`, `+ "strengthExerciseReviewSchema"`, `+ "strengthReviewSchema"`, `+ "weeklyReviewSchema"` (97 → 103) |
| `pnpm vitest run --config tests/phase-02/vitest.config.ts` | 1994/1995 | `Test Files 1 failed \| 38 passed (39)` — the same single barrel pin |
| `node --test tests/phase-02/f0*/*.test.mjs` | 185/186 | `not ok 22 - AC-F04-9 — single definitions across the package` → leaf subtest `neither module declares a second lap record or a StrengthReview record` (`tests/phase-02/f04-activity-and-strength-schemas/f04-source-scan.test.mjs:111-124`) — **card omission, see Known Gap 3** |
| `node --test tests/f04/*.test.mjs` | PASS 121/121 | `# tests 121` / `# pass 121` / `# fail 0` |

## Assumptions
- **The six inferred types are `z.infer` aliases, not written-out interfaces**, and the exported
  refined schemas keep the refined `ZodObject` type (so `.shape` still works) rather than an
  explicit `z.ZodType<X>` annotation — the F04/F05/F06 precedent in this package (`plan.ts`,
  `agent.ts`). A refined strict object is assignable to the contracted `z.ZodType<X>`, and the
  F06 gate recorded that durable type pins are QA's source-scan job (QA suites are outside every
  package `tsconfig`).
- **`feltStrength`/`rpe` are `nullable()` (required key, `null` allowed)** so a skipped review
  must send the `null`s explicitly (§2.1/DR-19); `undefined` or an absent key fails.
- **The two "presence" rules use `undefined` checks, not falsiness**: `completionReason` is
  required when `completion` is present and not `as_planned`; `skipReason` is required when
  `skipped === true`. A `skipReason` without `skipped: true` is **accepted** — unlike F04's
  `strengthExerciseSchema`, REQ-F09-4 states only the one direction, so I did not invent the
  reverse rule (it stays a possible later tightening with its own card line).
- **`completionReason` is accepted with `completion: 'as_planned'`** — §2.1 says the field is
  shown if not `as_planned`; nothing in the card forbids storing one, so no reverse rule.
- **`jointDiscomfort` `null`, absent and present are all accepted**, and its `severity` reuses
  the pain-severity schema (integer 0-10, Review §3.2).
- **`lateByHours` is stored as given** (0-8760): no 7-day-window check, no computation from a
  session end, no `Date.now()` (REQ-F09-8). `isLateReview`/`REVIEW_CONFIG` are not imported —
  only `derivePainLevel` is.
- **The duplicate refines are field-level `.refine`s**, so the issue path is the field itself
  (`challenges` / `areas`), matching AC-F09-4/AC-F09-11's "fails" without inventing per-index
  paths.
- **`weeklyReviewSchema.topChallenge` uses the run `challengeIdSchema`** (16 run ids), per
  REQ-F09-7 and DR-18; the 12 strength challenge ids are rejected there.
- **Import surface**: `zod`, `../primitives`, `../records`, `../text`, `../ulid`,
  `../domain/strength` (F04 `strengthSetSchema`, `strengthSkipReasonSchema`,
  `strengthTemplateSchema`) and `./enums`/`./pain` (F07/F08). One definition per enum, no
  repeated literal. No node builtin, no I/O, no `console.`, no clock, no randomness, no `any`,
  no TS suppression.
- **Test helper typing**: the colocated suite uses `import type { ZodSafeParseResult } from
  'zod'` with a generic `failures()`/`paths()` pair instead of a schema-typed helper, because
  zod 4's `ZodType` generics make a schema parameter awkward under `strict`.

## Known Gaps
1. **`tests/f01/workspace-contract.test.mjs` is red on its recursive exact `packages/shared/src`
   file-set pin (49 → 51).** Measured set after F09 (51 files, the card's stated number):
   ```
   src/date/local-date.test.ts, src/date/local-date.ts, src/date/week.test.ts, src/date/week.ts,
   src/domain/activity.test.ts, src/domain/activity.ts, src/domain/adjustment.test.ts,
   src/domain/adjustment.ts, src/domain/advice.test.ts, src/domain/advice.ts,
   src/domain/agent.test.ts, src/domain/agent.ts, src/domain/goal.test.ts, src/domain/goal.ts,
   src/domain/plan.test.ts, src/domain/plan.ts, src/domain/profile.test.ts, src/domain/profile.ts,
   src/domain/settings.test.ts, src/domain/settings.ts, src/domain/strength.test.ts,
   src/domain/strength.ts, src/domain/template.test.ts, src/domain/template.ts,
   src/index.test.ts, src/index.ts, src/primitives.test.ts, src/primitives.ts,
   src/records.test.ts, src/records.ts, src/review/config.test.ts, src/review/config.ts,
   src/review/enums.test.ts, src/review/enums.ts, src/review/late.test.ts, src/review/late.ts,
   src/review/pain.test.ts, src/review/pain.ts, src/review/schemas.test.ts, src/review/schemas.ts,
   src/review/translation.en.test.ts, src/review/translation.en.ts, src/text.test.ts,
   src/text.ts, src/ulid.test.ts, src/ulid.ts, src/units/barrel.test.ts,
   src/units/duration.test.ts, src/units/duration.ts, src/units/pace.test.ts,
   src/units/pace.ts
   ```
   The measured diff is exactly the two F09 files. QA-owned (named in the card) — I did not
   edit `tests/**` (DR-10 rule 1 / DR-14 item 5).
2. **`tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` is red on the exact
   runtime-surface pin (97 → 103).** Measured diff is exactly the six REQ-F09-9 schema values:
   `nextDayFollowUpSchema`, `painEntrySchema`, `runReviewSchema`,
   `strengthExerciseReviewSchema`, `strengthReviewSchema`, `weeklyReviewSchema`. The six type
   names are erased and absent. QA-owned (named in the card); not edited by me.
3. **`tests/phase-02/f04-activity-and-strength-schemas/f04-source-scan.test.mjs` is red and the
   F09 card does not name it (card omission, `D-01-F06-1` class → PM/QA).** The leaf assertion
   `neither module declares a second lap record or a StrengthReview record`
   (`:111-124`) runs `modulesMatching(/\bstrengthReview/i)` and `modulesMatching(/\bRunReview\b/)`
   over **every** non-test module in `packages/shared/src` and asserts `[]`; F09 legitimately
   creates both names in `review/schemas.ts` (REQ-F09-5/REQ-F09-2). Measured:
   `["review/schemas.ts"]`. The card's "QA-owned only" line names the two F01 pins and states
   "No `tests/f04/dependency-contract.test.mjs` action", but is silent on this F04 **Phase 02**
   source scan, so per DR-10 rule 1 / DR-14 item 5 I did **not** edit it. Suggested scoping-only
   adaptation for PM confirmation (stricter, not looser): keep the pattern list and the
   `deepStrictEqual(..., [])` shape, but scope the scan to the two F04 modules
   (`domain/activity.ts`, `domain/strength.ts`) — the assertion's own message says "the F04
   defines the logged session only" — plus a new positive pin that `review/schemas.ts` is the
   only module declaring `strengthReviewSchema`/`runReviewSchema` (the F09 ownership). No
   production change is needed either way. `tests/f04/*.test.mjs` stays 121/121.
4. **`painLevel` is never trusted from the user but is stored** (REQ-F09-2/3/5): a caller that
   edits `pain` on an existing review must recompute `painLevel` before saving, otherwise the
   parse fails — that is the intended §2.2 behaviour, not a gap; Phase 7B/8 must do the
   recompute (documented in the module header).
5. **No Dexie/IndexedDB, no draft state, no 7-day window, no "late" badge, no strength
   progression or pain escalation logic** — all out of scope per the card (Phase 5 / 7B / 7C /
   7D / 8).
6. `.commandcode/taste/taste.md` was already modified and `.openidea/` already untracked when I
   started; I did not read or edit either. No git/deploy/secret command was run.
7. My mutation controls are dev-side evidence only; QA owns the formal mutation set.

## Safety-Critical Code To Review
- `packages/shared/src/review/schemas.ts` — **the pain rules** (Review §2.2, §6.1, rule R15). The
  derived `painLevel` refine is the thing that stops a stored review from claiming `niggle`
  while its entries say `pain` (severity ≥ 4, `sharp`/`burning`, `slowed`/`stopped`), and the
  `niggle`/`pain`-needs-entries rule stops an empty pain block from being saved under a pain
  label (§2.2 "the form must not save"). Both are delegated to F08's `derivePainLevel` — the
  table has one definition and cannot drift. Adversarial coverage: the four escalating
  character/effect vectors, severity 3 vs 4, the derived-overrides-label case, a `none` label
  with entries, the 3-vs-4 entry bound, both null-path messages, and the 7 dev mutants above
  (M1/M2/M6 killed by the pain tests).
- **The skipped-session conditional** (DR-19): `feltStrength`/`rpe` may be `null` only when
  `completion === 'skipped'`. A wrong direction here would either block a legitimate skipped
  review or let a completed review through with no effort data — both feed readiness `red`
  (`feltStrength <= 2`) and rule R15. Coverage: each of the four non-skipped completion values
  plus the absent case rejected; the skipped review parses; mutant M3 killed.
- **`completionReason` requirement and the duplicate/max challenge rules** (Review §2.1, §2.3,
  rule R16): a missing reason loses the engine's context for a shortened/stopped session; a
  duplicated chip would double-count in the R16 repeat counter. Coverage: all four
  non-`as_planned` values without a reason, 4-vs-5 challenges, duplicate, unknown id, strength
  id in a run review; mutants M5 killed.
- **Strength effort rules**: `repsInReserve`/`extraSetsPossible` without a completed set would
  feed the Phase 8 weight/set progression from unlogged data; `skipped: true` without a
  `skipReason` would lose the §3.1 skip reason. Coverage: both fields with only open sets, with
  one done set, empty sets, 20-vs-21 sets, bounds 0/4/5 and 0/3/4, `skipReason` required/optional;
  mutants M4/M7 killed.
- **Untrusted free text**: every `note` goes through F01 `safeTextSchema(200)` — 200 accepted,
  201/500 rejected, C0/C1 control characters stripped while `\n`/`\t` survive, HTML markup kept
  verbatim as plain text (never escaped, parsed or executed here; the UI must render it as
  text). Pinned for `RunReview`, `StrengthReview` and `WeeklyReview`.
- **Purity**: no I/O, no network, no `console.`, no `Date.now()`, no `new Date()`, no randomness,
  no `any`, no TS suppression, no new dependency, no Dexie/IndexedDB import.
