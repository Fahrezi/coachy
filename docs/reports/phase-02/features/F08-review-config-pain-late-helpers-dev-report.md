# F08 Developer Report

## Task
F08 — `REVIEW_CONFIG`, `derivePainLevel`, `computeLateByHours`, `isLateReview`

## Files Changed
- `packages/shared/src/review/config.ts` (new) — `REVIEW_CONFIG`: the Review §6.3 object verbatim
  (`lateReviewMaxDays: 7`, `lateAfterHours: 12`, `pain`, `challenge`, `strength`, `readiness`),
  `Object.freeze`d at every level (outer object, the four nested objects, the
  `reduceWeightPct: [5, 10]` pair), plus the erased `ReviewConfig = typeof REVIEW_CONFIG` type.
  No extra key, no helper, no constant beyond the object and the type.
- `packages/shared/src/review/pain.ts` (new) — the structural `PainEntryLike`, `PainLevel =
  PainLabel` (F07), and `derivePainLevel(entries)`: `none` for `[]`, `pain` when any entry is
  escalating, `niggle` otherwise. The severity threshold is read from
  `REVIEW_CONFIG.pain.painSeverityMin`; the two escalating character/effect sets are the only
  place the character/effect names appear in the module (typed with `satisfies` against the F07
  character/effect enums, so a renamed id fails `pnpm typecheck`). No mutation, never throws,
  `character: undefined | null` never escalates, `area`/`side`/`when`/the user label are not read.
- `packages/shared/src/review/late.ts` (new) — `computeLateByHours(sessionEnd, reviewedAt)` (ms
  difference / 3 600 000, rounded to 2 decimals, clamped to `0` when `reviewedAt <= sessionEnd`,
  no clock) and `isLateReview(lateByHours, config = REVIEW_CONFIG)` (strict `>`, so exactly 12 is
  not late; negative/`NaN` are `false`). Invalid instants throw `RangeError`.
- `packages/shared/src/index.ts` — three added re-export lines (`./review/config`,
  `./review/late`, `./review/pain`) in the existing sorted order. Four new runtime exports
  (`REVIEW_CONFIG`, `derivePainLevel`, `computeLateByHours`, `isLateReview`): barrel 93 → **97**.
  `ReviewConfig`, `PainEntryLike` and `PainLevel` are erased types and add nothing at runtime.
- `packages/shared/src/review/config.test.ts` (new) — 8 colocated tests.
- `packages/shared/src/review/pain.test.ts` (new) — 19 colocated tests.
- `packages/shared/src/review/late.test.ts` (new) — 33 colocated tests.
- `docs/reports/phase-02/features/F08-review-config-pain-late-helpers-dev-report.md` (this file).

No other file was touched (`git status --short` shows only the seven files above, plus the
pre-existing `.commandcode/taste/taste.md` modification and `.openidea/`, neither read nor
edited). No dependency, lockfile, config, root script, `tests/**` or PM-owned file changed.

## How To Run
```sh
pnpm install --frozen-lockfile
pnpm vitest run packages/shared/src/review     # the colocated review tests (107; F08 adds 60)
pnpm lint
pnpm typecheck
pnpm test                                      # run with NODE_ENV unset/development/test/production
pnpm format:check
pnpm build
```

## Tests Added
`packages/shared/src/review/config.test.ts` (8 tests)
- REQ-F08-1 / AC-F08-4: `REVIEW_CONFIG` deep-equals the Review §6.3 object written out in the test;
  exact top-level key set (six keys, no extra, no missing); exact key set of `pain`, `challenge`,
  `strength`, `readiness`; the spec's numbers incl. `upperStepKg: 2.5`, `lowerStepKg: 5`,
  `reduceWeightPct` deep-equal `[5, 10]` and length 2, `loadRatioAmber: 1.3`.
- AC-F08-4 failure mode: `Object.isFrozen` true for the outer object, all four nested objects and
  the `reduceWeightPct` array; assigning `lateAfterHours`, assigning `pain.painSeverityMin` and
  `push`ing to `reduceWeightPct` all throw `TypeError` in strict mode, and the values stay
  unchanged afterwards.
- REQ-F08-6: `REVIEW_CONFIG` typed as `ReviewConfig` and re-exported from the barrel as the same
  binding.

`packages/shared/src/review/pain.test.ts` (19 tests)
- AC-F08-1: every row of the §2.2 table — severity 3 + `ache` + `none` → `niggle`; severity 4 →
  `pain`; severity 2 + `sharp` → `pain`; severity 1 + `slowed` → `pain`; severity 2 + `stopped` →
  `pain`; severity 1 + `burning` → `pain`; severity 3 + `changed_form` → `niggle`; severity 0 +
  `none` → `niggle`.
- AC-F08-2: `derivePainLevel([]) === 'none'`; missing / `undefined` / `null` character never
  escalates (and the severity rule still fires with a `null` character); one escalating entry
  among three non-escalating ones → `pain` at every position (first, middle, last), all-quiet →
  `niggle`; `area`/`side`/`when`/`painLabel` on an entry are ignored; the input list and its
  entries are not mutated (deep-frozen input, compared against a copy).
- AC-F08-3 (behavioural half): exhaustive scans over the F07 `PAIN_CHARACTERS` and `PAIN_EFFECTS`
  lists — exactly `sharp`/`burning` and exactly `slowed`/`stopped` escalate.
- Boundaries: severity `REVIEW_CONFIG.pain.painSeverityMin - 1` vs the threshold itself.
- Failure modes: `NaN`, `-5`, `4.5`, `Infinity` severities and an entry without a character never
  throw; returns a `PainLabel` value (`PainLevel` is assignable to `PainLabel`).
- REQ-F08-6: `derivePainLevel` re-exported from the barrel as the same binding.

`packages/shared/src/review/late.test.ts` (33 tests)
- AC-F08-5: 15-row table — identical instants → 0; 1 s and 1 h before the session end → 0; 12 h →
  12; 12 h 30 min → 12.5; 7 days → 168; 1 minute → 0.02; 12 h 30 min 30 s → 12.51; 1 ms → 0;
  `Date`/`Date`, `Date`/ISO and ISO/`Date` mixes; a numeric offset (`+07:00`) equals its UTC
  form; 30 days → 720. Plus: the result never carries more than two decimals
  (`Number(late.toFixed(2)) === late`, 7 minutes → 0.12).
- AC-F08-6: `RangeError` when either argument is `'not-a-date'`, `''`, `'   '`,
  `'2026-13-45T99:99:99Z'`, `'2026-12-06'`, a naive `'2026-12-06T05:30:00'`, a lowercase `z`,
  `new Date('x')`, `new Date(NaN)`, `null`, `undefined` or `123`. `vi.spyOn(Date, 'now')` is not
  called by `computeLateByHours`.
- AC-F08-7: `isLateReview` table — `-12`, `-1`, `0`, `11.99`, `12`, `NaN` → `false`; `12.01`,
  `12.5`, `13`, `168` → `true`; the threshold is read from `REVIEW_CONFIG.lateAfterHours`; a custom
  config (`lateAfterHours: 6`) is honoured (6 → `false`, 6.01 → `true`, 12.5 → `true`); composed
  with `computeLateByHours`, exactly 12 h is not late and 13 h is.
- REQ-F08-6: `computeLateByHours` and `isLateReview` re-exported from the barrel as the same
  bindings.

## Commands Run
| Command | Result | Last output lines |
|---|---|---|
| `pnpm install --frozen-lockfile` | PASS | `Scope: all 9 workspace projects` / `Lockfile is up to date, resolution step is skipped` / `Already up to date` / `Done in 508ms using pnpm v10.18.0` |
| `pnpm vitest run packages/shared/src/review` | PASS (107/107) | `✓ src/review/config.test.ts (8 tests)` / `✓ src/review/pain.test.ts (19 tests)` / `✓ src/review/late.test.ts (33 tests)` / `Test Files 5 passed (5)` `Tests 107 passed (107)` |
| `pnpm lint` | PASS (exit 0) | `> eslint .` — no findings |
| `pnpm typecheck` | PASS (8 `Done`, exit 0) | `apps/api: Done`, `apps/web: Done`, `packages/agent: Done`, `packages/coach-engine: Done`, `packages/fitness: Done`, `packages/planner: Done`, `packages/shared: Done`, `packages/storage: Done` |
| `env -u NODE_ENV pnpm test` | PASS | `Test Files 45 passed (45)` / `Tests 988 passed (988)` |
| `NODE_ENV=development pnpm test` | PASS | `Test Files 45 passed (45)` / `Tests 988 passed (988)` |
| `NODE_ENV=test pnpm test` | PASS | `Test Files 45 passed (45)` / `Tests 988 passed (988)` |
| `NODE_ENV=production pnpm test` | PASS | `Test Files 45 passed (45)` / `Tests 988 passed (988)` |
| `pnpm format:check` | PASS (exit 0) | `Checking formatting...` / `All matched files use Prettier code style!` |
| `pnpm build` | PASS | `apps/web build: precache 7 entries (347.71 KiB)` / `apps/web build: files generated` / `apps/web build: dist/sw.js` / `apps/web build: Done` |

Baseline delta: F07 ended at 42 files / 928 tests; F08 adds 3 test files / 60 tests → 45 / 988.

Informational (QA-owned suites, **not** edited by me — see Known Gaps):
| Command | Result | Last output lines |
|---|---|---|
| `node --test tests/f01/*.test.mjs` | 74/75 (1 expected red pin) | `not ok 5 - src contains only .ts files in the Phase 02 plan layout (F01 + F02 + F03 + F04 + F05 + F06 + F07 set, extended per feature)` (+ the two subtests of `not ok 6 - packages/shared — DR-14 positive pinning`, same cause) |
| `pnpm vitest run --config tests/phase-02/vitest.config.ts` | 1880/1881 (1 expected red pin) | `FAIL f01-record-envelope-and-ulid/barrel.test.ts > AC-F01-10 — public barrel exports > exports exactly the contracted runtime surface (plus ULID_LENGTH), nothing extra`; measured diff `+ "REVIEW_CONFIG" / + "computeLateByHours" / + "derivePainLevel" / + "isLateReview"` (93 → 97) |

## Assumptions
- **The card's Interface Contract is implemented verbatim**, including `type ReviewConfig =
  typeof REVIEW_CONFIG`, which pins the §6.3 **literals** (`lateAfterHours: 12`, …). Consequence:
  a caller that wants a *different* threshold must cast (`{ ...REVIEW_CONFIG, lateAfterHours: 6 }
  as unknown as ReviewConfig` — a single `as ReviewConfig` is a TS2352 error because `6` and `12`
  do not overlap). My `isLateReview` custom-config test does exactly that, so AC-F08-7's "a custom
  config object is honoured" is pinned at runtime without widening the contracted signature. If PM
  prefers an un-castable custom config, the parameter type would have to widen (e.g.
  `Pick<ReviewConfig, 'lateAfterHours'>`); that is a contract change and needs a card line.
- **`computeLateByHours` accepts only unambiguous instants**: a `Date`, or an ISO-8601 date-time
  with an explicit `Z` **or** a numeric offset (`+07:00`). A naive timestamp
  (`2026-12-06T05:30:00`) and a date-only string (`2026-12-06`) throw `RangeError` instead of
  being read in the host timezone — otherwise the same input would yield different hour counts on
  different machines, and the package is required to be deterministic. Both accepted forms parse
  through `Date.parse` on a fixed instant, so no host `TZ` is consulted. The card says "a `Date`
  or a UTC ISO-8601 string"; I read the naive/date-only forms as "not a UTC instant", and I did
  **not** import `isoDateTimeSchema` (F01 `primitives`) for the check because REQ-F08-5 limits
  these modules to each other plus the F07 imports.
- **`pain.ts` imports three of the four F07 names the card allows**: `painCharacterSchema`,
  `painEffectSchema` (used for the `satisfies` pins on the two escalating sets) and the erased
  `PainLabel` type. `painLabelSchema` is not imported: nothing in `derivePainLevel` needs the
  schema at runtime, and `PainLevel = PainLabel` already ties the return type to it (a wrong
  returned label fails `pnpm typecheck`). The escalating sets are `ReadonlySet<string>` constants
  typed with `satisfies readonly PainCharacterId[]` / `readonly PainEffectId[]`, where the id
  unions are derived from `painCharacterSchema.options` / `painEffectSchema.options` — no zod
  import, no extra F07 export.
- **`derivePainLevel` trusts its typed input**: `NaN` and negative severities do not escalate
  (they fall through to `niggle`), `Infinity` escalates, `[]` returns `none`, and a non-array is
  out of contract (the card says so). It never throws.
- **`isLateReview` validates nothing**: `NaN` and negatives compare `false` naturally, and a
  config whose `lateAfterHours` were `NaN` would also return `false`. No zod parse on the internal
  typed parameter (no external input reaches this helper in Phase 2).
- **`late.ts` truncates the echoed value** in its `RangeError` message (`value.slice(0, 64)` then
  `JSON.stringify`) so a huge malformed string cannot produce a huge error message (AGENTS.md
  untrusted-input rule).
- **The three colocated test files import the barrel (`../index`)** for the REQ-F08-6
  re-export/identity assertions, because `packages/shared/src/index.test.ts` is not in F08's
  allowed files. No new file beyond the three source + three test files was created, which keeps
  the `packages/shared/src` set at the card's **49** files.

## Known Gaps
1. `tests/f01/workspace-contract.test.mjs` is red on its recursive exact `packages/shared/src`
   file-set pin (43 files). Measured set after F08: **49** files = the card's 43 → 49 figure, i.e.
   the 43 F07 files plus `review/config.ts`, `review/pain.ts`, `review/late.ts`,
   `review/config.test.ts`, `review/pain.test.ts`, `review/late.test.ts`. The exact set QA pins:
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
   src/review/pain.test.ts, src/review/pain.ts, src/review/translation.en.test.ts,
   src/review/translation.en.ts, src/text.test.ts, src/text.ts, src/ulid.test.ts, src/ulid.ts,
   src/units/barrel.test.ts, src/units/duration.test.ts, src/units/duration.ts,
   src/units/pace.test.ts, src/units/pace.ts
   ```
2. `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` is red on the exact runtime-surface
   pin (93 symbols). Measured now: **97** symbols — 93 + the four REQ-F08-6 runtime exports
   `REVIEW_CONFIG`, `derivePainLevel`, `computeLateByHours`, `isLateReview` (the measured diff is
   exactly those four names). `ReviewConfig`, `PainEntryLike` and `PainLevel` are erased types, as
   the card states.
   Both pins are QA-owned; I did not edit `tests/**` (DR-10 rule 1 / DR-14 item 5). No other QA
   assertion moved (1880 of 1881 pass; `tests/f04/dependency-contract.test.mjs` stays green).
3. `packages/shared/src/review/config.test.ts` writes the §6.3 object out again in the test — a
   deliberate second copy so a changed threshold fails, not derived from the module.
4. `.commandcode/taste/taste.md` was already modified in the working tree (and `.openidea/`
   already untracked) when I started; I did not read or edit either.
5. No mutation run was performed by me (QA owns mutation controls). The tests pin the exact §6.3
   object and its key sets, every §2.2 table row, the exhaustive escalating character/effect sets,
   the severity boundary, and the exact late/is-late edges, so a wrong threshold, a wrong
   character in the trigger set, or a `>=` instead of `>` fails.
6. `derivePainLevel` gains no `config` parameter in this phase (card Risks/Notes); only
   `isLateReview` accepts one, as contracted.

## Safety-Critical Code To Review
- `packages/shared/src/review/pain.ts` — this is the conservative pain rule (Review §1.5, §2.2)
  that feeds readiness `red` (Review §6.1) and rule R15 `pain_escalation`: the derived level
  overrides what the user picked, so a missed escalation is a safety-relevant under-reaction.
  Adversarial/boundary coverage added: every §2.2 table row, severity threshold −1 vs threshold,
  missing/`null`/`undefined` character, exhaustive scans over the F07 character and effect ids
  proving exactly `sharp`/`burning` and `slowed`/`stopped` escalate, one triggering entry at every
  position among non-triggering ones, empty list, `NaN`/negative/`Infinity` severities, and
  immutability of the caller's array (deep-frozen input).
- `packages/shared/src/review/late.ts` — the late-review clock decides whether a review is flagged
  late (Review §4) and the 7-day window in Phase 7B/8 will build on `lateByHours`; a wrong
  threshold comparison would silently mark reviews on time. Boundary/failure coverage: exactly 12 h
  is not late, 12.01 is; anything before or at the session end clamps to 0; 2-decimal rounding;
  `RangeError` on 12 classes of invalid instant in both argument positions (incl. naive and
  date-only strings that would otherwise be host-timezone dependent); `Date.now()` asserted
  uncalled.
- `packages/shared/src/review/config.ts` — the single owner-editable threshold object all later
  review rules read; frozen at every level (mutation attempts asserted to throw `TypeError`), exact
  §6.3 key set pinned in both directions.
- Purity of all three modules: no I/O, no network, no `console.`, no `eval`, no `Date.now()`, no
  randomness, no `any`, no new dependency.

---

# Rework Round 1 — `D-01-F08-1` (instruction R-01)

## Scope
Fixed only what R-01 asked: `computeLateByHours` now rejects an instant whose **written**
components are not a real Gregorian calendar date or not a real time of day, for both the `Z`
and the numeric-offset form, throwing `RangeError` in either argument position
(REQ-F08-3 + PM clarification at the gate, AC-F08-6, DR-30 B).

## Files Changed
- `packages/shared/src/review/late.ts` — module-local component validation (~30 lines + helpers),
  no new export, no new file, no F01 import, no signature change:
  - `ISO_INSTANT_PATTERN` now captures year/month/day/hour/minute/second (optional) and the
    designator. **The accepted grammar is unchanged** — `Date`, or an ISO instant with `Z` or a
    numeric offset; naive timestamps and date-only strings still throw; the seconds field stays
    optional (`2026-12-06T17:30Z` still resolves to its UTC instant).
  - `parseUtcInstantMs` parses the captured components **as written** and rejects (before
    `Date.parse` is called) unless `isRealCalendarInstant(...)` and `isRealUtcOffset(...)` hold.
  - `isRealCalendarInstant`: month `1-12`, day `1..daysInMonth(year, month)`, `hour <= 23`,
    `minute <= 59`, `second <= 59`.
  - `daysInMonth` / `isLeapYear`: 31 / 30 for Apr, Jun, Sep, Nov; February 28 or 29 by the
    Gregorian rule `(y % 4 === 0 && y % 100 !== 0) || y % 400 === 0` (so 1900/2100 are not leap,
    2000/2024 are).
  - `isRealUtcOffset`: `Z`, or `±hh:mm` with `hh <= 23` and `mm <= 59` (already rejected by
    `Date.parse` as `NaN`, so no grammar narrowing — a malformed offset now fails at the same
    `RangeError` site and message instead of at the `Number.isFinite` check).
  - `invalidInstant(name, value)` helper keeps the **same** message text and the existing
    `value.slice(0, 64)` truncation (`MAX_ECHOED_LENGTH`) — the untrusted-input rule stands.
  - Unchanged: `RangeError` type, clamp at `0`, 2-decimal rounding, no clock read, strict `>` in
    `isLateReview`, purity, runtime exports (`computeLateByHours`, `isLateReview` only).
  - No literal threshold is compared anywhere (all bounds are named constants; the AC-F08-3 scan
    `/[<>]=?\s*12\b/` stays green) and no `new Date(` was added.
- `packages/shared/src/review/late.test.ts` — 5 new colocated tests (33 → **38**), plus the two
  fixture lists `CALENDAR_IMPOSSIBLE_INSTANTS` (20 strings) and `REAL_INSTANTS` (9 strings).
- `docs/reports/phase-02/features/F08-review-config-pain-late-helpers-dev-report.md` (this
  section).

Nothing else was touched: `packages/shared/src/index.ts`, `review/config.ts`, `review/pain.ts`,
`primitives.ts`, `tests/**`, root configs, `pnpm-lock.yaml` and `scripts/**` are untouched
(`git status --short` shows the same file set as at the F08 build, with only the three files
above changed by me). No new export, no new file under `packages/shared/src` (src pin stays
**49**, barrel pin stays **97**).

## Tests Added (colocated, `packages/shared/src/review/late.test.ts`)
1. `throws RangeError for an instant whose calendar date or time of day does not exist` — 20
   strings × both argument positions: `2026-02-30T10:00:00Z`, `2026-02-29T10:00:00Z` (non-leap
   year), `2026-04-31` / `2026-06-31` / `2026-09-31` / `2026-11-31`, `2026-02-30T10:00:00+07:00`
   (numeric-offset form), `1900-02-29` and `2100-02-29` (century non-leap), `2026-12-00`,
   `2026-00-10` (day/month 0), `2026-13-01` (month outside 1-12), `2026-12-06T24:00:00Z`,
   `T24:00:00+07:00`, `T24:00:00-05:00`, `T10:60:00Z`, `T10:00:60Z`, `T25:00:00+07:00`, and
   offset-component cases `+24:00` / `+07:60`.
2. `never rolls an impossible instant over to a neighbouring instant` — the five exact vectors QA
   measured in `D-01-F08-1` (Feb 30 → was 96, Feb 29 → was 120, Apr 31 → was 96, Feb 30 `+07:00`
   → was 103, `24:00:00Z` → was 12) asserted to throw `RangeError`.
3. `accepts a leap day, a month end and the last second of a day` — valid leap days
   `2024-02-29T10:00:00Z` → 24 h to `2024-03-01T10:00:00Z`, `2024-02-29T10:00:00+07:00` →
   `2024-03-01T03:00:00Z` → 24 h, `2000-02-29T00:00:00Z` → 24 h, plus the 9 `REAL_INSTANTS`
   (leap days, month ends, `2026-12-31T23:59:59Z`, `2026-01-01T00:00:00Z`) accepted in both
   argument positions and yielding `0` against themselves — the grammar was **not** narrowed.
4. `keeps the accepted grammar: the seconds field stays optional` — `2026-12-06T05:30Z` →
   `2026-12-06T17:30Z` is 12 h, and the no-seconds/millis mix is 12 h.
5. `truncates the echoed value in the RangeError message` — a 10 kB malformed string throws
   `RangeError` with a message under 200 characters that still names `reviewedAt` (untrusted
   input stays bounded).

## Commands Run
| Command | Result | Last output lines |
|---|---|---|
| `pnpm install --frozen-lockfile` | PASS | `Scope: all 9 workspace projects` / `Lockfile is up to date, resolution step is skipped` / `Already up to date` / `Done in 623ms using pnpm v10.18.0` |
| `pnpm vitest run packages/shared/src/review` | PASS (112/112) | `✓ src/review/late.test.ts (38 tests)` / `Test Files 5 passed (5)` / `Tests 112 passed (112)` (was 107) |
| `pnpm lint` | PASS (exit 0) | `> eslint .` — no findings |
| `pnpm typecheck` | PASS (8 `Done`, exit 0) | `packages/shared typecheck: Done` + `apps/api`, `apps/web`, `packages/agent`, `packages/coach-engine`, `packages/fitness`, `packages/planner`, `packages/storage` `Done` |
| `env -u NODE_ENV pnpm test` | PASS (45 files / 993) | `Test Files 45 passed (45)` / `Tests 993 passed (993)` (was 988 → +5) |
| `NODE_ENV=development pnpm test` | PASS | `Tests 993 passed (993)` |
| `NODE_ENV=test pnpm test` | PASS | `Tests 993 passed (993)` |
| `NODE_ENV=production pnpm test` | PASS | `Tests 993 passed (993)` |
| `pnpm format:check` | PASS (exit 0) | `Checking formatting...` / `All matched files use Prettier code style!` |
| `pnpm build` | PASS, pinned baseline | `dist/index.html 0.57 kB` / `dist/assets/index-By-q5NCC.css 7.22 kB` / `dist/assets/index-CT6Zp-1k.js 348.14 kB │ gzip: 108.18 kB` / `precache 7 entries (347.71 KiB)` / `apps/web build: Done` |
| `pnpm vitest run --config tests/phase-02/vitest.config.ts f08-review-config-pain-late-helpers` (×3) | PASS 3/3 | `Test Files 5 passed (5)` / `Tests 114 passed (114)` on all 3 runs — **the `D-01-F08-1` test now passes unedited** (`late.acceptance.test.ts (47 tests)`) |
| `node --test tests/phase-02/f08-review-config-pain-late-helpers/f08-source-scan.test.mjs` (×3) | PASS 3/3 | `# tests 26` / `# pass 26` / `# fail 0` |

Informational (QA-owned, **not** edited by me):
| Command | Result | Last output lines |
|---|---|---|
| `pnpm vitest run --config tests/phase-02/vitest.config.ts` | PASS | `Test Files 39 passed (39)` / `Tests 1995 passed (1995)` (was 1994 pass / 1 fail) |
| `node --test tests/f01/*.test.mjs` | PASS 75/75 | `# tests 75` / `# pass 75` / `# fail 0` (`src` pin still **49** files) |
| `node --test tests/f04/*.test.mjs` | PASS 121/121 | `# tests 121` / `# pass 121` / `# fail 0` |
| `node --test tests/phase-02/f0*/*.test.mjs` | PASS 186/186 | `# tests 186` / `# pass 186` / `# fail 0` |

Baseline delta: F08 build was 45 files / 988 tests; rework 1 adds 5 colocated tests → 45 / **993**.

## Assumptions
- **Offsets are component-checked too** (`±hh:mm` with `hh <= 23`, `mm <= 59`). R-01 named the
  date/time components; an offset of `+24:00` or `+07:60` is likewise not a real designator, and
  `Date.parse` already returned `NaN` for it, so this narrows nothing that was previously
  accepted — it only makes the rejection deterministic and independent of the engine's offset
  leniency.
- **Lower bounds** (`hour/minute/second >= 0`, `day >= 1`, `month >= 1`) — the digits are
  unsigned, so only `day >= 1` and `month >= 1` can actually fail; both are enforced, so
  `T00:00:00Z` is still valid and `2026-12-00` / `2026-00-10` throw.
- **Seconds stay optional and 0 when omitted** (`secondText === undefined ? 0 : Number(...)`,
  annotated `string | undefined` so the `=== undefined` check compiles under `strict`):
  `2026-12-06T17:30Z` keeps resolving to its UTC instant, as it did before the rework.
- **No F01 import** (REQ-F08-5): the bounds, `daysInMonth` and the leap-year rule are reimplemented
  locally inside `late.ts`; `isoDateTimeSchema`/`isRealCalendarDate` are not imported, and the
  `f08-source-scan.test.mjs` import scan stays green unedited.
- **Hours arithmetic unchanged**: `(ms difference) / 3 600 000` rounded to 2 decimals; only
  the accepted-input set changed.

## Known Gaps
1. The two earlier QA-owned guard pins measured at the F08 build (`tests/f01` **49** files,
   barrel **97** symbols) are unchanged and green — this rework added no export and no file.
2. QA owns the additional mutation control required by the round-2 terms (e.g. dropping the
   day-in-month bound or `hour <= 23`): I did not edit production code to test mutants. Dev-side
   evidence that the new check bites: the five `D-01-F08-1` vectors returned `96` / `120` / `96` /
   `103` / `12` before the rework and now throw `RangeError` (colocated test 2 above and QA's
   `late.acceptance.test.ts` test both pass), and `2024-02-29` still computes 24 h (test 3), so
   the check rejects only impossible components.
3. Behaviour of the `RangeError` message for a malformed offset changed from "received an invalid
   instant" to the truncated `received "<value>"` form (same error type, same prefix, no
   contract on the text).
4. `.commandcode/taste/taste.md` and `.openidea/` remain pre-existing working-tree noise; I did
   not read or edit either. No git/deploy/secret command was run, and no file outside the
   rework-1 allowed list was modified.

## Safety-Critical Code To Review (rework 1 delta)
- `packages/shared/src/review/late.ts` — the reworked instant parser is now the package's
  boundary against calendar-impossible instants: a rollover would silently compute `lateByHours`
  for a *different* instant (and would disagree with `isoDateTimeSchema` in F09), so the check
  runs **before** `Date.parse` and covers both argument positions. Adversarial coverage added:
  20 impossible strings × 2 positions (month/day 0, month 13, six impossible day/month pairs,
  two century non-leap days, `24:00`, `25:00`, `:60` minute, `:60` second, offset `+24:00` /
  `+07:60`), the five QA-measured rollover vectors, valid leap days `2024-02-29` and `2000-02-29`
  (so the check is not over-broad), the optional-seconds grammar (so it is not narrowed), and a
  10 kB malformed string for message truncation. Purity unchanged: no `Date.now()`, no
  `new Date()`, no I/O, no `any`, no TS suppression, no new export/file/dependency.
