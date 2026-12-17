# F07 Developer Report

## Task
F07 — Review enums (versioned constants) + English translation file

## Files Changed
- `packages/shared/src/review/enums.ts` (new) — `REVIEW_ENUMS_SCHEMA_VERSION = 1`, the 20 id/range
  arrays, the 21 zod schemas (`oneToFiveSchema` shared by `feltStrengthSchema`/`sleepQualitySchema`),
  the erased type aliases, `describeRpe`, the frozen `REVIEW_ENUMS` bundle.
- `packages/shared/src/review/translation.en.ts` (new) — `REVIEW_TRANSLATION_EN` (`schemaVersion: 1`,
  `locale: 'en'`), one label map per enum typed `Record<EnumId, string>`,
  `challenges: Record<ChallengeId, { label: string; tip: string | null }>` (§2.3 verbatim, 15 tips,
  `other.tip === null`), `strengthChallenges` labels and no tip field.
- `packages/shared/src/review/enums.test.ts` (new) — 31 colocated tests.
- `packages/shared/src/review/translation.en.test.ts` (new) — 16 colocated tests.
- `packages/shared/src/index.ts` — two added re-export lines (`./review/enums`,
  `./review/translation.en`); 45 new runtime exports, barrel goes 48 → **93** symbols.
- `docs/reports/phase-02/features/F07-review-enums-and-translation-dev-report.md` (this file).

No other file was touched. No dependency, lockfile, config, `tests/**` or PM-owned file changed.

## How To Run
```sh
pnpm install --frozen-lockfile
pnpm vitest run packages/shared/src/review     # the F07 colocated tests (47)
pnpm lint
pnpm typecheck
pnpm test                                      # run with NODE_ENV unset/development/test/production
pnpm format:check
pnpm build
```

## Tests Added
`packages/shared/src/review/enums.test.ts` (31 tests)
- REQ-F07-1 / AC-F07-1: `REVIEW_ENUMS_SCHEMA_VERSION === 1`; exact list equality for
  `FELT_STRENGTH_VALUES`, `FELT_STRENGTH_IDS`, the six `RPE_DESCRIPTORS` ranges, the 13
  `BODY_AREAS`, `PAIN_SIDES`/`PAIN_CHARACTERS`/`PAIN_WHEN`/`PAIN_EFFECTS`/`PAIN_LABELS`, the 5
  `COMPLETION_VALUES`, the 10 `COMPLETION_REASONS`, the 16 `CHALLENGE_IDS`, the 12
  `STRENGTH_CHALLENGE_IDS`, `TANK_VALUES`, `LEG_SORENESS_VALUES`, `STRENGTH_FORM_VALUES`,
  `STRENGTH_DIFFICULTY_VALUES`, `NEXT_DAY_AREAS`, `REPS_IN_RESERVE_VALUES`,
  `EXTRA_SETS_POSSIBLE_VALUES`; no duplicates in any list.
- REQ-F07-3 / AC-F07-3: `describeRpe` for every integer 1-10 (both `[min,max]` edges), `null` for
  0, 11, -1, 5.5, 1.5, `NaN`, `±Infinity`, 100; every integer 1-10 covered exactly once by the
  table; never throws.
- REQ-F07-2 / AC-F07-4: accept/reject tables for all 14 enum schemas (unknown id, wrong type,
  padded/cased id, an id from another enum, `null`/`undefined`/number/boolean/object/array);
  numeric scales reject numeric strings (no coercion), fractions, `NaN`/`Infinity` and
  out-of-range values; `feltStrengthSchema`/`sleepQualitySchema` are the `oneToFiveSchema` object;
  `challengeIdSchema.safeParse(undefined)` fails without throwing.
- REQ-F07-4 / AC-F07-6: `REVIEW_ENUMS.schemaVersion === 1`, `Object.isFrozen(REVIEW_ENUMS)`, exact
  key set and identity of every list inside the bundle.
- REQ-F07-8: every constant, schema, `describeRpe` and `REVIEW_ENUMS` re-exported from the barrel
  as the same binding, plus validation through the barrel; no review enum repeats the F04 `'A'/'B'/'C'`
  or `no_equipment` literals (REQ-F07-7).

`packages/shared/src/review/translation.en.test.ts` (16 tests)
- REQ-F07-5 / AC-F07-6: `schemaVersion === 1`, `locale === 'en'`, exact map key set.
- AC-F07-5: for every map, `Object.keys(map).sort()` equals the enum ids extended with
  `['0','1','2','3']` for `legSoreness`; `challenges` keys equal `CHALLENGE_IDS`; every label is a
  non-empty trimmed string; every challenge has a tip except `other` (`tip: null`, 15 tips);
  every map has no duplicate label.
- AC-F07-2: all 16 §2.3 labels and tips compared verbatim against the spec table, `other` = `{
  label: 'Other (use the note)', tip: null }`; strength challenges have labels and no tip field.
- Spec labels printed by §2.1/§2.2: felt strength (`Very weak` … `Very strong`), RPE descriptors
  (`very easy` … `maximal`), leg soreness (`None`/`Mild`/`Moderate`/`Heavy`), tank
  (`No`/`A little`/`Plenty`), pain labels (`No pain`/`Slight niggle`/`Pain`).
- AC-F07-8: no `<`/`>`, no C0/C1 control character (checked by code point), no label or tip over
  200 characters; a script-tag probe is not a label key and is never turned into markup.
- REQ-F07-8: `REVIEW_TRANSLATION_EN` re-exported from the barrel as the same binding and
  `challenges.legs_heavy` looked up through the barrel.

## Commands Run
| Command | Result | Last output lines |
|---|---|---|
| `pnpm install --frozen-lockfile` | PASS | `Lockfile is up to date, resolution step is skipped` / `Already up to date` / `Done in 508ms using pnpm v10.18.0` |
| `pnpm vitest run packages/shared/src/review` | PASS (47/47) | `✓ src/review/translation.en.test.ts (16 tests)` / `✓ src/review/enums.test.ts (31 tests)` / `Test Files 2 passed (2)` `Tests 47 passed (47)` |
| `pnpm lint` | PASS | `> eslint .` — no findings, exit 0 |
| `pnpm typecheck` | PASS (8 `Done`) | `apps/api: Done`, `apps/web: Done`, `packages/agent: Done`, `packages/coach-engine: Done`, `packages/fitness: Done`, `packages/planner: Done`, `packages/shared: Done`, `packages/storage: Done` |
| `env -u NODE_ENV pnpm test` | PASS | `Test Files 42 passed (42)` / `Tests 928 passed (928)` |
| `NODE_ENV=development pnpm test` | PASS | `Test Files 42 passed (42)` / `Tests 928 passed (928)` |
| `NODE_ENV=test pnpm test` | PASS | `Test Files 42 passed (42)` / `Tests 928 passed (928)` |
| `NODE_ENV=production pnpm test` | PASS | `Test Files 42 passed (42)` / `Tests 928 passed (928)` |
| `pnpm format:check` | PASS | `Checking formatting...` / `All matched files use Prettier code style!` |
| `pnpm build` | PASS | `apps/web build: precache 7 entries (347.71 KiB)` / `dist/sw.js` / `apps/web build: Done` |

Informational (QA-owned suites, **not** edited by me — see Known Gaps):
| Command | Result | Last output lines |
|---|---|---|
| `node --test tests/f01/*.test.mjs` | 74/75 (1 expected red pin) | `not ok 5 - src contains only .ts files in the Phase 02 plan layout (F01 + F02 + F03 + F04 + F05 + F06 set, extended per feature)` |
| `pnpm vitest run --config tests/phase-02/vitest.config.ts` | 1715/1716 (1 expected red pin) | `f01-record-envelope-and-ulid/barrel.test.ts:144` — `exports exactly the contracted runtime surface (plus ULID_LENGTH…)` |

## Assumptions
- **`REVIEW_ENUMS.feltStrength` = `FELT_STRENGTH_IDS`.** REQ-F07-4 names one `feltStrength` key next
  to the other lists; `FELT_STRENGTH_VALUES` is a positional numeric list and `FELT_STRENGTH_IDS`
  the stable ids. The bundle mirrors the translation map (`feltStrength` is keyed by the ids), so
  the ids are bundled. `FELT_STRENGTH_VALUES` stays a top-level export. If PM wants the numeric
  list in the bundle, it is a one-line change.
- **`TankValue` is the tank type name.** The Interface Contract writes `tank: Record<TankValue,
  string>` while REQ-F07-5 writes `Record<TankId, string>`; one erased type alias `TankValue`
  (`z.infer<typeof tankSchema>`) serves both, so no duplicate definition.
- **Numeric schemas derive their bounds from the exported value lists** (module-private
  `integerRangeSchema`), and `rpeSchema` derives 1-10 from the `RPE_DESCRIPTORS` table.
  `oneToFiveSchema` is created from `FELT_STRENGTH_VALUES`; `feltStrengthSchema` and
  `sleepQualitySchema` are that same schema object (identity asserted in a test), so F09 reuses
  `oneToFiveSchema` for `energyBefore`, `energy`, `motivation`, `sleepAvg`, `stress`.
- **`REVIEW_TRANSLATION_EN` is typed by a module-private `ReviewTranslationEn` interface**
  (`Record<EnumId, …>`), so a missing or extra id fails `pnpm typecheck` while the runtime barrel
  stays exactly the 45 contracted new symbols. A future Indonesian file declares the same shape (or
  `typeof REVIEW_TRANSLATION_EN`) and imports nothing from this file's internals.
- **English labels for ids the spec gives without text** (DR-19, PM choices, correctable in one
  file): body areas (`Foot arch` … `Hip or glute` … `Lower back`), pain side/character/when/effect
  (`Left`/`Right`/`Both`, `Ache` …, `Before`/`During`/`After`/`Next morning`,
  `None`/`Changed form`/`Slowed`/`Stopped`), completion values (`As planned` … `Stopped early`),
  completion reasons (`Tired` … `Schedule conflict`), strength challenges (`Low energy` …
  `Short on time`, `Joint discomfort`, `Motivation`, `Other`), next-day areas
  (`Quads` … `Calves`, `Other`), strength form/difficulty (`Clean`/`OK`/`Breaking down`,
  `Easier`/`As expected`/`Harder`).
- **No label maps for `repsInReserve`, `extraSetsPossible` or `sleepQuality`** — the Interface
  Contract's map list does not include them (the UI prints those numeric scales, `0-4+`/`0-3+`/1-5,
  itself). Adding them later is an additive change to `translation.en.ts` only.
- **`feltStrength` is keyed by string id while the stored field is the number 1-5**; the two lists
  are index-aligned (`FELT_STRENGTH_VALUES[i]` ↔ `FELT_STRENGTH_IDS[i]`), so the UI pairs them by
  index.
- **AC-F07-7 kept by construction:** `enums.ts` holds ids, numeric ranges, schemas and the version
  only; no label, tip, `'A'/'B'/'C'` or `no_equipment` literal appears in it, and its doc comments
  quote no label text.

## Known Gaps
1. `tests/f01/workspace-contract.test.mjs` is red on its `packages/shared/src` file-set pin (39
   files). Measured set after F07: **43** files (39 + `review/enums.ts`,
   `review/translation.en.ts`, `review/enums.test.ts`, `review/translation.en.test.ts`), which is
   the card's QA-owned 39 → 43/44 figure.
2. `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` is red on the exact runtime-surface
   pin (48 symbols). Measured now: **93** symbols (48 + 45: `REVIEW_ENUMS_SCHEMA_VERSION`, the 20
   id/range arrays, the 21 zod schemas incl. `oneToFiveSchema`, `describeRpe`, `REVIEW_ENUMS`,
   `REVIEW_TRANSLATION_EN`), matching the card's 48 → 93 figure. The 21 type aliases are erased at
   runtime.
   Both pins are QA-owned; I did not edit `tests/**` (DR-10 rule 1 / DR-14 item 5). No other QA
   assertion moved (1715 of 1716 pass; `tests/f04/dependency-contract.test.mjs` stays green).
3. `.commandcode/taste/taste.md` was already modified in the working tree when I started; I did
   not read or edit it.
4. No mutation run was performed by me (QA owns mutation controls); the tests pin exact lists,
   exact labels/tips, exact `describeRpe` edges and exact schema key sets, so a wrong id, label,
   range or missing map entry fails.

## Safety-Critical Code To Review
- `packages/shared/src/review/enums.ts` — the ids and numeric scales these schemas validate feed
  the Phase 8 pain/challenge rules (R15-R22) and the readiness colours (Review §6.1). Pure data: no
  I/O, no `Date.now()`, no randomness, no `console.`, no `any`. Boundary and invalid-input coverage:
  `describeRpe` edges/out-of-range, every schema's accept/reject table, numeric-string rejection.
- `packages/shared/src/review/translation.en.ts` — all user-facing review text in one plain-text
  file (no markup, no control characters, ≤ 200 characters per string, asserted); `other` carries
  `tip: null` instead of an invented tip. Nothing here renders HTML; the UI must render these
  strings as text (AGENTS.md untrusted-free-text rule).
