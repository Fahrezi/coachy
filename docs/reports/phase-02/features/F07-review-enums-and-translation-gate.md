# F07 Gate

- Result: **ACCEPT**
- Rework loop: **0** (of max 3) — 0 blocker, 0 major, 0 minor; the card was never amended
- Evidence checked: dev report (`features/F07-review-enums-and-translation-dev-report.md`),
  QA test report (`features/F07-review-enums-and-translation-test-report.md`, verdict **PASS
  WITH NOTES**, 0 blocker / 0 major / 0 minor, **9/9** ACs PASS), the QA command tables
  (working tree of branch `phase-02-shared-schemas`; **188** QA tests = **165** Vitest + **23**
  `node --test`; **18 mutants / 18 kills** in a throwaway copy outside the repo), and PM
  read-only spot-checks in the repo: `packages/shared/src/review/enums.ts` (ids/`RPE_DESCRIPTORS`
  ranges/`REVIEW_ENUMS_SCHEMA_VERSION = 1` only, no label or tip text, no `console.`/clock/
  randomness/network, `describeRpe` reading the descriptor table, one `oneToFiveSchema` shared
  by `feltStrengthSchema`/`sleepQualitySchema`, `Object.freeze` on `REVIEW_ENUMS`),
  `packages/shared/src/review/translation.en.ts` (`schemaVersion: 1`, `locale: 'en'`, the 17
  contracted maps typed `Record<EnumId, …>` by a module-private interface, §2.3 labels/tips
  verbatim, `other.tip === null`, no HTML/DOM sink), `packages/shared/src/index.ts` (19 pure
  relative re-exports; `./review/enums` + `./review/translation.en` added alphabetically),
  `tests/f01/workspace-contract.test.mjs` (recursive exact **43**-file `packages/shared/src`
  pin, floor 39 → 43), `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts`
  (`F07_EXPORTS` — the 45 REQ-F07 runtime symbols inside the still-`toEqual` exact **93**-symbol
  set)
- Open defects: **none** — 0 blocker, 0 major, 0 minor
- Follow-ups: **`B-02-13`** (F07 uncommitted at gate time → orchestrator commit + QA
  fresh-clone re-check), **`B-02-14`** (QA bundle test accepts either felt-strength list → F08
  QA may pin `FELT_STRENGTH_IDS` exactly; non-blocking, QA-owned only);
  `B-02-02`/`B-02-03`/`B-02-04`/`B-02-07`/`B-02-09`/`B-02-11` unchanged
- Next: **F08 — `REVIEW_CONFIG`, `derivePainLevel`, `computeLateByHours`, `isLateReview`**
  (`features/F08-review-config-pain-late-helpers.md`; its QA-owned line is amended at this gate:
  the two guard files are named with the expected numbers)

## Gate Basis

Per `docs/workflow/WORKFLOW.md` §2d, a QA verdict of `PASS WITH NOTES` with no blocker/major is
accepted. QA reports **PASS WITH NOTES**, **0 blocker / 0 major / 0 minor**, and every one of
`AC-F07-1` … `AC-F07-9` is evidenced by an automated test or a reproduced command. Dev and QA
numbers agree on every figure (`pnpm test` **42 files / 928 tests** ×4 `NODE_ENV`,
`packages/shared` review tests **2 files / 47 tests**, `pnpm typecheck` **8** `Done`,
`pnpm build` = pinned baseline, `tests/f01` **75/75**, `tests/f04` **121/121**, QA F07 suites
**165** Vitest + **23** `node --test`, `tests/phase-02` total **1881** Vitest across 34 files +
**160** `node --test`). No acceptance criterion, threshold, tolerance, guardrail or test was
weakened: both test-file changes are QA-owned guard adaptations that each made the pin
**stricter**, and the developer edited no file outside the card's Allowed Files — it
**stopped and reported** the two red point-in-time pins (dev Known Gaps 1-2) instead of
touching `tests/**` (DR-10 rule 1 / DR-14 item 5).

| Criterion | Result | Evidence (QA report) |
|---|---|---|
| AC-F07-1 exact enum ids, order and values | PASS | `CHALLENGE_IDS` = the 16 §2.3 ids in table order (`legs_heavy` … `other`); `STRENGTH_CHALLENGE_IDS` the 12 §3.3 ids (`low_energy` … `other`); `BODY_AREAS` the 13 §2.2 ids in order; 5 `COMPLETION_VALUES`, 10 `COMPLETION_REASONS`, 5 `NEXT_DAY_AREAS`, `TANK_*`, `LEG_SORENESS_*`, `STRENGTH_FORM_*`, `STRENGTH_DIFFICULTY_*`, `REPS_IN_RESERVE_*`, `EXTRA_SETS_POSSIBLE_*`, `FELT_STRENGTH_*`, the six `RPE_DESCRIPTORS` ranges exact; 21 constants present, zero duplicates; mutants **M01/M02** killed |
| AC-F07-2 §2.3 labels and tips verbatim | PASS | all 16 challenge labels and 15 tips equal the §2.3 table cell-for-cell (ASCII apostrophe in `Couldn't` verified), `other === { label: 'Other (use the note)', tip: null }`, 15 tips distinct; `strengthChallenges` = 12 plain label strings with no tip field; spec-printed §2.1/§2.2 labels verbatim (felt strength, RPE, leg soreness, tank, pain labels); mutants **M10/M11** killed |
| AC-F07-3 `describeRpe` boundary table | PASS | 1-2 → `very_easy`, 3-4 → `easy`, 5-6 → `moderate`, 7-8 → `hard`, 9 → `very_hard`, 10 → `maximal`; `0`, `11`, `-1`, `100`, `1e6`, fractions, `NaN`, `±Infinity` → `null`; non-number garbage (`undefined`, `null`, `'5'`, `[]`, `{}`, `valueOf` object, function) returns `null` without throwing; every integer 1-10 covered exactly once; 10,000-case seeded property test against the §2.1 oracle; mutants **M03/M04** killed |
| AC-F07-4 each schema accepts only its ids/range | PASS | 14 enum schemas accept exactly their ids (unchanged) and reject foreign/cased/padded/empty/unknown ids and every wrong type incl. numeric strings; 7 numeric schemas accept only the inclusive integers (`oneToFive`/`feltStrength`/`sleepQuality` 1-5, `rpe` 1-10, `legSoreness` 0-3, `repsInReserve` 0-4, `extraSetsPossible` 0-3); card vectors reproduced (`challengeIdSchema.parse('unknown')` throws, `bodyAreaSchema.parse('knee')` passes, `feltStrengthSchema.parse('3')` throws, `legSorenessSchema.parse(4)` throws, `rpeSchema.parse(0)`/`(11)` throw, `safeParse(undefined)` fails without throwing); `feltStrengthSchema === oneToFiveSchema === sleepQualitySchema`; 20,000 seeded arbitrary values never make `safeParse` throw; mutants **M05**–**M07** killed |
| AC-F07-5 exhaustive, exact translation coverage | PASS | each of the 17 maps' `Object.keys().sort()` equals its enum ids (0 missing, 0 extra; `legSoreness` = `['0','1','2','3']`); every label non-empty and trimmed; every challenge has `{label, tip}`, 15 non-empty tips, `other.tip === null`; `schemaVersion === 1`, `locale === 'en'`, exact 19 top-level keys; mutants **M12/M18** killed |
| AC-F07-6 versioned frozen bundle | PASS | `REVIEW_ENUMS.schemaVersion === 1` and `REVIEW_TRANSLATION_EN.schemaVersion === 1`; `REVIEW_ENUMS` has exactly the 20 contracted keys, `Object.isFrozen` is `true`, mutation attempts leave it unchanged, every list inside is identical by reference to the top-level export; mutants **M08/M09** killed |
| AC-F07-7 no English text in `enums.ts` | PASS | source scan: `enums.ts` declares exactly the 44 contracted runtime values; no string literal equals a spec label/tip, no literal contains whitespace, raw source incl. comments quotes no label/tip or multi-word spec label; no `'A'\|'B'\|'C'` array/union literal, no `no_equipment`, no `strengthTemplateSchema`/`strengthSkipReasonSchema`; the A/B/C literal still only in `domain/strength.ts`; `oneToFiveSchema` defined once; mutants **M15/M16** killed |
| AC-F07-8 text hygiene | PASS | no label/tip contains `<`/`>`, no C0/C1 control character (full ranges checked by code point), every label/tip 1-200 chars; a script-tag probe is not a map key and never appears in the serialized translation; maps have plain prototypes and no own `__proto__`; no HTML/DOM sink or tag strings in the translation module; mutants **M13/M14** killed |
| AC-F07-9 barrel + root gauntlet | PASS | all 45 REQ-F07 runtime symbols exported with module identity (44 in `enums.ts` + 1 in `translation.en.ts`), traffic through the barrel pinned; barrel surface pin = **93** symbols (48 + 45), any extra export fails (mutant **M17**); `index.ts` re-exports `./review/enums` + `./review/translation.en` with no import/default; `pnpm install --frozen-lockfile` 0, `pnpm lint` 0, `pnpm typecheck` **8** `Done`, `pnpm test` **928/928** ×4 `NODE_ENV`, `pnpm format:check` clean, `pnpm build` 0 = pinned baseline (`dist/index.html` 0.57 kB, CSS 7.22 kB, JS 348.14 kB │ gzip 108.18 kB, precache 7 entries / 347.71 KiB) |

QA's **18 mutation controls (18 kills)** in a throwaway copy (repo untouched) cover this
feature's surface: list order (M01), a dropped body area (M02), an overlapping RPE range (M03),
`describeRpe` rounding instead of `null` (M04), numeric-scale bounds both ways (M05, M06), a
redefined `feltStrengthSchema` (M07), `Object.freeze` removed (M08), a bumped schema version
(M09), a tip typo (M10), an invented `other.tip` (M11), a missing translation key (M12), HTML
in a label (M13), a 201-char label (M14), a leaked English label (M15), a skip-reason literal
quoted in a comment (M16), a dropped barrel re-export (M17) and a wrong `locale` (M18).
Baseline restored → F07 165/165, source scan 23/23 in the repo directly. Red-first evidence
recorded (pre-F07 copy: all five suites fail to load; source scan 4/23, 19 red).

## QA Guard Adaptations Confirmed in Writing (DR-10 / DR-14 item 3 / DR-24 A / DR-25 A / DR-26 A / DR-27 A / DR-28 A — scoping-only, stricter)

Both are QA-owned, named in the F07 card's "QA-owned only" line amended at the F06 gate, and
each was measured **red before** the edit and green after. PM read both files and confirms
**scoping-only, no weakening**; recorded as **DR-29 A**:

1. `tests/f01/workspace-contract.test.mjs` — the recursive, **exact** `packages/shared/src` pin
   is now **43** files (`review` as a new top-level entry plus
   `review/{enums,translation.en}{,.test}.ts` in sorted position — the exact set the dev report
   lists, so the card's conditional "43/44" is **43**), and the "no cross-package import / no
   node builtin" floor follows (39 → 43). Red before: 54/55 on the `src` layout test; after
   **55/55** (`tests/f01` **75/75**). Diff `+16/−3` (the removed lines are the superseded
   F06 test-title line and the two floor lines, each replaced by the stricter F07 equivalent);
   test count unchanged, no assertion removed.
2. `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` — an `F07_EXPORTS` block with
   the 45 REQ-F07 runtime symbols (`REVIEW_ENUMS_SCHEMA_VERSION`, the 20 id/range arrays, the
   21 zod schemas incl. `oneToFiveSchema`, `describeRpe`, `REVIEW_ENUMS`,
   `REVIEW_TRANSLATION_EN`) joins the exact runtime-surface comparison, which stays
   `toEqual([...].sort())` = **93** symbols (was 48). The 21 type aliases are erased at runtime;
   no module-private helper leaks (mutant M17). Red before: `Tests 1 failed | 14 passed (15)`
   with a measured diff of **exactly** 45 new symbols; after **15/15**.

No other `tests/**` file was touched: `tests/f04/dependency-contract.test.mjs` needed no F07
action (`B-02-06` closed at the F05 gate — `tests/f04` **121/121**).

## PM Rulings on the QA Notes (no code change, no rework)

1. **`REVIEW_ENUMS.feltStrength` carries `FELT_STRENGTH_IDS` — assumption confirmed as the
   contract.** REQ-F07-4 names one `feltStrength` key without saying which of the two
   felt-strength lists it holds; the ids are the right binding because the bundle mirrors the
   translation map (keyed by ids, REQ-F07-5), REQ-F07-4's own wording is "all id lists and
   ranges", and the ids are the stable value across the 1-5 numbering. `FELT_STRENGTH_VALUES`
   stays a top-level export (REQ-F07-1) and the two lists are index-aligned, so the UI pairs
   them by index. **No code change, no rework.** QA's bundle test deliberately accepts either
   exported list; that leniency is not needed now that the reading is fixed, so a **later QA
   pass (F08 QA, QA-owned only) may tighten it to pin `FELT_STRENGTH_IDS` exactly** —
   backlog **`B-02-14`** (non-blocking, no developer action, no assertion weakened today).
2. **The translation contract is exactly the 17 maps printed in the Interface Contract — no
   maps for `repsInReserve`, `extraSetsPossible` or `sleepQuality`.** Confirmed as-is: the card's
   Interface Contract prints those 17 maps and REQ-F07-5 lists the same set, and Review §2.1/
   §3.2 give no per-value text for the three numeric scales (the UI prints those scales
   itself, e.g. `0-4+`, `0-3+`, the `1 very poor … 5 very good` endpoints). QA correctly pinned
   the 17 maps and their `Object.keys()` against the enum ids instead of inventing maps. The
   **Phase 7C / Phase 9 UI card** may add a map additively (translation file only) with its own
   card line; nothing here blocks it and no data shape changes.
3. **`TankId` vs `TankValue`.** One erased alias `TankValue` (`z.infer<typeof tankSchema>`) is
   exported and used in the translation interface; REQ-F07-5's `Record<TankId, string>` is a
   naming slip against the card's own Interface Contract (`Record<TankValue, string>`), which
   wins. Accepted as-is, no duplicate definition, no backlog.
4. **Numeric-scale schemas have no named `z.infer` aliases.** Accepted as-is. `REQ-F07-2`'s
   "the matching `type` aliases" is read as the 14 enum-id aliases plus `RpeDescriptor`,
   `FeltStrengthId` and `RpeDescriptorId` — the shapes the review schemas (F09) and the UI need
   by name; the numeric scales are `1-5`/`1-10`/`0-3`/`0-4` integers. The aliases are erased at
   runtime, so the exact **93**-symbol barrel pin is unaffected and `pnpm typecheck` passes. A
   later card that wants named numeric aliases (F09 consumes those scales) may export them in
   its own card with the barrel widening that card owns; DR-17 keeps "one definition per enum"
   as the standing rule.
5. **`REVIEW_TRANSLATION_EN` is not frozen.** Accepted as-is: AC-F07-6 and REQ-F07-4 require
   `Object.freeze` for `REVIEW_ENUMS` only. The translation object is a plain object typed by a
   module-private `Record<EnumId, …>` interface, so a missing or extra id fails `pnpm typecheck`
   while the runtime barrel stays the 45 contracted symbols. No backlog.
6. **F07 is uncommitted at gate time** (working tree on `phase-02-shared-schemas`; every number
   above is working-tree evidence) — **new `B-02-13`**, orchestrator commit authorized
   (`phase-02: review enums and English translation [F07]`, explicit paths only, never
   `git add -A`), then QA re-runs the fresh-`git clone` gauntlet at that commit. Must close
   before the Phase 02 gate.

Other dev assumptions accepted as-is, no backlog: `REVIEW_TRANSLATION_EN`'s interface is
module-private so the barrel stays exact; the numeric schemas derive their bounds from the
exported value lists (`rpeSchema` from the `RPE_DESCRIPTORS` table) via a module-private
`integerRangeSchema`; `feltStrength` is keyed by id while the stored field is the number 1-5
(index-aligned lists); the DR-19 English labels for ids the spec prints without text are PM
choices correctable in one file; no source scan inside the colocated tests (QA owns those).

## Records

- **`B-02-13` — OPEN (new, must close before the Phase 02 gate):** F07 is **uncommitted at gate
  time** (same class as `B-02-02`/`B-02-03`/`B-02-04`/`B-02-07`/`B-02-09`/`B-02-11`). **Commit
  is AUTHORIZED** (`phase-02: review enums and English translation [F07]`), explicit paths only
  — `packages/shared/src/review/{enums,translation.en}{,.test}.ts`, `packages/shared/src/index.ts`,
  `tests/f01/workspace-contract.test.mjs`, `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts`,
  `tests/phase-02/f07-review-enums-and-translation/**`, the F07 reports and the PM doc updates —
  never `git add -A`, so `apps/web/.vite/` and `.openidea/` (and the pre-existing
  `.commandcode/taste/taste.md` modification) cannot be swept in. Then QA re-runs from a fresh
  `git clone` at that commit: `pnpm install --frozen-lockfile` 0, `pnpm lint` 0, `pnpm typecheck`
  0 (**8** `Done`), `pnpm test` **42 files / 928 tests** with `NODE_ENV` unset, `development`,
  `test`, `production`, `pnpm format:check` 0, `pnpm build` 0 (`dist/index.html` 0.57 kB, CSS
  7.22 kB, JS 348.14 kB │ gzip 108.18 kB, PWA artifacts, precache 7 entries / 347.71 KiB),
  `packages/shared` **22 files / 727 tests** (derived: 20/680 + 2/47), `tests/f01` **75/75**,
  `tests/f02` 38/38, `tests/f03` 76/76, `tests/f04` **121/121**, `tests/f05` 89/89, `tests/f06`
  56/56, `tests/f07` 56/56 (510), QA Phase 02 suites **1881** Vitest (f01 206 + f02 312 + f03
  401 + f04 339 + f05 326 + f06 132 + f07 **165**) + **160** `node --test` (137 + 23). One
  commit/clone may cover `B-02-02`…`B-02-11` too if F01–F07 are committed together, with
  explicit paths only and every number verified.
- **`B-02-14` — OPEN (new, non-blocking):** QA's F07 bundle test accepts **either** exported
  felt-strength list for `REVIEW_ENUMS.feltStrength` because the card did not say which. PM has
  now ruled the contract = `FELT_STRENGTH_IDS` (note ruling 1), so F08 QA may (QA-owned,
  optional) tighten that assertion to pin the ids list exactly. No developer action, no
  production change, nothing weakened today.
- **`B-02-02` / `B-02-03` / `B-02-04` / `B-02-07` / `B-02-09` / `B-02-11`** — unchanged, still
  required before the Phase 02 gate unless the orchestrator has already committed F01–F06.
- **`B-02-05` / `B-02-08` / `B-02-10` / `B-02-12`** — unchanged (non-blocking).
- **`B-01-01` / `B-02-01` / `B-02-06`** — closed, not reopened. Standing gate checks passed
  again here: **8** `Done` lines; four-environment `pnpm test`.
- **DR-29** (new, in `docs/reports/decisions.md`) — A: the two F07 QA guard adaptations confirmed
  in writing (43-file `src` pin, 93-symbol barrel pin); B: the six note rulings (1 →
  `feltStrength` = `FELT_STRENGTH_IDS`, `B-02-14`; 2 → the 17-map translation contract
  confirmed; 3 → `TankValue` alias; 4 → numeric type aliases not required, F09 may add; 5 →
  translation not frozen, accepted; 6 → `B-02-13`).
- **Card amendment (PM-owned, no scope change):** the **F08** card's "QA-owned only" line did
  not name the guards F08 will invalidate. Named now: `tests/f01/workspace-contract.test.mjs`
  (recursive exact `packages/shared/src` pin **43 → 49** files —
  `review/{config,pain,late}.ts` plus their colocated `review/*.test.ts` files as the dev report
  lists) and `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` (exact runtime surface
  **93 → 97** symbols — the four REQ-F08-6 runtime exports `REVIEW_CONFIG`, `derivePainLevel`,
  `computeLateByHours`, `isLateReview`; `ReviewConfig`, `PainEntryLike` and `PainLevel` are
  erased types; QA confirms the measured exact set, PM re-confirms at the F08 gate).
  `tests/f04/dependency-contract.test.mjs` needs **no** F08 action.

## Regression State After This Gate

- `tests/f01` **75/75**, `tests/phase-02` Vitest **1881/1881** across 34 files (f01 206 + f02
  312 + f03 401 + f04 339 + f05 326 + f06 132 + f07 **165**, ×3 identical), `tests/phase-02`
  `node --test` guards **160/160** (137 prior + **f07-source-scan 23**), `tests/f04` **121/121**,
  `packages/shared` review tests **47/47**.
- Root: `pnpm install --frozen-lockfile` 0, `pnpm lint` 0, `pnpm typecheck` 0 (**8** `Done`),
  `pnpm test` **42 files / 928 tests** in all four `NODE_ENV` environments (was 40/881 at the
  F06 gate; +2 colocated files, +47 tests), `pnpm format:check` 0, `pnpm build` 0 matching the
  pinned baseline.
- Phase 01 suites: `tests/f02` 38/38, `tests/f03` 76/76, `tests/f04` **121/121**, `tests/f05`
  89/89, `tests/f06` 56/56, `tests/f07` 56/56 — **no red suite anywhere** (the full phase
  regression per `WORKFLOW.md` §3 runs at the phase gate).
- No file outside `packages/shared/src/**` (two new modules, two colocated test files, the
  barrel), `tests/f01/workspace-contract.test.mjs`, `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts`,
  `tests/phase-02/f07-*/**`, the F07 test report and the reports was touched by F07.
  `apps/api`, `apps/web`, root `package.json`, root `vitest.config.ts`, `pnpm-lock.yaml`,
  `scripts/**`, `db/**` untouched — no network, no UI, no storage, no dependency, no secret in
  this feature. `packages/shared/src/units/barrel.test.ts` was **not** edited.

No escalation: no behavior-changing spec contradiction arose in F07. The owner-awareness items in
`plan.md` §"Owner Decisions Needed" (DR-18 defaults incl. the required
`AgentOutput.schemaVersion`, DR-20, DR-22) are unchanged and non-blocking.
