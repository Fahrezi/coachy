# F07 Test Report — Review enums (versioned constants) + English translation file

## Scope

Phase 02 F07 (`docs/reports/phase-02/features/F07-review-enums-and-translation.md`):
REQ-F07-1 … REQ-F07-8, AC-F07-1 … AC-F07-9. QA wrote the acceptance suites from the card,
`COACH_APP_REVIEW_SPEC.md` §1.7 / §2.1-§2.3 / §3.2-§3.4 / §4 / §5, `docs/reports/phase-02/plan.md`
and DR-19 **before reading `packages/shared/src/review/enums.ts` and
`packages/shared/src/review/translation.en.ts`**; the implementation was read afterwards only to
hunt coverage gaps and build mutation controls. QA also performed the two authorized guard
adaptations (DR-14 item 3 / DR-24 A / DR-25 A / DR-26 A / DR-27 A / DR-28 A) to 43 files / 93
barrel symbols.

QA wrote no production code, changed no root config, ran no git/deploy/secret command, and did
not touch `.openidea/` or `.commandcode/taste/taste.md` (the latter carried a pre-existing
working-tree modification before QA started).

## Environment

- clean clone: **no** (working tree, branch `phase-02-shared-schemas`)
- macOS (Darwin), Node **v22.19.0**, pnpm **10.18.0**
- `pnpm install --frozen-lockfile`: `Lockfile is up to date, resolution step is skipped` /
  `Already up to date` / `Done in 490ms using pnpm v10.18.0`
- Files changed by QA (all QA-owned):
  - new `tests/phase-02/f07-review-enums-and-translation/{f07-fixtures.ts,
    enums.acceptance.test.ts, schemas.acceptance.test.ts, translation.acceptance.test.ts,
    f07-barrel.acceptance.test.ts, f07-property.test.ts, f07-source-scan.test.mjs}`
  - `tests/f01/workspace-contract.test.mjs` (recursive exact `src` pin 39 → 43, floor 39 → 43)
  - `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` (exact runtime-surface pin
    48 → 93 via `F07_EXPORTS`, the 45 REQ-F07 runtime symbols)
  - this report
- `git diff --numstat -- tests/`: `tests/f01/workspace-contract.test.mjs` **+16/−3**,
  `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` **+60/−0**. No assertion was
  deleted, skipped, focused or loosened (the three removed lines are the superseded F06 test-title
  line and the two floor lines, each replaced by the stricter F07 equivalent); test counts are
  unchanged in both files (`tests/f01` 75 tests, barrel suite 15 tests).

## QA Acceptance Suites Added

| File | Tests | Covers |
|---|---|---|
| `enums.acceptance.test.ts` | 23 | REQ-F07-1/AC-F07-1: `REVIEW_ENUMS_SCHEMA_VERSION === 1`; exact list equality (order + values) for `FELT_STRENGTH_VALUES`/`FELT_STRENGTH_IDS`, the six `RPE_DESCRIPTORS` ranges (cover 1-10 exactly once, non-overlapping), 13 `BODY_AREAS`, `PAIN_SIDES`/`PAIN_CHARACTERS`/`PAIN_WHEN`/`PAIN_EFFECTS`/`PAIN_LABELS`, 5 `COMPLETION_VALUES`, 10 `COMPLETION_REASONS`, 16 `CHALLENGE_IDS` (first `legs_heavy`, last `other`), 12 `STRENGTH_CHALLENGE_IDS` (first `low_energy`, last `other`), `TANK_VALUES`, `LEG_SORENESS_VALUES`, `STRENGTH_FORM_VALUES`, `STRENGTH_DIFFICULTY_VALUES`, 5 `NEXT_DAY_AREAS`, `REPS_IN_RESERVE_VALUES`, `EXTRA_SETS_POSSIBLE_VALUES`; no duplicates in any list. REQ-F07-3/AC-F07-3: `describeRpe` for 1-10 against an independent descriptor oracle, out-of-range (`0`, `11`, `-1`, `100`, `MAX_SAFE_INTEGER`), non-integers/fractions/`NaN`/`±Infinity`, non-number garbage never throws and returns `null`. REQ-F07-4/AC-F07-6: `REVIEW_ENUMS.schemaVersion === 1`, exact 20 keys, `Object.isFrozen`, frozen assignment attempt leaves it unchanged, every list identical by reference to the top-level export, `feltStrength` is one of the two exported felt-strength lists. Module surface exactly the 44 contracted values; no `strengthTemplateSchema`/`strengthSkipReasonSchema` |
| `schemas.acceptance.test.ts` | 71 | REQ-F07-2/AC-F07-4: for all 14 string-enum schemas — every listed id accepted unchanged, ids from other enums rejected, unknown/cased/padded/empty/non-string rejected; for all 7 numeric schemas (`oneToFiveSchema`, `feltStrengthSchema`, `sleepQualitySchema`, `rpeSchema`, `legSorenessSchema`, `repsInReserveSchema`, `extraSetsPossibleSchema`) — every integer in range accepted unchanged, min−1/max+1/fractions/`NaN`/`±Infinity`/numeric strings/padded strings/`null`/`undefined`/booleans/objects/arrays rejected, hostile values (Symbol, function, valueOf/toString object, Map) never throw; card vectors (`challengeIdSchema.parse('unknown')` throws, `bodyAreaSchema.parse('knee')` passes, `feltStrengthSchema.parse('3')` throws, `legSorenessSchema.parse(4)` throws, `rpeSchema.parse(0)`/`(11)` throw, `challengeIdSchema.safeParse(undefined)` returns failure without throwing); `feltStrengthSchema`/`sleepQualitySchema` are the `oneToFiveSchema` object (one definition) and share its verdicts on 13 vectors; every rejection carries a path array and non-empty message |
| `translation.acceptance.test.ts` | 19 | REQ-F07-5/AC-F07-5: `schemaVersion === 1`, `locale === 'en'`, exact 19 top-level keys (the 17 contracted maps); every map's `Object.keys().sort()` equals its enum ids (incl. `legSoreness` = `'0'..'3'`), no extra/missing key; every label non-empty and trimmed; every challenge has `{ label, tip }`, 15 non-empty tips, `other.tip === null`; `strengthChallenges` values are plain strings (no tip object). AC-F07-2: all 16 §2.3 labels and tips compared verbatim against the spec table, `other === { label: 'Other (use the note)', tip: null }`, 15 tips distinct; spec-printed labels verbatim (`Very weak`…`Very strong`, `very easy`…`maximal`, `None`/`Mild`/`Moderate`/`Heavy`, `No`/`A little`/`Plenty`, `No pain`/`Slight niggle`/`Pain`). AC-F07-8: every label/tip has no `<`/`>`, no C0/C1 control character, 1-200 characters; script-tag probe is not a challenge key; no own `__proto__`, plain object prototypes |
| `f07-barrel.acceptance.test.ts` | 49 | REQ-F07-8/AC-F07-9: all 45 runtime symbols re-exported as defined values, each module's runtime surface exact (44 in `enums.ts`, 1 in `translation.en.ts`), identity preserved for all 45 bindings, validation/lookup parity through the barrel (`challengeIdSchema`, `bodyAreaSchema`, `feltStrengthSchema`, `rpeSchema`, `oneToFiveSchema`, `describeRpe`, frozen `REVIEW_ENUMS`, `REVIEW_TRANSLATION_EN.challenges.legs_heavy`/`other.tip`), F01-F06 barrel surface still reachable |
| `f07-property.test.ts` | 3 | Seeded `mulberry32`: **10,000** `describeRpe` inputs against the §2.1 oracle (ints, hundredths, out-of-range, `NaN`/`±Infinity`, numeric strings, garbage); **10,000** seeded arbitrary values across the 14 enum schemas against an accept/reject oracle and no throw; **10,000** seeded integers across the 7 numeric schemas against the inclusive-range oracle |
| `f07-source-scan.test.mjs` | 23 | AC-F07-7/REQ-F07-6: `enums.ts` declares exactly the 44 contracted runtime values; no string literal equals a spec label/tip; no string literal in `enums.ts` contains a space (no English sentence); raw source (comments included) quotes no challenge label/tip or multi-word spec label; no `'A'|'B'|'C'` array/union literal, no `no_equipment`, no `strengthTemplateSchema`/`strengthSkipReasonSchema` (nor in comments); the A/B/C literal still only in `domain/strength.ts`; `oneToFiveSchema` defined once and referenced by `feltStrengthSchema`/`sleepQualitySchema`; contracted type aliases declared (`ChallengeId`, `FeltStrengthId`, `RpeDescriptorId`, `BodyArea`, `PainSide`, `PainCharacter`, `PainWhen`, `PainEffect`, `PainLabel`, `CompletionValue`, `CompletionReason`, `StrengthChallengeId`, `StrengthForm`, `StrengthDifficulty`, `NextDayArea`, and `TankValue`/`TankId`); DR-17 forbiddens (no `z.object`/`passthrough`/`strip`/`loose`/`catchall`/`zod/mini`/`z.coerce`/`.transform`/`.default`/`any`/suppressions); purity (no `console.`, `fetch(`, XHR/WS/beacon, storage APIs, filesystem, `process`, `navigator`, `Date.now`, `new Date()`, `Math.random`, `crypto`, timers, `eval`/`Function`/`require`/dynamic import); imports only `zod`/relative; translation module has no HTML sink (`dangerouslySetInnerHTML`/`innerHTML`/`document.write`, no tag in strings) and imports nothing from the barrel or another package; barrel re-exports `./review/enums` + `./review/translation.en` with no import/default; colocated test files exist and contain no skip/only/todo |

**F07 total: 188 QA tests** (165 Vitest + 23 `node --test`), all deterministic (fixed literals,
`mulberry32` seeds `0x00f07001`…`0x00f07003`, no clock, no network, no repo writes); none is
skipped, focused or todo.

## Acceptance Evidence

| Criterion | Test or command | Result | Evidence |
|---|---|---|---|
| AC-F07-1 | `enums.acceptance.test.ts` "REQ-F07-1 / AC-F07-1 — exact enum ids, order and values" (12 tests) + mutants M01/M02 | PASS | `REVIEW_ENUMS_SCHEMA_VERSION === 1`; `CHALLENGE_IDS` equals the 16 §2.3 ids in table order (`legs_heavy` … `other`); `STRENGTH_CHALLENGE_IDS` the 12 §3.3 ids (`low_energy` … `other`); `BODY_AREAS` the 13 §2.2 ids in order; `COMPLETION_VALUES` 5 / `COMPLETION_REASONS` 10 / `NEXT_DAY_AREAS` 5 / `TANK_VALUES` / `LEG_SORENESS_VALUES` / `STRENGTH_FORM_VALUES` / `STRENGTH_DIFFICULTY_VALUES` / `REPS_IN_RESERVE_VALUES` / `EXTRA_SETS_POSSIBLE_VALUES` / `FELT_STRENGTH_*` / `RPE_DESCRIPTORS` exact; 21 constants present; zero duplicates in any list |
| AC-F07-2 | `translation.acceptance.test.ts` "AC-F07-2 — §2.3 challenge labels and tips are verbatim" (3 tests) + "spec-printed §2.1/§2.2 labels are verbatim" (5 tests) + mutants M10/M11 | PASS | all 16 labels and 15 tips equal the §2.3 table cell-for-cell (ASCII apostrophe in `Couldn't` verified); `other` is exactly `{ label: 'Other (use the note)', tip: null }`; 15 tips distinct; `strengthChallenges` are 12 plain label strings (no tip field); felt-strength/RPE/leg-soreness/tank/pain labels verbatim |
| AC-F07-3 | `enums.acceptance.test.ts` "REQ-F07-3 / AC-F07-3 — describeRpe boundary table" (5 tests) + property (10,000 cases) + mutants M03/M04 | PASS | 1-2 → `very_easy`, 3-4 → `easy`, 5-6 → `moderate`, 7-8 → `hard`, 9 → `very_hard`, 10 → `maximal`; `0`, `11`, `-1`, `100`, `1e6`, `5.5`, `1.5`, `0.5`, `9.999`, `NaN`, `±Infinity` → `null`; non-number garbage (`undefined`, `null`, `'5'`, `[]`, `{}`, `{valueOf: () => 5}`, function) returns `null` without throwing; every integer 1-10 covered exactly once by the table |
| AC-F07-4 | `schemas.acceptance.test.ts` (71 tests) + property (2 × 10,000 cases) + mutants M05/M06/M07 | PASS | 14 enum schemas accept exactly their ids and return them unchanged; foreign ids, unknown/cased/padded/empty strings, all wrong types and numeric strings rejected; 7 numeric schemas accept only the inclusive integers (`oneToFive` 1-5, `feltStrength` 1-5, `sleepQuality` 1-5, `rpe` 1-10, `legSoreness` 0-3, `repsInReserve` 0-4, `extraSetsPossible` 0-3); `challengeIdSchema.parse('unknown')` throws, `bodyAreaSchema.parse('knee') === 'knee'`, `feltStrengthSchema.parse('3')` throws, `legSorenessSchema.parse(4)` throws, `rpeSchema.parse(0)`/`(11)` throw; `challengeIdSchema.safeParse(undefined)` returns `{ success: false }` without throwing; `feltStrengthSchema === oneToFiveSchema === sleepQualitySchema`; every rejection carries a path array and non-empty message |
| AC-F07-5 | `translation.acceptance.test.ts` "exhaustive, exact translation coverage" (5 tests) + mutants M12/M18 | PASS | each of the 17 maps' `Object.keys().sort()` equals its enum ids (0 missing, 0 extra); `challenges` keys = 16 ids, `strengthChallenges` = 12 ids, `legSoreness` = `['0','1','2','3']`; every label is a non-empty trimmed string; every challenge has `{label, tip}`, 15 non-empty tips, `other.tip === null`; `schemaVersion === 1`, `locale === 'en'`, exact 19 top-level keys |
| AC-F07-6 | `enums.acceptance.test.ts` "REQ-F07-4 / AC-F07-6 — versioned frozen REVIEW_ENUMS bundle" (4 tests), `translation.acceptance.test.ts` top-level test + mutants M08/M09 | PASS | `REVIEW_ENUMS.schemaVersion === 1` and `REVIEW_TRANSLATION_EN.schemaVersion === 1`; `REVIEW_ENUMS` has exactly the 20 contracted keys and `Object.isFrozen` is `true`; assignment/add-key attempts leave it unchanged (schemaVersion still 1, same key set); every list in the bundle is identical by reference to the top-level export |
| AC-F07-7 | `f07-source-scan.test.mjs` "AC-F07-7 / REQ-F07-6 — no English label or tip text in enums.ts" (6 tests) + mutants M15/M16 | PASS | `enums.ts` declares exactly the 44 contracted runtime values; no string literal equals any spec label/tip; no string literal contains whitespace (no English sentence); raw source (comments included) quotes no challenge label/tip or multi-word spec label; no `'A'|'B'|'C'` array/union literal and no `no_equipment`/`strengthTemplateSchema`/`strengthSkipReasonSchema`; the A/B/C literal still exists only in `domain/strength.ts`; `oneToFiveSchema` defined once and reused |
| AC-F07-8 | `translation.acceptance.test.ts` "AC-F07-8 — text hygiene" (5 tests) + source scan HTML-sink test + mutants M13/M14 | PASS | no label or tip contains `<` or `>`; no C0/C1 control character (full ranges 0x00-0x1F, 0x7F-0x9F checked by code point); every label/tip length is 1-200; a script-tag probe is not a map key and is not present in the serialized translation; maps have plain prototypes and no own `__proto__`; translation module has no HTML/DOM sink and no tag strings |
| AC-F07-9 | `f07-barrel.acceptance.test.ts` (49 tests), `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` (exact 93-symbol pin), source scan barrel test, root gauntlet below + mutant M17 | PASS | all 45 REQ-F07 runtime symbols exported with module identity; barrel surface pin = **93** symbols (48 + 45), any extra export fails; `index.ts` re-exports `./review/enums` + `./review/translation.en`, no imports/default; type aliases declared in `enums.ts` and reachable through `export *`; root `pnpm lint` 0, `pnpm typecheck` **8** `Done`, `pnpm test` **928/928 ×4** `NODE_ENV`, `pnpm format:check` clean, `pnpm build` PASS |

## Commands Run (independent reproduction)

| Command | Result | Evidence (last lines) |
|---|---|---|
| `pnpm install --frozen-lockfile` | PASS | `Lockfile is up to date, resolution step is skipped` / `Already up to date` / `Done in 490ms using pnpm v10.18.0` |
| `pnpm lint` | PASS | `> eslint .` — no findings, exit 0 |
| `pnpm typecheck` | PASS | 8 `typecheck: Done` lines (api, web, agent, coach-engine, fitness, planner, shared, storage), exit 0 |
| `pnpm test` (NODE_ENV unset) | PASS | `Test Files 42 passed (42)` / `Tests 928 passed (928)` |
| `NODE_ENV=development pnpm test` | PASS | `Test Files 42 passed (42)` / `Tests 928 passed (928)` |
| `NODE_ENV=test pnpm test` | PASS | `Test Files 42 passed (42)` / `Tests 928 passed (928)` |
| `NODE_ENV=production pnpm test` | PASS | `Test Files 42 passed (42)` / `Tests 928 passed (928)` |
| `pnpm format:check` | PASS | `Checking formatting...` / `All matched files use Prettier code style!` |
| `pnpm build` | PASS | `apps/web build: ✓ built in 3.88s` / `precache 7 entries (347.71 KiB)` / `apps/web build: Done` |
| `pnpm vitest run packages/shared/src/review` | PASS | `enums.test.ts (31 tests)` + `translation.en.test.ts (16 tests)` → `Test Files 2 passed (2)` / `Tests 47 passed (47)` |
| `pnpm vitest run --config tests/phase-02/vitest.config.ts` ×3 | PASS | `Test Files 34 passed (34)` / `Tests 1881 passed (1881)` on every run |
| `pnpm vitest run --config tests/phase-02/vitest.config.ts f07-review-enums-and-translation` | PASS | `Test Files 5 passed (5)` / `Tests 165 passed (165)` |
| `node --test tests/phase-02/f07-review-enums-and-translation/f07-source-scan.test.mjs` ×3 | PASS | `# tests 23 # pass 23 # fail 0` on every run |
| `node --test tests/phase-02/f0*/*.test.mjs` | PASS | `# tests 160 # pass 160 # fail 0` (137 prior + 23 F07) |
| `node --test tests/f01/*.test.mjs` | PASS | `# tests 75 # pass 75 # fail 0` (workspace-contract 55, scope-boundary 7, clean-clone 13) |
| `node --test tests/f04/*.test.mjs` | PASS | `# tests 121 # pass 121 # fail 0` (`B-02-06` stays closed; no F07 action needed) |

## Guard Adaptations (DR-14 item 3 / DR-24 A / DR-25 A / DR-26 A / DR-27 A / DR-28 A)

Each was **measured red before the edit** and green after; PM confirmation in writing is the F07
card's "QA-owned only" line amended at the F06 gate (expected numbers 43/44 files and 48 → 93
symbols). No assertion was deleted, skipped, focused or loosened — both pins are exact-set
comparisons and got stricter.

1. `tests/f01/workspace-contract.test.mjs` — the recursive, exact `packages/shared/src` file set
   **39 → 43** (`review` top-level entry + `review/{enums,translation.en}{,.test}.ts` in sorted
   position; the measured set matches the dev report's 4 new files) and the "no cross-package
   import / no node builtin" floor **39 → 43**. Red before:
   `# tests 55 # pass 54 # fail 1` — `not ok 5 - src contains only .ts files in the Phase 02
   plan layout (F01 + F02 + F03 + F04 + F05 + F06 set, extended per feature)`. Green after:
   **55/55** (`tests/f01` 75/75).
2. `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` — `F07_EXPORTS` (the 45
   REQ-F07 runtime symbols: `REVIEW_ENUMS_SCHEMA_VERSION`, the 20 id/range arrays, the 21 zod
   schemas incl. `oneToFiveSchema`, `describeRpe`, `REVIEW_ENUMS`, `REVIEW_TRANSLATION_EN`)
   joins the exact runtime-surface pin **48 → 93**. Red before: `Test Files 1 failed (1)` /
   `Tests 1 failed | 14 passed (15)`, measured diff **45** new symbols with no unexpected
   export. Green after: **15/15** (whole QA suite 1881/1881).

No other `tests/**` file was touched (`tests/f04/dependency-contract.test.mjs` stayed 121/121).

## Red-First Evidence

Acceptance tests must fail against missing behaviour. In a throwaway copy of the working tree
outside the repo (scratchpad — never the repo), with `packages/shared/src/review/` removed and
the two `review/*` barrel lines stripped (i.e. the pre-F07 tree):

- `vitest run --config tests/phase-02/vitest.config.ts f07-review-enums-and-translation` →
  `Test Files 5 failed (5)` / `Tests no tests`; each suite fails to load with
  `Error: Cannot find module '../../../packages/shared/src/review/enums'` (and
  `review/translation.en`);
- `node --test …/f07-source-scan.test.mjs` → `# tests 23 # pass 4 # fail 19`;
- both guard pins were red in the working tree before adaptation (evidence above).

Restored copy: F07 `Test Files 5 passed (5)` / `Tests 165 passed (165)`, source scan 23/23.

## Mutation Controls (18 mutants, 18 kills, throwaway clone)

Each mutant was applied to an isolated copy of the working tree in the scratchpad (symlinked
`node_modules`; production files in the repo were never edited), the targeted F07 suite and/or
source scan was run, and the pristine files were restored before the next mutant; the final
restore was verified (F07 165/165, scan 23/23 in the repo directly).

| # | Mutant | Killed by |
|---|---|---|
| M01 | swap `CHALLENGE_IDS` order (`legs_heavy`/`breathing`) | `enums.acceptance.test.ts` (AC-F07-1) |
| M02 | drop body area `hip_glute` | `enums.acceptance.test.ts` + schemas (AC-F07-1/4) |
| M03 | `RPE_DESCRIPTORS` `very_hard` range 9-10 (overlaps `maximal`) | `enums.acceptance.test.ts` (AC-F07-3) |
| M04 | `describeRpe` rounds non-integers instead of `null` | `enums.acceptance.test.ts` + property (AC-F07-3) |
| M05 | `integerRangeSchema` lower bound `values[0] - 1` | `schemas.acceptance.test.ts` + property (AC-F07-4) |
| M06 | `rpeSchema` upper bound 11 | `schemas.acceptance.test.ts` (AC-F07-4) |
| M07 | `feltStrengthSchema` redefined instead of sharing `oneToFiveSchema` | `schemas.acceptance.test.ts` identity + source scan |
| M08 | `REVIEW_ENUMS` not frozen (`Object.freeze` removed) | `enums.acceptance.test.ts` (AC-F07-6) |
| M09 | `REVIEW_ENUMS_SCHEMA_VERSION = 2` | enums + translation suites (AC-F07-6) |
| M10 | challenge tip typo (drop "truly") | `translation.acceptance.test.ts` (AC-F07-2) |
| M11 | `other.tip` invented string instead of `null` | `translation.acceptance.test.ts` (AC-F07-2/5) |
| M12 | translation map missing `heel` key | `translation.acceptance.test.ts` (AC-F07-5) |
| M13 | label contains HTML markup (`<b>Foot arch</b>`) | `translation.acceptance.test.ts` (AC-F07-8) |
| M14 | label longer than 200 characters | `translation.acceptance.test.ts` (AC-F07-8) |
| M15 | English label literal `'Legs felt heavy'` leaked into `enums.ts` | `f07-source-scan.test.mjs` (AC-F07-7) |
| M16 | `no_equipment` skip-reason literal quoted in an `enums.ts` comment | `f07-source-scan.test.mjs` (AC-F07-7) |
| M17 | barrel drops `./review/enums` re-export | `f07-barrel.acceptance.test.ts` (46 tests fail) (AC-F07-9) |
| M18 | translation `locale: 'id'` | `translation.acceptance.test.ts` (AC-F07-5/6) |

## Extra Checks

- **security/XSS:** all label/tip strings are plain text — no `<`/`>` and no HTML/DOM sink in
  `translation.en.ts`; a script-tag probe is not a map key and never appears in the serialized
  translation; `enums.ts` contains no string literal with whitespace and no label/tip text (so
  no text can be smuggled into the constants); no execution path (`eval`/`Function`/`require`/
  dynamic import) anywhere in the two modules; no credential-shaped identifier is introduced.
- **failure modes:** `safeParse(undefined)` on `challengeIdSchema` returns failure without
  throwing; `describeRpe` never throws for non-number/`NaN`/`±Infinity`/fraction inputs and
  returns `null`; all 21 schemas' `safeParse` never throws on Symbols, functions, `valueOf`
  objects or Maps; 20,000 seeded arbitrary values/int vectors never make `safeParse` throw.
- **boundaries:** every `describeRpe` range edge (1-10) and out-of-range values; every enum
  schema's union of own ids vs foreign ids; every numeric scale's min/max and
  min−1/max+1/fraction; translation text 1..200 with the 200-char ceiling enforced; empty
  labels rejected by the non-empty assertion; `other.tip === null` with 15 real tips.
- **privacy invariants:** both modules are pure data — source scan proves no `console.`,
  `fetch(`, XHR/WebSocket/beacon, `localStorage`/`sessionStorage`/`indexedDB`/`document.cookie`,
  filesystem, `process`, `navigator`, `Date.now`, `new Date()`, `Math.random`, `crypto`,
  timers, `eval`; imports are only `zod` (in `enums.ts`) or relative (`./enums` in the
  translation file); no network, no I/O, no clock, no randomness, no credentials.
- **offline / 375 px:** not applicable — F07 is pure data with no UI and no network call.
- **regression:** `tests/f01` **75/75**, `tests/f04` **121/121**, QA Phase 02 Vitest
  **1881/1881** ×3, Phase 02 `node --test` guards **160/160**, root `pnpm test`
  **42 files / 928 tests** in all four `NODE_ENV` environments, colocated `packages/shared`
  review tests **47/47** (`enums.test.ts` 31 + `translation.en.test.ts` 16).

## Notes (no defect; none changes behaviour the card fixes)

1. **`REVIEW_ENUMS.feltStrength` assumption — accepted, no contract conflict (PM confirm).**
   REQ-F07-4 names one `feltStrength` key in the bundle without stating whether it carries the
   numeric values or the ids. The implementation binds `FELT_STRENGTH_IDS`, mirroring the
   translation map (keyed by ids, REQ-F07-5) and the "all id lists and ranges" contract wording;
   `FELT_STRENGTH_VALUES` remains a top-level export (REQ-F07-1). QA's bundle test accepts either
   exported felt-strength list (and pins length 5 / identity semantics for the others) rather
   than turning an ambiguous card line into a single reading. If PM wants the numeric list in
   the bundle, it is a one-line change plus the QA pin update.
2. **Translation map list excludes `repsInReserve` / `extraSetsPossible` / `sleepQuality`
   (dev assumption, consistent with the Interface Contract).** The card's Interface Contract
   prints exactly 17 maps; the numeric scales have no per-value label text in Review §2.1/§3.2
   (only the `sleepQuality` endpoints "1 very poor, 5 very good"). QA pins the exact 17 maps +
   their `Object.keys` against the enum ids; if PM reads "one label map per enum" (REQ-F07-5)
   as requiring maps for those three numeric scales, it is an additive change and a new card
   line.
3. **`TankId` vs `TankValue` naming.** REQ-F07-5 writes `Record<TankId, string>` while the
   Interface Contract writes `Record<TankValue, string>`; the implementation exports one erased
   alias `TankValue` (the schema-inferred type) and uses it in the translation interface. QA's
   source scan accepts either alias; no duplicate definition.
4. **Numeric-scale schemas have no named `z.infer` type aliases.** All 14 string-enum type
   aliases (plus `RpeDescriptor`, `FeltStrengthId`, `RpeDescriptorId`) are declared, but
   `oneToFiveSchema`/`rpeSchema`/`legSorenessSchema`/`repsInReserveSchema`/
   `extraSetsPossibleSchema`/`feltStrengthSchema`/`sleepQualitySchema` have no exported numeric
   type alias. The card says "the matching `type` aliases" without naming them; they are erased
   at runtime and the exact 93-symbol barrel pin is unaffected. PM may confirm; a later phase
   needing numeric aliases can add them in its own card.
5. **`REVIEW_TRANSLATION_EN` is not frozen.** AC-F07-6/REQ-F07-4 require only `REVIEW_ENUMS` to
   be frozen; the translation object is a plain object (like the dev report states). No
   requirement breached; noted for completeness.
6. **F07 is uncommitted at QA time** (working tree on `phase-02-shared-schemas`). All evidence is
   working-tree evidence; the orchestrator commit + QA fresh-clone re-check remain a gate
   carry-over (same class as `B-02-11`, PM to open/close).

## Defects

| Id | Severity | Spec ref | Repro | Expected vs actual |
|---|---|---|---|---|
| — | — | — | — | No defect found: 0 blocker, 0 major, 0 minor |

## Verdict

**PASS WITH NOTES** — 9/9 acceptance criteria PASS with automated evidence, 0 blocker, 0 major,
0 minor. 188 new QA tests (165 Vitest + 23 `node --test`) added, all green 3×, 18/18 mutation
controls killed, red-first evidence recorded, both guard adaptations scoping-only with stricter
exact-set pins (**43 files / 93 symbols**), and the full root gauntlet
(`install --frozen-lockfile`, `lint`, `typecheck` 8 `Done`, `test` 928/928 ×4 `NODE_ENV`,
`format:check`, `build`) reproduced independently. Notes 1-2 are the assumptions PM should
confirm in writing at the gate; the rest are observations, not defects.
