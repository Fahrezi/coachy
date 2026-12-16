# F08 Test Report — `REVIEW_CONFIG`, `derivePainLevel`, `computeLateByHours`, `isLateReview`

## Scope

Phase 02 F08 (`docs/reports/phase-02/features/F08-review-config-pain-late-helpers.md`):
REQ-F08-1 … REQ-F08-7, AC-F08-1 … AC-F08-8. QA wrote the acceptance suites from the card,
`COACH_APP_REVIEW_SPEC.md` §1.4/§1.5/§1.8, §2.2, §4, §6.3, `docs/reports/phase-02/plan.md`
and DR-14/DR-19/DR-24 B/DR-28/DR-29 **before reading
`packages/shared/src/review/{config,pain,late}.ts`**; the implementation was read afterwards
only to hunt coverage gaps, build mutation controls and pin the two dev-flagged behaviours.
QA also performed the two authorized guard adaptations (src pin 43 → 49, barrel pin 93 → 97)
and the optional `B-02-14` tightening (DR-29 B ruling 1).

QA wrote no production code, changed no root config, ran no git/deploy/secret command, and did
not touch `.openidea/` or `.commandcode/taste/taste.md` (the latter carried a pre-existing
working-tree modification before QA started).

## Environment

- clean clone: **no** (working tree, branch `phase-02-shared-schemas`; F07 is committed at
  `966cfb4`, F08 is uncommitted — same carry-over class as `B-02-13`)
- macOS (Darwin), Node **v22.19.0**, pnpm **10.18.0**
- `pnpm install --frozen-lockfile`: `Lockfile is up to date, resolution step is skipped` /
  `Already up to date` / `Done in 480ms using pnpm v10.18.0`
- Files changed by QA (all QA-owned):
  - new `tests/phase-02/f08-review-config-pain-late-helpers/{f08-fixtures.ts,
    config.acceptance.test.ts, pain.acceptance.test.ts, late.acceptance.test.ts,
    f08-barrel.acceptance.test.ts, f08-property.test.ts, f08-source-scan.test.mjs}`
  - `tests/f01/workspace-contract.test.mjs` (recursive exact `src` pin 43 → 49, floor 43 → 49)
  - `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` (exact runtime-surface pin
    93 → 97 via `F08_EXPORTS`, the four REQ-F08-6 runtime symbols)
  - this report
- `git diff --numstat -- tests/`: `tests/f01/workspace-contract.test.mjs` **+17/−3**,
  `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` **+18/−0**. No assertion was
  deleted, skipped, focused or loosened (the three removed lines are the superseded F07
  test-title line and the two floor lines, each replaced by the stricter F08 equivalent);
  test counts are unchanged in both files (`workspace-contract` 55, barrel suite 15).

## QA Acceptance Suites Added

| File | Tests | Covers |
|---|---|---|
| `config.acceptance.test.ts` | 15 | REQ-F08-1/AC-F08-4: deep-equals the §6.3 object written out independently; exact six top-level keys and exact nested key sets for `pain`/`challenge`/`strength`/`readiness` (no extra, no missing); every §6.3 number pinned (incl. `upperStepKg: 2.5`, `loadRatioAmber: 1.3`); `reduceWeightPct` is the `[5, 10]` pair (length 2, both elements, the only array in the tree); every leaf a finite number; module runtime surface exactly `['REVIEW_CONFIG']`; frozen outer + four nested objects + the array; `TypeError` (and unchanged values) on overwriting a top-level threshold, a nested threshold, `push`/index-assign/`length` on the array, adding a key and `delete` |
| `pain.acceptance.test.ts` | 36 | AC-F08-1: the 19-row §2.2 table (the card's eight rows explicitly: `3 ache none → niggle`, `4 → pain`, `2 sharp → pain`, `1 slowed → pain`, `2 stopped → pain`, `1 burning → pain`, `3 changed_form → niggle`, `0 none → niggle`) plus 11 more rows (severity 0/10, `tightness`/`stiffness`/`other`, absent and `null` character); exhaustive character × effect × severity-3/4 matrix; the escalating id sets derived by scanning every §2.2 character (exactly `sharp`, `burning`) and every §2.2 effect (exactly `slowed`, `stopped`); unknown/empty character and effect never escalate. AC-F08-2: `[] → none`; one trigger among three quiet entries at positions 0/1/2 for five trigger shapes; three quiet entries → `niggle`; order independence; `area`/`side`/`when`/`painLabel` ignored; deep-frozen input (array + entries) is not mutated and returns `pain`; `readonly` array accepted. Failure modes: `NaN`, `-5`, `-0.5`, `3.999`, `4.5`, `±Infinity` severities never throw and match the arithmetic oracle; always one of `none|niggle|pain`; module runtime surface exactly `['derivePainLevel']` |
| `late.acceptance.test.ts` | 47 | AC-F08-5: the 13-row table (identical → 0; −1 s / −1 h → 0; 12 h → 12; 12 h 30 min → 12.5; 7 days → 168; 30 days → 720; 1 min → 0.02; 7 min → 0.12; 1 ms → 0; 12 h 30 min 30 s → 12.51; 13 h → 13; second base instant → 12) in both ISO and `Date` forms; `Date`/`Date`, `Date`/ISO, ISO/`Date` mixes; ISO with and without milliseconds; clamping at 0 for identical, −1 ms, −1 h, −365 d; ≤ 2 decimals across 19 minute offsets; `Date.now()` spy uncalled; 25× repeat determinism. AC-F08-6: 19 invalid instants (incl. `'not-a-date'`, `''`, `'   '`, `new Date('x')`, `new Date(NaN)`, `null`, `undefined`, `123`, `{}`, `[]`, out-of-range components, `'December 6, 2026'`) — `RangeError` in **both** argument positions; clock not read while rejecting; **D-01-F08-1** test for calendar-impossible instants. Host-`TZ`: naive timestamps throw `RangeError`; seven lenient forms (date-only, no-seconds `Z`, lowercase `z`, padded, three offsets) either throw or resolve to the unambiguous UTC instant. AC-F08-7: 14-row threshold table (`-12`, `-1`, `-0.01`, `0`, `11.99`, `11.999`, `12`, `NaN` → false; `12.001`, `12.01`, `12.5`, `13`, `168`, `720` → true); the card's six exact vectors; default threshold is `REVIEW_CONFIG.lateAfterHours`; custom configs `6`, `11`, `100` honoured (strict `>` in each); strict boolean and no throw for `±Infinity`/`MAX_SAFE_INTEGER`/`-0`; the config object is not mutated; composition with `computeLateByHours` (12 h → not late, 12.02 h/13 h → late, 11.98 h → not late, 0 → not late); module surface exactly `['computeLateByHours', 'isLateReview']` |
| `f08-barrel.acceptance.test.ts` | 12 | REQ-F08-6/AC-F08-8: all four runtime symbols re-exported and defined; each module's runtime surface exact; the three erased types (`ReviewConfig`, `PainEntryLike`, `PainLevel`) are **not** runtime exports; barrel identity for all four bindings; behaviour parity through the barrel (frozen config, pain table spot checks, 12 h, `isLateReview(12)` false / `12.01` true, `RangeError` through the barrel); F01-F07 surface still reachable. **B-02-14** (DR-29 B ruling 1): `REVIEW_ENUMS.feltStrength` is the `FELT_STRENGTH_IDS` binding by identity, is not `FELT_STRENGTH_VALUES`, and equals the five §2.1 ids |
| `f08-property.test.ts` | 4 | Seeded `mulberry32` (seeds `0x00f08001`…`0x00f08004`): **10,000** seeded pain entry lists (0-3 entries, severities incl. `NaN`/`±Infinity`/`3.5`/`4.5`, all §2.2 characters + `null`/`undefined`/`'stabbing'`/`''`, all effects + unknown, optional ignored fields) against the §2.2 oracle, no throw; **10,000** seeded `isLateReview` inputs against the strict `> 12` oracle; **10,000** seeded instant pairs (`Date` and ISO forms) against the rounding/clamp oracle — non-negative, ≤ 2 decimals, clamps to 0 when `reviewedAt <= sessionEnd`, both forms equal; 4th property: **10,000** seeded compositions `isLateReview(computeLateByHours(...))` in exact 0.01 h steps (±36 h) against the composed oracle plus the explicit 12 h / 13 h edges |
| `f08-source-scan.test.mjs` | 26 | AC-F08-3: `pain.ts` imports `./config`, reads `REVIEW_CONFIG` and `painSeverityMin`, repeats no `>= 4` / `> 3` comparison, names the four escalating ids; the four ids appear **only** in `review/enums.ts` (F07 id lists) and `review/pain.ts`; `late.ts` imports `./config`, defaults to `REVIEW_CONFIG`, compares `lateAfterHours`, repeats no literal `12`; `config.ts` carries every §6.3 number and calls `Object.freeze`. REQ-F08-5: imports only `./config`/`./pain`/`./late`/`./enums`, no `zod`, no barrel import, no package/node builtin; `config.ts` imports nothing. Contracted surface: exact runtime values per module, `export type ReviewConfig`, `export type PainEntryLike`/`interface`, `export type PainLevel = PainLabel`, no default export. AC-F08-4: `Object.freeze` present. AC-F08-6/REQ-F08-7 purity: no `console.`, `fetch(`, XHR/WS/beacon, storage APIs, filesystem, `process`, `navigator`, `Date.now`, `new Date()` (no-arg), `Math.random`, `crypto`, `performance.now`, timers, `eval`/`Function`/`require`/dynamic import/`vm`; `late.ts`'s every `new Date(` carries an argument; no `any`, no TS suppression, no forbidden zod form. Barrel re-exports `./review/config`, `./review/pain`, `./review/late` with no import and no default export; the three colocated F08 test files exist and contain no skip/only/todo |

**F08 total: 140 QA tests** (114 Vitest + 26 `node --test`), all deterministic (fixed literals,
`mulberry32` seeds, fixed epoch instants, no clock, no network, no repo writes); none is
skipped, focused or todo. **113 pass / 1 fail** (the single red test is `D-01-F08-1` below),
identical on 3 consecutive runs.

## Acceptance Evidence

| Criterion | Test or command | Result | Evidence |
|---|---|---|---|
| AC-F08-1 | `pain.acceptance.test.ts` "AC-F08-1 — the §2.2 derived pain table matches exactly" (21 tests) + "severity threshold boundary and id sets" (4 tests) + property (10,000 cases) + mutants M08/M09/M10/M11/M12/M16 | PASS | all 19 table rows match, incl. the card's eight (`3 ache none → niggle`, `4 → pain`, `2 sharp → pain`, `1 slowed → pain`, `2 stopped → pain`, `1 burning → pain`, `3 changed_form → niggle`, `0 none → niggle`); exhaustive 6-character × 4-effect × severity-3/4 matrix agrees with the oracle; scanning the §2.2 id lists yields exactly `['burning','sharp']` and `['slowed','stopped']`; unknown/empty ids never escalate |
| AC-F08-2 | `pain.acceptance.test.ts` "AC-F08-2 — empty, missing character, composition and non-mutation" (9 tests) + mutants M13/M14 | PASS | `derivePainLevel([]) === 'none'`; missing/`undefined`/`null` character never escalates (while severity ≥ 4 and `slowed`/`stopped` still fire with a `null` character); one triggering entry among three quiet entries → `pain` at positions 0, 1 and 2 for all five trigger shapes; three quiet entries → `niggle`; deep-frozen array and entries are accepted and unchanged; `area`/`side`/`when`/`painLabel` ignored |
| AC-F08-3 | `f08-source-scan.test.mjs` "AC-F08-3 — the thresholds come from REVIEW_CONFIG, not literals" (7 tests) + mutants M01/M07/M15 | PASS | `pain.ts` imports `./config`, matches `REVIEW_CONFIG` + `painSeverityMin`, and matches neither `[<>]=?\s*4\b` nor `[<>]=?\s*3\b`; the four escalating ids appear only in `review/enums.ts` and `review/pain.ts` (M15 replaced the config read with `>= 4` and was killed); `late.ts` matches `REVIEW_CONFIG` + `lateAfterHours` and no `[<>]=?\s*12\b`; `config.ts` holds all 18 §6.3 numbers |
| AC-F08-4 | `config.acceptance.test.ts` (15 tests) + source scan `Object.freeze` test + mutants M01-M07 | PASS | `REVIEW_CONFIG` deep-equals the §6.3 oracle; `Object.keys` exact on the outer object (6) and on `pain`/`challenge`/`strength`/`readiness`; `Object.isFrozen` true for the outer object, all four nested objects and `reduceWeightPct`; six mutation attempts throw `TypeError` in strict mode and leave every value and the key set unchanged; `Object.keys(config module) === ['REVIEW_CONFIG']` |
| AC-F08-5 | `late.acceptance.test.ts` "AC-F08-5 — computeLateByHours table" (20 tests) + property (10,000 instant pairs) + mutants M19/M20/M24 | PASS | identical → 0, 12 h → 12, 12 h 30 min → 12.5, 7 d → 168, 30 d → 720, 1 min → 0.02, 7 min → 0.12, 1 ms → 0, 12 h 30 min 30 s → 12.51; −1 ms/−1 h/−365 d clamp to 0; `Date`/ISO mixes agree; every one of 10,000 seeded pairs is non-negative and `Number(x.toFixed(2)) === x` |
| AC-F08-6 | `late.acceptance.test.ts` "AC-F08-6 — computeLateByHours rejects invalid instants with RangeError" (5 tests) + "host-TZ independence" (2 tests) + source scan purity (5 tests) + mutants M21/M22/M23 + **D-01-F08-1** | PASS (with 1 red test) | `'not-a-date'`, `''`, `'   '`, `new Date('x')`, `new Date(NaN)`, `null`, `undefined`, `123`, `{}`, `[]`, `'December 6, 2026'`, out-of-range components → `RangeError` in both argument positions; `vi.spyOn(Date, 'now')` is never called (`expect(nowSpy).not.toHaveBeenCalled()`); source scan proves no `Date.now`/`new Date()`; naive timestamps throw `RangeError`. **One test is red**: calendar-impossible instants are accepted and rolled over (see `D-01-F08-1`) |
| AC-F08-7 | `late.acceptance.test.ts` "AC-F08-7 — isLateReview is strictly greater than the threshold" (24 tests) + property (10,000 cases) + mutants M17/M18 | PASS | `isLateReview(12) === false`, `12.01 === true`, `13 === true`, `0 === false`, `-1 === false`, `NaN === false`; also `12.001`, `12.5`, `168`, `720` true and `11.99`, `11.999`, `-0.01`, `-12` false; the default threshold is `REVIEW_CONFIG.lateAfterHours`; custom configs `6`/`11`/`100` are honoured (M18 replaced the parameter with the constant and was killed); composed with `computeLateByHours`, exactly 12 h is not late and 12.02 h/13 h are |
| AC-F08-8 | `f08-barrel.acceptance.test.ts` (12 tests), `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` (exact **97**-symbol pin), source scan barrel + type-declaration tests, `tsc` type probe, root gauntlet below + mutants M25/M26/M27/M28 | PASS | the four REQ-F08-6 runtime symbols are exported with module identity and the barrel surface pin is 97 (93 + 4) with any extra export failing; the three types are declared and star-re-exported and a `tsc --strict` probe imports all seven names from the barrel and uses them (`exit=0`); `pnpm lint` exit 0, `pnpm typecheck` **8** `Done`, `pnpm test` **988/988 ×4** `NODE_ENV`, `pnpm format:check` clean, `pnpm build` PASS |

## Commands Run (independent reproduction)

| Command | Result | Evidence (last lines) |
|---|---|---|
| `pnpm install --frozen-lockfile` | PASS | `Lockfile is up to date, resolution step is skipped` / `Already up to date` / `Done in 480ms using pnpm v10.18.0` |
| `pnpm lint` | PASS | `> eslint .` — no findings, exit 0 |
| `pnpm typecheck` | PASS | 8 `typecheck: Done` lines (api, web, agent, coach-engine, fitness, planner, shared, storage), exit 0 |
| `pnpm test` (NODE_ENV unset) | PASS | `Test Files 45 passed (45)` / `Tests 988 passed (988)` |
| `NODE_ENV=development pnpm test` | PASS | `Test Files 45 passed (45)` / `Tests 988 passed (988)` |
| `NODE_ENV=test pnpm test` | PASS | `Test Files 45 passed (45)` / `Tests 988 passed (988)` |
| `NODE_ENV=production pnpm test` | PASS | `Test Files 45 passed (45)` / `Tests 988 passed (988)` |
| `pnpm format:check` | PASS | `Checking formatting...` / `All matched files use Prettier code style!` |
| `pnpm build` | PASS | `apps/web build: precache 7 entries (347.71 KiB)` / `apps/web build: dist/sw.js` / `apps/web build: Done` |
| `pnpm vitest run packages/shared/src/review` | PASS | `Test Files 5 passed (5)` / `Tests 107 passed (107)` (47 F07 + 60 F08 colocated) |
| `pnpm vitest run --config tests/phase-02/vitest.config.ts f08-review-config-pain-late-helpers` ×3 | 113 pass / 1 fail each run | `Test Files 1 failed \| 4 passed (5)` / `Tests 1 failed \| 113 passed (114)` — identical on all 3 runs; the only failure is the D-01-F08-1 test |
| `node --test tests/phase-02/f08-review-config-pain-late-helpers/f08-source-scan.test.mjs` ×3 | PASS | `# tests 26 # pass 26 # fail 0` on every run |
| `pnpm vitest run --config tests/phase-02/vitest.config.ts` ×3 | 1994 pass / 1 fail each run | `Test Files 1 failed \| 38 passed (39)` / `Tests 1 failed \| 1994 passed (1995)` on every run |
| `node --test tests/f01/*.test.mjs` | PASS | `# tests 75 # pass 75 # fail 0` (workspace-contract 55, scope-boundary 7, clean-clone 13) |
| `node --test tests/f0{2..7}/*.test.mjs` | PASS | f02 38/38, f03 76/76, f04 121/121, f05 89/89, f06 56/56, f07 56/56 |
| `node --test tests/phase-02/f0*/*.test.mjs` | PASS | `# tests 186 # pass 186 # fail 0` (160 prior + 26 F08) |

## Guard Adaptations (DR-14 item 3 / DR-24 A / DR-25 A / DR-26 A / DR-27 A / DR-28 A / DR-29 A)

Each was **measured red before the edit** and green after; the F08 card's "QA-owned only" line
(amended at the F07 gate, DR-29 A) names both with these exact numbers. No assertion was
deleted, skipped, focused or loosened — both pins remain exact-set comparisons and got stricter.

1. `tests/f01/workspace-contract.test.mjs` — the recursive, exact `packages/shared/src` file set
   **43 → 49** (`review/{config,pain,late}{,.test}.ts` in sorted position; the measured set
   matches the dev report's six new files and the card's 49) and the "no cross-package import /
   no node builtin" floor **43 → 49**. Red before: `not ok 5 - src contains only .ts files in the
   Phase 02 plan layout …` (`# tests 75 # pass 72 # fail 3` at the time: that pin plus the two
   clean-clone `format:check` assertions, which were red only because QA's new suite was not yet
   Prettier-formatted). Green after: **75/75** (`workspace-contract` 55/55).
2. `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` — `F08_EXPORTS`
   (`REVIEW_CONFIG`, `derivePainLevel`, `computeLateByHours`, `isLateReview`) joins the exact
   runtime-surface pin **93 → 97**. Red before: `Tests 1 failed | 14 passed (15)`, measured diff
   exactly `REVIEW_CONFIG`, `computeLateByHours`, `derivePainLevel`, `isLateReview`. Green
   after: **15/15** (whole QA suite 1994 pass / 1 fail).

No other `tests/**` file was touched (`tests/f04/dependency-contract.test.mjs` stayed 121/121;
`B-02-06` stays closed, no F04 action needed).

## Red-First Evidence

Acceptance tests must fail against missing behaviour. In a throwaway copy of the working tree
in the scratchpad (never the repo), with `packages/shared/src/review/{config,pain,late}.ts` and
their colocated tests removed and the three `./review/*` barrel lines stripped (the pre-F08
tree):

- `vitest run --config tests/phase-02/vitest.config.ts f08-review-config-pain-late-helpers` →
  `Test Files 5 failed (5)` / `Tests no tests`; each suite fails to load with
  `Error: Cannot find module '../../../packages/shared/src/review/config'` (and `review/late`);
- `node --test …/f08-source-scan.test.mjs` → `# tests 26 # pass 1 # fail 25`;
- both guard pins were red in the working tree before adaptation (evidence above).

Restored copy: F08 `Test Files 1 failed | 4 passed (5)` / `Tests 1 failed | 113 passed (114)`,
source scan 26/26.

## Mutation Controls (28 mutants, 28 kills, throwaway copy)

Each mutant was applied to an isolated copy of the working tree in the scratchpad (root
`node_modules` symlinked; production files in the repo were never edited), the targeted F08
suite and/or the source scan was run, and the pristine file was restored before the next
mutant. Because the copy already carries the D-01-F08-1 red test, "killed" means the failing
test set grew beyond that one-test baseline (or the scan/f01 guard failed).

| # | Mutant | Killed by |
|---|---|---|
| M01 | `config.ts` `lateAfterHours: 12 → 13` | `config.acceptance.test.ts` (+13 tests) + scan (AC-F08-3/§6.3 numbers) |
| M02 | `config.ts` `painSeverityMin: 4 → 3` | config suite (+21) |
| M03 | `config.ts` `upperStepKg: 2.5 → 2.6` | config suite (+4) |
| M04 | `pain` nested object no longer `Object.freeze`d | config frozen-at-every-level test (+4) |
| M05 | `reduceWeightPct` array no longer frozen | config frozen-at-every-level test (+3) |
| M06 | extra top-level key `extra: 1` added to `REVIEW_CONFIG` | config suite (+4) |
| M07 | `config.ts` `loadRatioAmber: 1.3 → 1.4` | config suite (+5) + scan |
| M08 | `pain.ts` severity `>=` → `>` (severity 4 no longer pain) | property + pain table (+7) |
| M09 | `'burning'` dropped from the escalating character set | property + pain table (+5) + scan |
| M10 | `'stopped'` dropped from the escalating effect set | property + pain table (+7) + scan |
| M11 | `'ache'` added to the escalating character set | pain table + barrel (+13) |
| M12 | severity compared against `niggleMax` (3) instead of `painSeverityMin` (4) | property (3.5 severity) + table (+2) |
| M13 | `[]` returns `'niggle'` instead of `'none'` | pain/barrel (+4) |
| M14 | `derivePainLevel` sorts the caller's array (mutates input) | non-mutation test (deep-frozen input) |
| M15 | `pain.ts` compares against the literal `4` | source scan (AC-F08-3) |
| M16 | effects never escalate (`return false`) | property + pain table (+9) |
| M17 | `isLateReview` `>` → `>=` (exactly 12 becomes late) | late/barrel suite (+8) |
| M18 | `isLateReview` ignores the `config` argument | custom-config test (+2) |
| M19 | clamp removed (`reviewedAt < sessionEnd` returns a negative) | late table + property (+7) |
| M20 | no 2-decimal rounding | late table + property (+7) |
| M21 | `late.ts` calls `Date.now()` | `Date.now` spy test + source scan |
| M22 | ISO designator/length check removed (`Date.parse` only) | invalid-instant tests (+3) |
| M23 | designator group made optional (naive timestamps accepted) | host-TZ test (naive must throw) |
| M24 | `Date` arguments rejected (`instanceof Date` branch disabled) | late table + property (+16) |
| M25 | barrel drops `export * from './review/late'` | barrel contract pin (+5) + scan |
| M26 | extra runtime export `EXTRA_LATE` added to `late.ts` | exact 97-symbol pin (+3) |
| M27 | stray `packages/shared/src/review/extra.ts` | `tests/f01` recursive exact src pin |
| M28 | `REVIEW_ENUMS.feltStrength` bound to `FELT_STRENGTH_VALUES` | **B-02-14** pin in `f08-barrel.acceptance.test.ts` (+3) |

## Extra Checks

- **security/XSS:** not applicable as a text sink — the three modules emit only the level
  strings and numbers. Source scan proves no execution path (`eval`/`Function`/`require`/
  dynamic import/`vm`), no HTML/DOM access, no `console.`, no credential-shaped identifier.
  Untrusted-input hygiene that does exist: the `RangeError` message truncates the echoed
  string (`value.slice(0, 64)`), and an oversized malformed string cannot blow up the message.
- **failure modes:** `derivePainLevel` never throws for `[]`, `NaN`, negative, fractional or
  infinite severities, `null`/`undefined` characters or unknown ids (10,000 seeded lists);
  `computeLateByHours` throws `RangeError` (never `TypeError`) for 19 invalid forms in both
  argument positions and never reads the clock; `isLateReview` returns a strict boolean for
  `NaN`, `±Infinity`, `-0`, `MAX_SAFE_INTEGER` without throwing; the frozen config throws
  `TypeError` on every mutation attempt (top-level, nested, array, add, delete).
- **boundaries:** severity 3 vs 4 across the full character × effect matrix; every §2.2 id
  classified individually (only `sharp`/`burning` and `slowed`/`stopped` escalate); exactly
  12 h vs 12.001 h; 7 days = 168 h; identical instants and negative differences clamp to 0;
  `reduceWeightPct` length pinned at 2.
- **privacy invariants:** source scan proves no `console.`, `fetch(`, XHR/WebSocket/beacon,
  `localStorage`/`sessionStorage`/`indexedDB`/`document.cookie`, filesystem, `process`,
  `navigator`, `Date.now`, `new Date()`, `Math.random`, `crypto`, `performance.now`, timers;
  imports are only each other, the F07 enums module, or nothing (`config.ts`); no network, no
  I/O, no clock, no randomness, no credentials.
- **offline / 375 px:** not applicable — F08 is pure helpers with no UI and no network call.
- **test-of-the-test guards:** every table row also asserts the independent oracle agrees with
  the card's expected value, so a typo in the fixture cannot silently move both sides.
- **regression:** `tests/f01` **75/75**, `tests/f02` 38/38, `tests/f03` 76/76, `tests/f04`
  **121/121**, `tests/f05` 89/89, `tests/f06` 56/56, `tests/f07` 56/56, Phase 02 `node --test`
  guards **186/186**, QA Phase 02 Vitest **1994 pass / 1 fail** ×3 (the one red test is
  `D-01-F08-1`), root `pnpm test` **45 files / 988 tests** in all four `NODE_ENV`
  environments, colocated `packages/shared/src/review` **107/107**.
- **flakiness:** the F08 suite, the full QA suite and the source scan were each run 3 times
  with byte-identical summaries; no retry was used.

## Defects

| Id | Severity | Spec ref | Repro | Expected vs actual |
|---|---|---|---|---|
| D-01-F08-1 | minor | REQ-F08-3 ("throws `RangeError` for an unparseable instant"), AC-F08-6, `AGENTS.md` "pure/deterministic"; F01 `isoDateTimeSchema` (`isRealCalendarDate`) | `pnpm vitest run --config tests/phase-02/vitest.config.ts f08-review-config-pain-late-helpers` → `AC-F08-6 — computeLateByHours rejects invalid instants with RangeError > throws RangeError for an instant whose calendar date or time of day does not exist (D-01-F08-1)` fails on `reviewedAt = 2026-02-30T10:00:00Z` (`AssertionError`, expected `RangeError`). Measured outputs: `computeLateByHours('2026-02-30T10:00:00Z', '2026-03-06T10:00:00Z')` → **96**; `('2026-02-29T10:00:00Z', '2026-03-06T10:00:00Z')` → **120** (2026 is not a leap year); `('2026-04-31T10:00:00Z', '2026-05-05T10:00:00Z')` → **96**; `('2026-02-30T10:00:00+07:00', '2026-03-06T10:00:00Z')` → **103**; `('2026-12-06T24:00:00Z', '2026-12-07T12:00:00Z')` → **12**. `isoDateTimeSchema.safeParse(x).success === false` for all five. | **Expected:** a string naming a date or time of day that does not exist is not a valid instant → `RangeError`, consistent with the package's own `isoDateTimeSchema` (`isRealCalendarDate`) that every F09 record schema will run on stored `reviewedAt`/`sessionEnd` values. **Actual:** `parseUtcInstantMs` checks only the shape plus `Date.parse`, and V8's ISO parser **rolls these over** to a different day (Feb 30 → Mar 2, Feb 29 → Mar 1, Apr 31 → May 1, 24:00 → next day) instead of returning `NaN`, so the helper silently computes `lateByHours` for another instant. The rollover is engine-specific (ECMA-262 says an out-of-range value is not a valid Date Time String, so another engine returns `NaN` → `RangeError`): the same input is accepted in Node/V8 and rejected elsewhere, which breaks the "pure and deterministic across runtimes" intent for a helper that will run both in Node and in the browser (Phase 7B). Impact is contained in Phase 2 (no caller passes an unvalidated string; F09 validates with `isoDateTimeSchema` first), hence **minor**, not a blocker. Suggested fix (developer's call): reuse the component bounds of `isoDateTimeSchema` — either a card line allowing the F01 `isValidLocalDate`-style check / `isoDateTimeSchema` import, or ~10 local lines in `parseUtcInstantMs` validating month/day (leap year) and `hour <= 23`, `minute <= 59`, `second <= 59` before `Date.parse`. The failing test in `late.acceptance.test.ts` is delivered red on purpose and must not be weakened; if PM rules the rollover acceptable instead, that is a card decision and the test is removed by PM instruction, not by QA. |

No blocker, no major defect.

**Defect status at QA round 1:** `D-01-F08-1` OPEN (minor) — fixed by the developer in rework 1
(R-01) and **CLOSED by QA round 2**; the closure evidence is in
*Rework Round 1 — QA Re-verification (round 2)* below. All other tables/notes above are the
round-1 record and are left unchanged.

## Notes

1. **Dev flag 1 — `ReviewConfig = typeof REVIEW_CONFIG` pins the §6.3 literals: assessed, not a
   defect.** The card's Interface Contract prints `export type ReviewConfig = typeof REVIEW_CONFIG`
   and `isLateReview(lateByHours: number, config?: ReviewConfig)`, so `lateAfterHours` is the
   literal type `12` and a caller wanting another threshold must write
   `{ ...REVIEW_CONFIG, lateAfterHours: 6 } as unknown as ReviewConfig`. QA reproduced the
   developer's claim: a single `as ReviewConfig` fails with
   `error TS2352 … Types of property 'lateAfterHours' are incompatible. Type '6' is not comparable to type '12'`.
   The implementation matches the card verbatim and AC-F08-7's "a custom config object is
   honoured" holds at runtime (pinned with `lateAfterHours` 6, 11 and 100). No code change
   requested for F08. **Follow-up for PM:** if a later settings-driven config (Phase 8/9 second
   layer over `REVIEW_CONFIG`) must pass a threshold without a cast, the parameter type has to
   widen (e.g. `Pick<ReviewConfig, 'lateAfterHours'>` or `{ lateAfterHours: number }`) in that
   phase's own card; QA used the double cast only in test code.
2. **Dev flag 2 — accepted instant grammar (`Z` and numeric offsets accepted, naive and
   date-only rejected): assessed, not a defect.** REQ-F08-3 says "a `Date` or a UTC ISO-8601
   string". A numeric offset (`+07:00`) names one unambiguous instant and consults no host
   `TZ`, so accepting it is a deterministic **superset** of the card wording; rejecting a naive
   timestamp (`2026-12-06T05:30:00`) and a date-only string is what keeps the helper host-`TZ`
   independent (`2026-12-06T05:30:00` compared with a `Z` instant would shift by the host offset
   — the same reasoning DR-24 B recorded for `toLocalDate`). QA pinned both halves: naive
   timestamps must throw `RangeError`, and seven lenient forms must either throw or resolve to
   the unambiguous UTC instant (never a silently different one). The tested grammar also allows
   an omitted seconds field (`2026-12-06T17:30Z`), which resolves to the same instant. If PM
   prefers a narrower grammar (reject offsets), that is a one-line regex narrowing plus a card
   line; nothing in Phase 2 depends on it.
3. **`B-02-14` tightened in the F08 suite (F07 file untouched).** DR-29 B ruling 1 authorized a
   QA-owned tightening of the F07 bundle assertion to pin `REVIEW_ENUMS.feltStrength` to
   `FELT_STRENGTH_IDS`. QA's write scope for F08 is `tests/phase-02/f08-*/**`, so the pin lives
   in `f08-barrel.acceptance.test.ts` (identity with `FELT_STRENGTH_IDS`, not
   `FELT_STRENGTH_VALUES`, five string ids, same binding through the barrel; mutant M28 proves
   it bites). The lenient either-list assertion in
   `tests/phase-02/f07-review-enums-and-translation/enums.acceptance.test.ts` is left as-is;
   PM may close `B-02-14` on the F08 pin or ask QA to also narrow the F07 assertion in a later
   card.
4. **`derivePainLevel` trusts its typed input (out-of-contract values).** `NaN`/negative
   severities fall through to `niggle`, fractional severities compare arithmetically (`4.5` →
   `pain`), `Infinity` → `pain`; a non-array argument is out of contract per the card and is not
   tested. Every one of those paths is pinned as "never throws, always one of the three level
   strings", which is what REQ-F08-2 requires.
5. **`computeLateByHours` accepts same-realm `Date` objects only** (`instanceof Date`); a
   cross-realm `Date` would throw `RangeError`. Not reachable from the Phase 2/7B call sites
   (same realm). Observation only.
6. **`isLateReview(Infinity)` is `true`** (strict `>` arithmetic); the card only specifies
   `NaN` and negative input (`false`), which is pinned. Non-finite positive input is pinned
   only as "a boolean matching the arithmetic", not as a contract.
7. **F08 is uncommitted at QA time** (F07 is `966cfb4`). All evidence is working-tree evidence;
   the orchestrator commit (explicit paths only, per DR-22) and the QA fresh-clone re-check
   remain a gate carry-over (same class as `B-02-13`).
8. **Erased types are covered at source level, not runtime.** `ReviewConfig`, `PainEntryLike`
   and `PainLevel` cannot appear in a runtime assertion; QA pinned them three ways: the barrel
   test asserts the three names are *absent* from the runtime surface, the source scan asserts
   the declarations and the `export *` re-export lines, and a `tsc --strict` probe imports all
   seven REQ-F08-6 names from `packages/shared/src/index.ts` and uses them (`exit=0`).

## Verdict — QA round 1 (superseded by *Rework Round 1 — QA Re-verification* below)

**PASS WITH NOTES** — 8/8 acceptance criteria verified with automated evidence (113 of 114 new
Vitest tests + 26 of 26 `node --test` guards green on 3 consecutive runs), 0 blocker, 0 major,
**1 minor defect** (`D-01-F08-1`, with one delivered red acceptance test as its evidence),
28/28 mutation controls killed, red-first evidence recorded, both guard adaptations
scoping-only with stricter exact-set pins (**49 files / 97 symbols**), the optional `B-02-14`
pin added, and the full root gauntlet (`install --frozen-lockfile`, `lint`, `typecheck` 8
`Done`, `test` 988/988 ×4 `NODE_ENV`, `format:check`, `build`) reproduced independently. The
single red test is the defect, not a flake (3/3 runs identical) and must not be weakened; PM
decides between a small rework (calendar bounds in `parseUtcInstantMs`, ~10 lines) and a card
ruling that moves `D-01-F08-1` to the backlog.

---

# Rework Round 1 — QA Re-verification (round 2, `D-01-F08-1` closure)

## Scope and Method

Re-verification of gate instruction
**R-01** (`features/F08-review-config-pain-late-helpers-gate.md`, result SEND BACK, rework loop
1) against the developer's rework-1 section of the dev report. QA wrote no test, fixture or
guard edit in this round (none was needed), changed no production code, ran no git/deploy/secret
command, and did not touch `.openidea/` or `.commandcode/taste/taste.md`. The delivered
`D-01-F08-1` test was **not edited** (evidence in §Closure below). Branch
`phase-02-shared-schemas`, working tree (F07 committed at `966cfb4`, F08 still uncommitted —
carry-over `B-02-15`), macOS, Node **v22.19.0**, pnpm **10.18.0**.

Method: (1) run the delivered suites and the round-1 red test unedited, 3× each; (2) read
`review/late.ts` + the colocated rework tests and check the rework against R-01 (no F01 import,
no signature/export change, accepted grammar not narrowed, arithmetic/clamp/rounding/clock
untouched); (3) independent behavioural probe of the real module outside Vitest (Node 22 type
stripping, throwaway copy in the scratchpad) over a 31,752-string component corpus and an
F01-consistency differential; (4) new mutation controls in a throwaway copy of the tree
(`node_modules` symlinked, production files never edited); (5) full root gauntlet.

## Closure of `D-01-F08-1` — CLOSED

| # | Check | Result | Evidence |
|---|---|---|---|
| 1 | The round-1 red test flips PASS **unedited** | **PASS** | `pnpm vitest run --config tests/phase-02/vitest.config.ts f08-review-config-pain-late-helpers -t "D-01-F08-1"` → `Tests 1 passed \| 113 skipped (114)` on 3/3 runs. The test body still asserts `expect(() => computeLateByHours(...)).toThrow(RangeError)` for all five vectors in **both** argument positions (`late.acceptance.test.ts:146-160`; fixture `calendarImpossibleInstants()` = the five gate vectors, `f08-fixtures.ts:392-400`). Not vacuous: mutants ML1/ML2/ML5 make exactly this test fail (§Mutation Controls) |
| 2 | Test/fixture files not edited by the rework | **PASS** | All seven `tests/phase-02/f08-*/` files carry mtime `16:50:33` (QA round-1 write time), **before** `late.ts` `17:09:44` and `late.test.ts` `17:10:07`; `git diff --numstat -- tests/` is unchanged (`tests/f01/workspace-contract.test.mjs` **+17/−3**, `tests/phase-02/f01-.../barrel.test.ts` **+18/−0**); the F08 suite is still **114** tests and the source scan still **26** (no assertion added/removed). sha256 recorded: `late.acceptance.test.ts` `e9c958f3…5e9cbe`, `f08-fixtures.ts` `a0e79f84…8f65e51c`, `f08-source-scan.test.mjs` `843fa5e1…af4a9f3` |
| 3 | All five measured vectors now throw `RangeError` | **PASS** | `2026-02-30T10:00:00Z` (was 96), `2026-02-29T10:00:00Z` (was 120), `2026-04-31T10:00:00Z` (was 96), `2026-02-30T10:00:00+07:00` (was 103), `2026-12-06T24:00:00Z` (was 12) — each throws in both positions (probe A, 10/10 checks; colocated test *never rolls an impossible instant over to a neighbouring instant*; the `D-01-F08-1` acceptance test) |
| 4 | Beyond the five vectors | **PASS** | Probe C: 31,752 generated instants (years 1900/2000/2024/2026 × months 0-13 × days 0/1/28/29/30/31/32 × hours 0/23/24 × minutes 0/59/60 × seconds 0/59/60 × `Z`/`+07:00`/`-05:00`) — **every** impossible component combination throws `RangeError`, and all **5,136** real ones are accepted **and resolve to the exact instant their components name** (no rollover; checked against an independent `Date.UTC` oracle in both argument positions). `1900-02-29`/`2100-02-29` (century non-leap) rejected; `2024-02-29`/`2000-02-29` accepted |
| 5 | Consistency with the package's own `isoDateTimeSchema` (the reason the defect was fixed) | **PASS** | Probe D: **7,704** Z-form strings that the F01 predicate (`primitives.ts:20-60`: month/day/time bounds + finite `Date.parse`) accepts are **all** accepted by `computeLateByHours` → **0** narrowing, and both sides now reject the same calendar-impossible class |
| 6 | `RangeError` (never `TypeError`) and the truncated message | **PASS** | Probe B: 27 rejection checks incl. `'not-a-date'`, `''`, `'   '`, `new Date('x')`, `new Date(NaN)`, `null`, `undefined`, `123`, `{}`, `[]`, naive timestamps, date-only, lowercase `z`, padded, `+0700` — every one `RangeError` in both positions; colocated test *truncates the echoed value in the RangeError message* (10 kB string → message < 200 chars, still names `reviewedAt`) |
| 7 | No clock read; arithmetic, clamp and rounding unchanged | **PASS** | Source read: `MS_PER_HOUR`/`ROUNDING_FACTOR` arithmetic, the `reviewedAtMs <= sessionEndMs → 0` clamp and `Math.round(hours*100)/100` are the round-1 code; no `Date.now()`, no `new Date()` (only `value instanceof Date` and `Date.parse(value)`); colocated *never reads the clock* + *rounds to at most two decimal places* tests green; source-scan purity tests green |

## Rework Inspection — Correctness and Scope (R-01 "Allowed files")

`packages/shared/src/review/late.ts` and `packages/shared/src/review/late.test.ts` were both
**untracked** at the F08 build, so no committed baseline exists and a byte diff of the rework is
not available (no git history exists for F08 — `B-02-15`). Scope was therefore verified
structurally and behaviourally; every constraint R-01 names passes:

| R-01 constraint | Result | Evidence |
|---|---|---|
| Only `review/late.ts`, `review/late.test.ts`, dev report touched | **PASS** | mtimes: `late.ts` `17:09:44`, `late.test.ts` `17:10:07` (rework); `config.ts` `16:33:09`, `pain.ts` `16:33:13`, `index.ts` `16:33:26`, `config.test.ts` `16:32:16`, `pain.test.ts` `16:32:29` (F08 build, untouched). `git status --short` shows no new file and no extra modified file; `git diff packages/shared/src/index.ts` is still exactly the three F08 `export *` lines; `find packages/shared/src -name '*.ts' \| wc -l` = **49** (the `tests/f01` exact-set pin, 75/75) |
| No F01 import (REQ-F08-5) | **PASS** | `late.ts` imports only `./config` (lines 9-10). No `primitives`/`isoDateTimeSchema`/`isRealCalendarDate`/`zod`/barrel import; the bounds, `daysInMonth` and the Gregorian rule are re-implemented module-locally; `f08-source-scan.test.mjs` (imports, no `zod`, no barrel, no builtin) is green **unedited**, 26/26 ×3 |
| No signature / export change | **PASS** | Runtime surface exactly `['computeLateByHours','isLateReview']` (arities **2** and **1**); `config.ts` still exactly `['REVIEW_CONFIG']`; `tsc --strict` contract probe against the card (both functions assigned to their card types; 4 `@ts-expect-error` negatives — a third argument, a number as `sessionEnd`, a string to `isLateReview`, a config to `derivePainLevel` — all consumed, `exit=0`); barrel pin still **97** (QA barrel suite 15/15) |
| Accepted grammar **not narrowed** | **PASS** | Probe B/C: `Date`, `…Z`, `…Z` with 1-9 fraction digits, numeric offsets `+07:00`/`-05:00`, and the **optional-seconds** form (`2026-12-06T05:30Z` → 12 h; `2024-02-29T10:00Z`; `…10:00+07:00`) all still accepted and exact; naive/date-only/lowercase-`z`/padded/`+0700` still throw. Colocated test *keeps the accepted grammar: the seconds field stays optional* green; Probe D shows 0 of the 7,704 schema-valid Z instants lost |
| Nothing else weakened | **PASS** | `late.test.ts` grew **33 → 38** tests (5 new: the 20-string impossible-instants table ×2 positions, the five vectors, leap-day/month-end/last-second accepted with 9 `REAL_INSTANTS`, the optional-seconds form, the message truncation) and keeps every round-1 row (`INVALID_INSTANTS` 13 entries = the round-1 12 plus lowercase `z`; the 15-row `LATE_TABLE`; the `isLateReview` table; the custom config; the barrel identities). No `.skip`/`.only`/`.todo` anywhere in `packages/shared/src/review/*.test.ts` or `tests/phase-02/f08-*/` |

## Mutation Controls — new, for the rework (throwaway copy of the tree)

Applied only inside the scratch copy (`f08-mut`; root `node_modules` symlinked; baseline **114/114**
QA and **112/112** colocated first; `late.ts` sha256 `f4cde239…424922` restored and re-verified
afterwards). Both the QA acceptance suite and the colocated review tests were run for each
mutant.

| # | Mutant (in `review/late.ts`) | QA F08 suite | Colocated review tests | Verdict |
|---|---|---|---|---|
| ML1 | day-in-month bound replaced by a flat 31 (`components.day <= LONG_MONTH_DAYS`) | **1 failed / 113** — the `D-01-F08-1` test | **2 failed / 110** — *throws RangeError for an instant whose calendar date or time of day does not exist* + *never rolls an impossible instant over* | **KILLED** |
| ML2 | `hour <= 23` check dropped | **1 failed / 113** — the `D-01-F08-1` test | **2 failed / 110** — the same two rows | **KILLED** |
| ML5 | whole component validation bypassed (`if (false)`, i.e. the pre-rework parser) | **1 failed / 113** — the `D-01-F08-1` test | **2 failed / 110** — the same two rows | **KILLED** |
| ML3 | leap-year rule weakened to `year % 4 === 0` (1900/2100 become leap) | 114/114 green | **1 failed / 111** — the impossible-instants table (`1900-02-29`, `2100-02-29` rows) | **KILLED** (by the colocated rows only — see Note N1) |
| ML4 | `minute <= 59` / `second <= 59` bounds dropped | 114/114 green | 112/112 green | **equivalent mutant** — `Date.parse` returns `NaN` for `:60`, so the existing `Number.isFinite` guard still throws `RangeError` (Note N2) |
| ML6 | offset component check disabled (`isRealUtcOffset` → `true`) | 114/114 green | 112/112 green | **equivalent mutant** — `Date.parse` already returns `NaN` for `+24:00`/`+07:60`; the rework only makes the rejection deterministic (Note N2) |
| ML7 | `day >= 1` lower bound dropped (day `00`) | 114/114 green | 112/112 green | **equivalent mutant** — `Date.parse('2026-12-00…')` → `NaN` → `RangeError` (Note N2) |

The gate's requirement — "*one additional mutation control proving the new check bites (e.g. drop
the day-in-month bound or the `hour <= 23` check → the `D-01-F08-1` test and the new colocated
rows fail)*" — is met by ML1 and ML2: both fail the changed test **and** two colocated rows.
Restored copy re-run: QA **114/114**, colocated **112/112**.

## Commands Run (independent reproduction, round 2)

| Command | Result | Evidence (last lines) |
|---|---|---|
| `pnpm install --frozen-lockfile` | PASS | `Scope: all 9 workspace projects` / `Lockfile is up to date, resolution step is skipped` / `Already up to date` / `Done in 496ms using pnpm v10.18.0` |
| `pnpm vitest run --config tests/phase-02/vitest.config.ts f08-review-config-pain-late-helpers` ×3 | **PASS 3/3** | `Test Files 5 passed (5)` / `Tests 114 passed (114)` on all three runs (config 15, pain 36, late 47, barrel 12, property 4) |
| `… -t "D-01-F08-1"` ×3 | **PASS 3/3** | `Tests 1 passed \| 113 skipped (114)` — the previously red test, unedited |
| `node --test …/f08-source-scan.test.mjs` ×3 | **PASS 3/3** | `# tests 26 / # pass 26 / # fail 0 / # skipped 0 / # todo 0` |
| `pnpm vitest run packages/shared/src/review` | PASS | `Test Files 5 passed (5)` / `Tests 112 passed (112)` (F07 47 + F08 65) |
| `pnpm vitest run --config tests/phase-02/vitest.config.ts` ×3 | **PASS 3/3** | `Test Files 39 passed (39)` / `Tests 1995 passed (1995)` on all three runs (round 1: 1994 pass / 1 fail) |
| `node --test tests/f01/*.test.mjs` | PASS | `# tests 75 / # pass 75 / # fail 0` (`src` pin **49** files unchanged) |
| `node --test tests/f04/*.test.mjs` | PASS | `# tests 121 / # pass 121 / # fail 0` |
| `node --test tests/phase-02/f0*/*.test.mjs` | PASS | `# tests 186 / # pass 186 / # fail 0` |
| `pnpm lint` | PASS (exit 0) | `> eslint .` — no findings |
| `pnpm typecheck` | PASS (exit 0) | 8 `typecheck: Done` lines: `apps/api`, `apps/web`, `packages/agent`, `packages/coach-engine`, `packages/fitness`, `packages/planner`, `packages/shared`, `packages/storage` |
| `env -u NODE_ENV pnpm test` | PASS | `Test Files 45 passed (45)` / `Tests 993 passed (993)` |
| `NODE_ENV=development pnpm test` | PASS | `Test Files 45 passed (45)` / `Tests 993 passed (993)` |
| `NODE_ENV=test pnpm test` | PASS | `Test Files 45 passed (45)` / `Tests 993 passed (993)` |
| `NODE_ENV=production pnpm test` | PASS | `Test Files 45 passed (45)` / `Tests 993 passed (993)` |
| `pnpm format:check` | PASS (exit 0) | `Checking formatting...` / `All matched files use Prettier code style!` |
| `pnpm build` | PASS, pinned baseline | `dist/index.html 0.57 kB` / `dist/assets/index-By-q5NCC.css 7.22 kB` / `dist/assets/index-CT6Zp-1k.js 348.14 kB │ gzip: 108.18 kB` / `precache 7 entries (347.71 KiB)` / `apps/web build: Done` |

Delta vs round 1: root `pnpm test` **988 → 993** (the 5 new colocated tests) and QA Phase 02
Vitest **1994 pass / 1 fail → 1995/1995**. The guard pins, the `src` set (**49**) and the barrel
surface (**97**) are unchanged, exactly as R-01 predicted (no new file, no new export).

## Acceptance Criteria Re-confirmation (round 2)

All eight criteria were re-run; the round-1 evidence table above still holds, except AC-F08-6,
which is now green rather than "PASS with 1 red test".

| Criterion | Round-2 result | Evidence |
|---|---|---|
| AC-F08-1 §2.2 table | PASS | `pain.acceptance.test.ts` 36/36 unchanged (no change to `pain.ts`) |
| AC-F08-2 empty / missing character / composition / non-mutation | PASS | `pain.acceptance.test.ts` 36/36 + 10,000 seeded lists |
| AC-F08-3 thresholds from `REVIEW_CONFIG` | PASS | source scan 26/26 ×3, unchanged |
| AC-F08-4 `REVIEW_CONFIG` §6.3 exact + frozen | PASS | `config.acceptance.test.ts` 15/15 unchanged |
| AC-F08-5 table / rounding / clamp / `Date`+ISO | PASS | `late.acceptance.test.ts` 47/47 + probes B/C (5,136 real instants exact) |
| AC-F08-6 `RangeError` for invalid **and** calendar-impossible instants, no clock | **PASS (was red)** | `late.acceptance.test.ts` 47/47 incl. the `D-01-F08-1` test; colocated 20 impossible strings ×2 + the five vectors; probes A/C; clock spy + source-scan purity |
| AC-F08-7 `isLateReview` strict `>` | PASS | `late.acceptance.test.ts` 47/47 + 10,000 seeded cases (code unchanged) |
| AC-F08-8 barrel 7 names + root gauntlet | PASS | barrel 12/12, 97-symbol pin 15/15, `tsc --strict` contract probe exit 0, root gauntlet table above |

## Extra Checks (round 2)

- **security/XSS:** not applicable (no text sink). The untrusted-input path that does exist — the
  echoed value in the `RangeError` message — is still truncated to 64 chars (`MAX_ECHOED_LENGTH`;
  colocated 10 kB test) and the rework added no execution surface beyond a fixed regex and integer
  comparisons. Source scan: no `eval`/`Function`/`require`/dynamic import/`vm`, no `console.`, no
  HTML/DOM access, no credential-shaped identifier.
- **privacy invariants:** no I/O, no network, no storage API, no `process`, no `navigator`, no
  `Date.now`, no `new Date()` (no-arg), no `Math.random`, no timers (source scan 26/26 ×3);
  `late.ts` imports only `./config`.
- **failure modes:** 27 malformed or wrongly typed inputs → `RangeError` in both positions
  (probe B); the impossible-component class is rejected **before** `Date.parse` is consulted, so
  the result no longer depends on the engine's rollover leniency — the substance of
  `D-01-F08-1`.
- **boundaries:** month 0/1/12/13, day 0/1/28/29/30/31/32, `Feb 29` in leap / century-non-leap /
  non-leap years, hour 0/23/24, minute 0/59/60, second 0/59/60, offsets `±00:00`…`±23:59` with
  `±24:00`/`±07:60` rejected — exhaustive over the corpus in probe C.
- **offline / 375 px:** not applicable (pure helpers, no UI, no network).
- **flakiness:** every suite above was run 3× with identical summaries (F08 114/114, QA Phase 02
  1995/1995, source scan 26/26); no retry, no skip, no focus.
- **regression:** `tests/f01` 75/75, `tests/f04` 121/121, Phase 02 `node --test` guards 186/186,
  colocated review tests 112/112, root `pnpm test` 45 files / 993 tests in all four `NODE_ENV`
  values, `pnpm typecheck` 8 `Done`, `pnpm lint`/`format:check` clean, `pnpm build` = pinned
  baseline.

## Defects (round 2)

| Id | Severity | Spec ref | Repro | Expected vs actual |
|---|---|---|---|---|
| — | — | — | — | **No blocker, no major, no minor open.** `D-01-F08-1` is CLOSED (see §Closure of `D-01-F08-1`) |

## Notes (round 2, non-blocking, no action requested)

1. **N1 — the QA acceptance fixture names the five gate vectors; the century-leap boundary is
   pinned by the developer's colocated rows only.** Mutant ML3 (leap rule weakened) survives the
   QA `D-01-F08-1` test but is killed by the colocated impossible-instants table
   (`1900-02-29`, `2100-02-29`). Behaviour is still pinned in the delivered suite (a real
   regression turns `pnpm test` red), so this is a coverage-shape observation, **not a defect**:
   AC-F08-6 names exactly the five vectors the QA fixture holds. If PM wants the QA suite to be
   self-sufficient here, adding `1900-02-29` / `2100-02-29` / `:60` rows to `f08-fixtures.ts` is a
   QA edit that changes no test count — deferred to PM's call, not done in this round (there is
   no defect to close).
2. **N2 — three equivalent mutants, recorded so the numbers are not misread.** ML4 (minute/second
   bounds), ML6 (offset components) and ML7 (`day >= 1`) leave both suites green because
   `Date.parse` already returns `NaN` for those components and the pre-existing
   `Number.isFinite` guard throws `RangeError`. They are defence-in-depth, not untested
   behaviour. Score for the *testable* new checks: 4 non-equivalent mutants, 4 killed (ML1,
   ML2, ML5 by both suites; ML3 by the colocated rows). Mutation score is not a gate criterion
   here; the required control (ML1/ML2) is met.
3. **N3 — no byte diff of the rework is possible.** `review/late.ts` and `review/late.test.ts`
   were never committed (F08 is uncommitted; `B-02-15`), so the rework delta cannot be diffed
   against a baseline. QA substituted structural evidence (mtimes, `git status`, `src` file
   count, import/export surface, `tsc` contract probe, full source read) plus behavioural
   equivalence probes. PM may want the orchestrator's F08 commit and a QA fresh-clone re-check to
   close `B-02-15`, as for F01-F07.
4. **N4 — probe note (QA-side, no product impact).** QA's first corpus run flagged
   `2026-12-06T00:30:00-05:00`; the expectation in QA's probe was wrong (that offset form names
   the *same* instant as `2026-12-06T05:30:00Z`, so `0` is correct). The probe was corrected; the
   implementation was not changed.

## Verdict — QA round 2 (final for rework loop 1)

**PASS WITH NOTES** — `D-01-F08-1` **CLOSED**: the delivered `D-01-F08-1` test flips PASS
**unedited** (3/3 runs), the F08 suite is **114/114** Vitest ×3 and the source scan **26/26** ×3;
the five measured rollover vectors now throw `RangeError` in both argument positions, and an
independent 31,752-instant corpus shows every impossible date/time component rejected while all
5,136 real instants resolve to their exact instant. Scope is exactly R-01's: only `review/late.ts`
and `review/late.test.ts` changed, **no F01 import**, **no signature/export change** (contract
typecheck probe; barrel still 97, `src` still 49), and the accepted grammar was **not narrowed**
(0 of 7,704 `isoDateTimeSchema`-valid Z instants lost; optional-seconds and numeric-offset forms
kept; naive/date-only still rejected). Mutation controls: ML1/ML2/ML5 (day-in-month bound,
`hour <= 23`, full bypass) are killed by the `D-01-F08-1` test + two colocated rows; ML3 by the
colocated rows; ML4/ML6/ML7 are equivalent mutants (Note N2). QA Phase 02 Vitest
**1995/1995** ×3, `node --test` guards **186/186**, `tests/f01` **75/75**, `tests/f04`
**121/121**, and the full root gauntlet (`install --frozen-lockfile`, `lint`, `typecheck` 8
`Done`, `test` 45 files / 993 tests ×4 `NODE_ENV`, `format:check`, `build` = pinned baseline)
reproduced independently. **0 blocker / 0 major / 0 minor open**; four non-blocking notes above.
No test, fixture or guard was edited in this round; no production, config or PM file was touched.
