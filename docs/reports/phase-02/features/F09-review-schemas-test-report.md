# F09 Test Report

## Scope

F09 — Review schemas: `PainEntry`, `RunReview`, `StrengthExerciseReview`, `StrengthReview`,
`NextDayFollowUp`, `WeeklyReview` (`packages/shared/src/review/schemas.ts`, one barrel line, one
colocated test file).

Independence: the QA fixtures and every expected value were written from the F09 card
(REQ-F09-1..9, AC-F09-1..14), `COACH_APP_REVIEW_SPEC.md` §5 + §2.2 and DR-17/DR-18/DR-19
**before** `packages/shared/src/review/schemas.ts` was opened. No value, enum list or oracle is
imported from the implementation under test; the §2.2 pain table is re-derived in
`f09-fixtures.ts` (`expectedPainLevel`) so a wrong schema cannot move both sides together. The
implementation was read afterwards, only to look for coverage gaps (see Notes N2-N4 and the two
added boundary tests).

QA-owned files added (all new, nothing outside `tests/**`):

- `tests/phase-02/f09-review-schemas/f09-fixtures.ts` — fixtures, key sets, §2.2 oracle, assertion helpers, seeded PRNG.
- `tests/phase-02/f09-review-schemas/pain-entry-and-run-review.acceptance.test.ts` — 175 tests (AC-F09-1..8, envelope, failure modes, security, AC-F09-13).
- `tests/phase-02/f09-review-schemas/strength-and-followup.acceptance.test.ts` — 98 tests (AC-F09-9..12, REQ-F09-8, boundaries).
- `tests/phase-02/f09-review-schemas/f09-property.test.ts` — 6 seeded properties, 10,000 cases each.
- `tests/phase-02/f09-review-schemas/f09-barrel.acceptance.test.ts` — 17 tests (REQ-F09-9).
- `tests/phase-02/f09-review-schemas/f09-source-scan.test.mjs` — 20 `node --test` guards (surface, DR-17, purity/privacy, barrel, hygiene).

QA-owned guards adapted (card + DR-31 D + DR-32 C, scoping-only, no assertion lowered):
`tests/f01/workspace-contract.test.mjs`, `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts`,
`tests/phase-02/f04-activity-and-strength-schemas/f04-source-scan.test.mjs` (see
§Guard adaptations for the measured diffs).

## Environment

- clean clone: **no** — F09 is uncommitted (`B-02-16`, DR-32 E). All evidence is working-tree evidence; `git log -1` = `a6adfc0 phase-02: review config, pain and late helpers [F08]`.
- branch: `phase-02-shared-schemas`
- Node v22.19.0, pnpm 10.18.0 (`packageManager` pin satisfied)
- pre-existing working-tree noise not touched: `.commandcode/taste/taste.md` (modified), `.openidea/` (untracked), PM-owned docs (`decisions.md`, `state.md`, `status.md`, `backlog.md`, memory-bank), `packages/shared/src/index.ts` + `review/schemas{,.test}.ts` (developer deliverables).
- determinism: fixed fixtures, fixed instants (`2026-12-06T07:00:00.000Z`), seeded `mulberry32`, no network, no clock, no repository writes in tests.

## Acceptance Evidence

All commands run from the repo root. Suite shorthand:

- `QA-F09` = `pnpm vitest run --config tests/phase-02/vitest.config.ts f09-review-schemas`
- `QA-SCAN` = `node --test tests/phase-02/f09-*/*.test.mjs`

| Criterion | Test or command | Result | Evidence |
|---|---|---|---|
| AC-F09-1 | `pain-entry-and-run-review.acceptance.test.ts` → `AC-F09-1 — runReviewSchema happy paths` (minimal quick review; full review with completion + reason + 1 pain entry + soreness + tank + sleep + note) | PASS | 7 tests; quick review parses with `painLevel: 'none'`, `pain: []`, `challenges: []`; full review round-trips `completion: 'shortened'`, `completionReason: 'time'`, `legSoreness: 2`, `tank: 'little'`, `sleepQuality: 4`, note verbatim |
| AC-F09-2 | same file → `AC-F09-2 — required fields and the skipped-session conditional` | PASS | rpe 1/10 and felt 1/5 accepted; rpe 0/11/6.5/`'6'`/null and felt 0/6/3.5/`'3'`/null rejected on their own paths; null effort rejected with `completion` absent and with each of `as_planned`/`shortened`/`extended`/`stopped_early` (both `feltStrength` + `rpe` paths reported); skipped review with `feltStrength: null`/`rpe: null` parses |
| AC-F09-3 | same file → `AC-F09-3 — completion and completionReason` | PASS | all 5 completion values + all 10 reasons accepted; `shortened`/`extended`/`stopped_early`/`skipped` without a reason rejected on `completionReason`; `as_planned` accepted with and without a reason; absent `completion` accepted; unknown value/reason rejected |
| AC-F09-4 | same file → `AC-F09-4 — challenges` | PASS | `[]` and 4 ids accepted; 5 rejected on `challenges`; duplicate rejected on `challenges`; `'legs_heavy_2'` and the strength id `'grip'` rejected on `challenges.0`; all 16 run ids individually accepted |
| AC-F09-5 | same file → `AC-F09-5 — the pain block bound and the label-needs-entries rule` | PASS | 3 entries accepted / 4 rejected on `pain`; `niggle` + `[]` and `pain` + `[]` rejected on `pain`; `none` + `[]` + `painLevel: 'none'` accepted |
| AC-F09-6 | same file → `AC-F09-6 — the stored painLevel must equal the derived level` + `f09-property.test.ts` (10,000 seeded cases) | PASS | severity 4 stored as `niggle` rejected on `painLevel`; severity 3 + `ache` + `none` as `niggle` accepted; `sharp`, `burning`, `slowed`, `stopped` each rejected as `niggle` and accepted as `pain`; label `niggle` + severity-5 `sharp` matches stored `pain`; the `painLevel` message names the derived level; property: only the derived level ever parses, every other stored level is rejected on `painLevel` or `pain` |
| AC-F09-7 | same file → `AC-F09-7 — note rules` | PASS | 200 chars accepted; 201 and 500 rejected on `note`; C0/C1 stripped while `\n`/`\t` survive; `<script>alert(1)</script>` returned byte-identical; absent note accepted, `null`/number rejected |
| AC-F09-8 | same file → `REQ-F09-1 / AC-F09-8 — painEntrySchema` | PASS | exactly 6 shape keys; all 13 `BODY_AREAS`, all 4 effects, all 3 sides, all 6 characters, all 4 `when` accepted; severity 0/3/4/10 accepted; 11/-1/4.5/`'4'`/null/NaN/true rejected on `severity`; `area: 'elbow'`, unknown + missing `effect`, `character: null`, `when: null` rejected; extra key reported on the parent path with the key name; non-object input never throws |
| AC-F09-9 | `strength-and-followup.acceptance.test.ts` → `AC-F09-9 — strengthExerciseReviewSchema` | PASS | 9 shape keys, no envelope; `repsInReserve`/`extraSetsPossible` with only open sets **and** with `sets: []` rejected on `sets`; accepted with one `done: true` set; bounds 0/4 ok, 5 rejected; `extraSetsPossible` 0/3 ok, 4 rejected; `skipped: true` without `skipReason` rejected on `skipReason`; lone `skipReason` accepted, unknown rejected; `jointDiscomfort` null/absent/`{knee,5}` accepted, severity 11 and `'elbow'` and an extra key rejected; 20 sets ok / 21 rejected; F04 `strengthSetSchema` fields enforced (`sets.0.plannedReps`, `sets.0.weightKg`) |
| AC-F09-10 | same file → `AC-F09-10 — strengthReviewSchema` | PASS | 19 shape keys = envelope + 14; template `A` with 2 exercises + `energyBefore: 2` parses; templates A/B/C accepted; `template: 'D'`, `energyBefore` 0/6/2.5, `strengthFeel` 0/6, `rpe` 0/11 rejected; 4 strength challenges ok, 5/duplicate/run-id `'legs_heavy'` rejected; non-ULID `plannedSessionId`, `2026-13-01`, `lateByHours: -1` rejected; `painLabel: 'pain'` + `[]` rejected on `pain`; 3 pain entries ok / 4 rejected; 30 exercises ok / 31 rejected with a nested `exercises.0.skipReason` error; 500-char note, unknown key, bad `updatedAt` rejected; empty `exercises: []` accepted; tombstoned record accepted |
| AC-F09-11 | same file → `AC-F09-11 — nextDayFollowUpSchema` | PASS | 9 shape keys; `legSoreness: 2` + `['quads','calves']` parses; absent areas, `legSoreness` 0/3 and all 5 areas accepted; `legSoreness` 4/-1/2.5 rejected; `'quad'` rejected on `areas.0`; 6 areas and duplicates rejected on `areas`; non-ULID `strengthReviewId`, `2026-02-30`, extra key rejected; `areas: []` accepted |
| AC-F09-12 | same file → `AC-F09-12 — weeklyReviewSchema` | PASS | 12 shape keys; `weekNo: 12`, `energy: 3`, `motivation: 4` parses; optionals present + absent; `weekNo` 1/104 ok, 0/105/12.5/-1 rejected; `energy`/`motivation` 1/5 ok, 0/6 rejected; `stress: 5.5`, `sleepAvg: 0` rejected; unknown `topChallenge` and strength id rejected, all 16 run ids accepted; 200-char note ok / 500 rejected; control chars stripped, HTML kept as text, extra key rejected |
| AC-F09-13 | `pain-entry-and-run-review.acceptance.test.ts` → `AC-F09-13 — every rejection reports a path and a readable message` (+ every `expectRejects` helper call across all 4 files asserts path array + non-empty message) | PASS | a multiply-invalid review reports ≥ 6 issues, each with a non-empty message; the stable refine paths `pain`, `painLevel`, `completionReason` (and `sets`, `skipReason`, `areas`, `challenges`, `note` elsewhere) are pinned exactly |
| AC-F09-14 | `f09-barrel.acceptance.test.ts` (six values, module identity, six erased types), `f09-source-scan.test.mjs` (no Dexie/IndexedDB, purity, no `z.enum`, barrel line), plus the command matrix below | PASS | barrel surface measured **103** symbols with exactly the six REQ-F09-9 names and all six `*` types absent; `Object.keys(schemas)` = exactly the six; `grep -ri dexie` over `packages apps package.json pnpm-lock.yaml` → no match; `INDEX`-to-module identity holds; `pnpm lint`/`typecheck` (8 `Done`)/`test` ×4/`format:check`/`build` pass |

### Command matrix (reproduced independently; developer numbers not trusted)

| Command | Result |
|---|---|
| `pnpm install --frozen-lockfile` | PASS — `Lockfile is up to date, resolution step is skipped` / `Already up to date` / `Done in 502ms` |
| `QA-F09` ×3 | PASS ×3 — `Test Files 4 passed (4)` / `Tests 296 passed (296)` each run |
| `QA-SCAN` | PASS — `# tests 20` / `# pass 20` / `# fail 0` |
| `pnpm vitest run --config tests/phase-02/vitest.config.ts` (whole phase) | PASS — `Test Files 43 passed (43)` / `Tests 2291 passed (2291)` (was 1995 before F09 QA) |
| `node --test tests/phase-02/f0*/*.test.mjs` | 206/206 (was 186/186) + **one pre-existing suite-level `not ok`**, exit 0 — see `D-01-F09-1` |
| `node --test tests/f01/*.test.mjs` | PASS 75/75 (was 74/75 before the adaptation) |
| `node --test tests/f02/*.test.mjs` | PASS 38/38 |
| `node --test tests/f03/*.test.mjs` | PASS 76/76 |
| `node --test tests/f04/*.test.mjs` | PASS 121/121 (test count unchanged) |
| `node --test tests/f05/*.test.mjs` | PASS 89/89 |
| `node --test tests/f06/*.test.mjs` | PASS 56/56 |
| `node --test tests/f07/*.test.mjs` | PASS 56/56 |
| `pnpm lint` | PASS (exit 0, no findings) |
| `pnpm typecheck` | PASS — 8 `Done` (`apps/api`, `apps/web`, `packages/{agent,coach-engine,fitness,planner,shared,storage}`) |
| `env -u NODE_ENV pnpm test` | PASS — `46 files / 1090 tests` |
| `NODE_ENV=development pnpm test` | PASS — `46 / 1090` |
| `NODE_ENV=test pnpm test` | PASS — `46 / 1090` |
| `NODE_ENV=production pnpm test` | PASS — `46 / 1090` |
| `pnpm format:check` | PASS — `All matched files use Prettier code style!` |
| `pnpm build` | PASS, pinned baseline — `dist/assets/index-CT6Zp-1k.js 348.14 kB │ gzip: 108.18 kB` / `precache 7 entries (347.71 KiB)` / `apps/web build: Done` |

`pnpm vitest run -c tests/phase-02/vitest.config.ts f01-record-envelope-and-ulid` → **206/206**
(was 205/206 with `AC-F01-10` red before the pin extension).

## Guard adaptations (measured red before, green after; scoping-only)

`git diff --stat -- tests/` → 3 files, `+67 / −9`; the new F09 suite is untracked. No assertion
deleted, skipped, focused or loosened; no pattern removed; no test lost in any of the three
files.

### 1. `tests/f01/workspace-contract.test.mjs` — exact recursive `packages/shared/src` pin 49 → **51**

- Red before (measured on the unedited file): `node --test tests/f01/*.test.mjs` → `# tests 75 / # pass 74 / # fail 1`; the failing leaf reported a measured diff of exactly `+ 'review/schemas.test.ts'`, `+ 'review/schemas.ts'`.
- Diff `+16 / −3`: two lines added to the exact set (`review/schemas.test.ts`, `review/schemas.ts`), the F09 title line replaces the F08 title, the floor `>= 49` → `>= 51` with its message, plus the F09 rationale comment. No other assertion touched.
- Green after: `tests/f01` **75/75** (workspace-contract 55 tests, unchanged count).
- Measured set after F09: 51 files = exactly the F08 set + the two F09 files (no file added or removed by QA).

### 2. `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` — exact runtime surface 97 → **103**

- Red before: `f01` suite 205/206, `AC-F01-10` diff = exactly the six REQ-F09-9 schema values.
- Diff `+24 / −0`: a new `F09_EXPORTS` block (the six names) plus `...F09_EXPORTS` inside the existing `toEqual([...].sort())`. The comparison stays an exact set.
- Green after: 206/206. Measured surface = **103**; the six `*` types are absent; an extra export still fails (F01 precedent M-mutants).

### 3. `tests/phase-02/f04-activity-and-strength-schemas/f04-source-scan.test.mjs` — DR-32 A/B adaptation

- Red before: `node --test tests/phase-02/f0*/*.test.mjs` → 185/186, `not ok 22 - AC-F04-9 — single definitions across the package`, leaf `neither module declares a second lap record or a StrengthReview record` with measured `["review/schemas.ts"]` for `/\bstrengthReview/i` and `/\bRunReview\b/`.
- Diff `+36 / −9`, exactly DR-32 B:
  1. `/\blapSchema\b/` and `/\bLapSchema\b/` stay **package-wide and byte-identical** (same `deepStrictEqual(..., [])`, same message).
  2. `/\bstrengthReview/i` and `/\bRunReview\b/` keep the `deepStrictEqual(..., [])` shape but are filtered to the two F04 modules (`domain/activity.ts`, `domain/strength.ts`) — the claim the leaf feeds.
  3. The mandatory DR-10 positive ownership pin is added **inside the same `it(...)`**: `modulesMatching(/export\s+(?:const|type)\s+(?:strengthReviewSchema|StrengthReview|runReviewSchema|RunReview)\b/)` must equal `['review/schemas.ts']`.
  4. Test counts unchanged: `tests/f04` **121/121**, phase-02 guard run **206/206** (186 + the 20 new F09 guard tests).
- No `tests/f04/dependency-contract.test.mjs` action (`B-02-06` closed at F05).

## Mutation controls (throwaway copy in the session scratchpad, repo untouched)

Layout: `packages/shared/src` + `tests/phase-02/f09-review-schemas` + the QA `vitest.config.ts`
copied under the scratchpad, `node_modules` symlinked; baseline in the copy = **296/296**. After
each mutant the file was restored and byte-compared (`diff -q`) against both the saved original
and the repo source — no production file was ever edited in place.

| Mutant (in `review/schemas.ts`) | Result | Verdict |
|---|---|---|
| M1 — derived-`painLevel` refine disabled | 12 failed / 284 passed | killed |
| M2 — `niggle`/`pain`-needs-entries rule disabled | 4 failed / 292 passed | killed |
| M3 — skipped-session conditional dropped (`feltStrength` always required) | 2 failed / 294 passed | killed |
| M4 — completed-set rule for `repsInReserve`/`extraSetsPossible` dropped | 2 failed / 294 passed | killed |
| M5 — `MAX_PAIN_ENTRIES` 3 → 4 | 4 failed / 292 passed | killed |
| M6 — `MAX_CHALLENGES` 4 → 5 | 3 failed / 293 passed | killed |
| G1 — second `export const runReviewSchema` in `domain/strength.ts` (copy) | f04 scan 19/20, `not ok AC-F04-9` | killed (ownership pin) |
| G2 — `export const strengthReviewDraft` in `domain/activity.ts` (copy) | f04 scan 19/20 | killed (scoped pattern) |
| G3 — second `export const lapSchema` in `review/schemas.ts` (copy) | f04 scan 19/20 | killed (lap patterns still package-wide) |

Methodology note: my first G2 attempt appended a **comment** containing `strengthReview` and
survived — correct behaviour, because the scan strips comments before matching. Re-run with real
code, G2 was killed. 6 schema mutants + 3 guard mutants = **9 non-equivalent mutants / 9 killed**.

## Extra Checks

- **security/XSS:** HTML/script payloads (`<script>alert(1)</script>`, `"><img src=x onerror=…>`, `javascript:…`, `${process.exit(1)}`, backticks) are accepted as **plain text** and stored byte-identical in `RunReview.note`, `StrengthReview.note`, `WeeklyReview.note` — nothing is escaped, parsed or executed; `schema.ts` has no execution path (`eval`, `new Function`, `require`, dynamic `import`, `vm`) per the source scan. Control characters are stripped (C0+C1 except `\n`/`\t`); 200 vs 201 vs 500 vs 10,000 chars pin the bound.
- **oversized / hostile input:** 1,000-element challenge array, 4-element pain array, 500-char note, 10,000-char note all rejected; `safeParse` on `null`/`undefined`/number/string/array/boolean/function/Promise returns a failure without throwing; an own `__proto__` key from parsed JSON is rejected and `Object.prototype` stays clean; the input object is never mutated.
- **privacy invariants:** no I/O, network (`fetch`/`XMLHttpRequest`/`WebSocket`/`sendBeacon`), storage (`localStorage`/`sessionStorage`/`indexedDB`/`document.cookie`), logging, `process`, `navigator`, clock (`Date.now`, `new Date(`), randomness (`Math.random`), `crypto` or timers in `review/schemas.ts`; **no Dexie/IndexedDB import anywhere in `packages/shared/src`** and no Dexie reference in any manifest or the lockfile; `packages/shared/package.json` is unchanged (`zod ^4.6.7` only); no manifest/lockfile diff.
- **offline / 375 px:** not applicable — no UI in this feature (the card says so explicitly; forms/offline belong to Phase 7B/7C).
- **regression (current + earlier phases):** root `pnpm test` 46 files / 1090 tests ×4 `NODE_ENV`; all seven Phase 01 `node --test` suites green (`f01` 75, `f02` 38, `f03` 76, `f04` 121, `f05` 89, `f06` 56, `f07` 56); whole Phase 02 QA Phase-02 Vitest **2291/2291**; phase-02 `node --test` guards **206/206** (plus `D-01-F09-1`).
- **flakiness:** the F09 Vitest suite was run 3× (296/296 each) and the F09 source scan 3× (20/20 each); the phase-02 guard run was executed 3× with identical results. No flaky test found; nothing retried until green.
- **structural purity of the module:** six runtime exports exactly, six `z.infer` type aliases exactly, no `z.enum` (one definition per enum, DR-17), `strengthSetSchema`/`strengthSkipReasonSchema`/`strengthTemplateSchema` imported from F04, all F07 enum schemas imported, `derivePainLevel` imported from `./pain` (not re-implemented, `painSeverityMin`/`niggleMax` never re-read), `recordBaseShape` embedded, envelope fields never re-declared, `safeTextSchema(<200>)` on all three notes (a named `MAX_NOTE_LENGTH = 200` constant is accepted and its value pinned), strict objects only, no `.passthrough/.strip/.loose/.catchall/z.object/zod-mini/z.coerce/.default`, no `any`, no TS suppression.

## Defects

| Id | Severity | Spec ref | Repro | Expected vs actual |
|---|---|---|---|---|
| D-01-F09-1 | minor | `AGENTS.md` test rules / AC-F02-10 (F02 guard), DR-21; **pre-existing, not caused by F09** | `node --test tests/phase-02/f02-units-and-date-helpers/f02-source-scan.test.mjs` (standalone or via `tests/phase-02/f0*/*.test.mjs`) | Expected: the four `AC-F02-10 — the four contracted modules exist` assertions (`units/pace.ts`, `units/duration.ts`, `date/local-date.ts`, `date/week.ts` exist) execute. Actual: the suite throws at definition time, `TypeError: it.each is not a function` (Node's `node:test` has no `it.each`; `typeof it.each === 'undefined'` on v22.19.0), so the four assertions have never run since the F02 commit `716c708`. Evidence: `not ok 12 - AC-F02-10 …`, `error: 'it.each is not a function'`, while the run summary still prints `# tests 206 / # pass 206 / # fail 0` and exits 0 — `node:test` does not count a suite-definition error in `# fail`. This is why earlier "186/186" guard claims were technically inaccurate. Fix (QA-owned file, one-line class): replace `it.each(MODULES)(…)` with a `for` loop of `it(…)` (test count for that file rises 8 → 11). **Not fixed in this run**: the file is outside the three adaptations authorized for F09 (card + DR-32), and editing a QA guard needs the PM's written confirmation (DR-10 rule 1/2). No production impact; the four modules exist and are covered by other guards. Recommended: authorize the fix at the F09 gate or in F10 (QA-owned, makes assertions run — stricter, not weaker). |

**0 blocker, 0 major, 1 minor.** The developer's three reported red pins
(`tests/f01/workspace-contract.test.mjs`, `tests/phase-02/.../barrel.test.ts`, and the card-omitted
`tests/phase-02/f04-.../f04-source-scan.test.mjs`) are all resolved by the scoping-only
adaptations above; the developer correctly did not edit `tests/**`.

## Notes (no defect, no action for F09)

| # | Note |
|---|---|
| N1 | **Red-first evidence.** The F09 suites were written from the card before `review/schemas.ts` was read, but the developer had already delivered the implementation, so they could not be red-first against missing behaviour. The tests' bite is proven instead by the 9/9 killed mutants (M1-M6 are the safety-critical rules). My first execution of the new suites showed 12 failures — all of them my own harness bugs (a missing schema argument in 8 calls) and 4 assertion-ordering bugs (unsorted expected key list), fixed in my own files before any verdict was formed. No product assertion was changed to match observed output. |
| N2 | **`painLabel: 'none'` with pain entries is accepted** when `painLevel` follows the entries. REQ-F09-3/§2.2 state only one direction ("a `niggle`/`pain` label requires ≥ 1 entry"), so the reverse rule is deliberately absent. Pinned as accepted so a later tightening is a visible card decision. The Phase 7B form must not produce that combination (it derives both fields). |
| N3 | **`skipReason` without `skipped: true`, and `completionReason` with `as_planned`, are accepted** — both literal readings of REQ-F09-4/§3.1 and REQ-F09-3/§2.1 (single-direction rules). Not pinned as required behaviour beyond acceptance; a later reverse rule needs its own card line. |
| N4 | **F09 is uncommitted** (`B-02-16`): every number here is working-tree evidence. The fresh-clone re-check (DR-31 C route) still applies after the authorized commit. |
| N5 | **`node:test` masks suite-definition errors** (`# fail 0` + exit 0 with a `not ok` suite line). Standing QA practice should grep for `not ok` and check the exit-free summary is not hiding a definition error; that is how `D-01-F09-1` surfaced. |
| N6 | **Property-test case count:** 10,000 seeded cases per property (50,000 total across the 5 pain/note/bound properties + the 10,000-case strength property = 60,000 generated cases), matching the phase convention for engine-grade invariants; the suite runs in ~2.2 s. |
| N7 | The three F09 guard adaptations were measured **red before** the edit (recorded above) and the F04 adaptation is the DR-32 form: patterns kept, lap patterns package-wide, positive ownership pin added, test counts unchanged (121/121, 186 → 206 including the 20 new F09 guard tests). |

## Verdict

**PASS WITH NOTES**

All 14 acceptance criteria PASS with automated evidence; 296 Vitest + 20 `node --test` new F09
assertions; 9/9 mutation controls killed; full root command matrix green (install, lint, 8-Done
typecheck, `pnpm test` ×4 `NODE_ENV` at 46/1090, format, build at the pinned baseline). 0 blocker,
0 major, 1 minor — `D-01-F09-1` is a pre-existing F02 QA-guard defect (silent `it.each` crash in
`tests/phase-02/f02-.../f02-source-scan.test.mjs`), reported for PM authorization rather than
fixed outside this feature's authorized scope.
