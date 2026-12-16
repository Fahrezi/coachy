# Phase 02 State

- Phase: 02
- Title: shared-schemas
- Branch: `phase-02-shared-schemas` (created from `integration` after Phase 01 owner approval)
- Status: in_progress
- Current feature: **F08**
- Feature order: F01, F02, F03, F04, F05, F06, F07, F08, F09, F10, F11
- Rework loop: 0
- Blocked: no
- Next: **developer builds F08** — `REVIEW_CONFIG`, `derivePainLevel`, `computeLateByHours`,
  `isLateReview` in `packages/shared/src/review/{config,pain,late}.ts` + the barrel per
  `docs/reports/phase-02/features/F08-review-config-pain-late-helpers.md` → QA verifies
  (`tests/phase-02/f08-*/**`, DR-21; F08 QA also extends the `tests/f01`
  `packages/shared` `src` pin 43 → **49** files and the
  `tests/phase-02/f01…/barrel.test.ts` exact-set pin 93 → **97** symbols, DR-14 item 3 /
  DR-24 A / DR-25 A / DR-26 A / DR-27 A / DR-28 A / **DR-29 A** — both files are named in the
  F08 card's QA-owned line amended at the F07 gate; F08 QA may optionally pin
  `REVIEW_ENUMS.feltStrength` = `FELT_STRENGTH_IDS` exactly, `B-02-14`; no
  `tests/f04/dependency-contract.test.mjs` action, `B-02-06` closed) → PM gate


## Feature Status

| Id | Feature | Gate | Rework loop | Notes |
|---|---|---|---|---|
| F01 | Record envelope, ULID, primitives, untrusted text (+ `zod` in `packages/shared`, `tests/f01` guard adaptation, `B-01-01` guard, DR-22 `.vite` ignores) | **ACCEPT** (`features/F01-record-envelope-and-ulid-gate.md`) | 0 | QA **PASS WITH NOTES**, 0 defects; `tests/f01` **75/75**, QA suites **206 + 33**; root gates green incl. `pnpm typecheck` **8** `Done`, `pnpm test` 25 files / 339 tests ×4 `NODE_ENV`, `pnpm build` = Phase 01 baseline; **`B-01-01` and `B-02-01` closed**; new **`B-02-02`** (F01 uncommitted → commit authorized + fresh-clone re-check) |
| F02 | Unit helpers (pace, duration) and date helpers | **ACCEPT** (`features/F02-units-and-date-helpers-gate.md`) | 0 | QA **PASS WITH NOTES**, 0 defects; 11/11 ACs PASS; `tests/f01` **75/75**, QA suites **312 + 11** (`tests/phase-02` total 518), `pnpm test` **30 files / 530 tests** ×4 `NODE_ENV`, `pnpm typecheck` **8** `Done`, `pnpm build` = pinned baseline; two QA guard extensions confirmed in writing (**DR-24**); new **`B-02-03`** (F02 uncommitted → commit authorized + fresh-clone re-check) |
| F03 | `Goal`, `FitnessProfile` (+ `RunResult`), `UserSettings` schemas | **ACCEPT** (`features/F03-goal-profile-settings-schemas-gate.md`) | 0 | QA **PASS WITH NOTES**, 0 defects; 9/9 ACs PASS; `tests/f01` **75/75**, QA suites **401 + 20** (`tests/phase-02` total **919** Vitest + 64 `node --test`), `pnpm test` **33 files / 607 tests** ×4 `NODE_ENV`, `pnpm typecheck` **8** `Done`, `pnpm build` = pinned baseline, 9/9 mutants killed; two QA guard extensions confirmed in writing (**DR-25**); 6 QA notes ruled; new **`B-02-04`** (F03 uncommitted → commit authorized + fresh-clone re-check) and **`B-02-05`** (later Settings/Phase 21 tightening) |
| F04 | `Activity` (+ laps), `StrengthSession` schemas | **ACCEPT** (`features/F04-activity-and-strength-schemas-gate.md`) | 0 | QA **PASS WITH NOTES**, 0 blocker / 0 major / 1 minor `D-01-F04-1` (stale Phase-01 `tests/f04` dependency guard, red since F01, outside F04 scope → `B-02-06`); 10/10 ACs PASS; 17/17 mutants killed; `tests/f01` **75/75**, QA suites **339 + 20** (`tests/phase-02` total **1258** Vitest + **84** `node --test`), `pnpm test` **35 files / 690 tests** ×4 `NODE_ENV`, `pnpm typecheck` **8** `Done`, `pnpm build` = pinned baseline; two QA guard extensions confirmed in writing (**DR-26 A**); `weightKg` ruling confirmed; new **`B-02-06`** (QA-only DR-14 adaptation, DR-26 B), **`B-02-07`** (F04 uncommitted → commit authorized + fresh-clone re-check), **`B-02-08`** (`exerciseId`/`name` plain strings) |
| F05 | `Template`, `Plan`, `PlannedSession` schemas | **ACCEPT** (`features/F05-template-plan-session-schemas-gate.md`) | 0 | QA **PASS WITH NOTES**, 0 blocker / 0 major / 0 minor; 9/9 ACs PASS; card never amended; 16 mutants / 17 kills; `tests/f01` **75/75**, `tests/f04` **121/121**, QA suites **326 + 23** (`tests/phase-02` total **1584** Vitest + **107** `node --test`), `pnpm test` **37 files / 772 tests** ×4 `NODE_ENV`, `packages/shared` 17 files / 571 tests, `pnpm typecheck` **8** `Done`, `pnpm build` = pinned baseline; three QA guard adaptations confirmed in writing (**DR-27 A**: 33-file `src` pin, 40-symbol barrel, the DR-26 B `tests/f04` adaptation); **`B-02-06` CLOSED**; six notes ruled (1-2 → `B-02-10`; 4 → `B-02-08` extended; 3/5/6 as-is); new **`B-02-09`** (F05 uncommitted → commit authorized + fresh-clone re-check) and **`B-02-10`**; F06 card QA-owned line amended (33 → 39 files, 40 → 48 symbols) |
| F06 | `Advice`, `Adjustment`, `AgentSnapshot`, `AgentOutput` schemas | **ACCEPT** (`features/F06-advice-adjustment-agent-schemas-gate.md`) | 0 | QA **PASS WITH NOTES**, 0 blocker / 0 major / 0 minor; 10/10 ACs PASS; card never amended; **21 mutants / 21 kills**; `tests/f01` **75/75**, `tests/f04` **121/121**, QA suites **132 + 30** (`tests/phase-02` total **1716** Vitest + **137** `node --test`), `pnpm test` **40 files / 881 tests** ×4 `NODE_ENV`, `packages/shared` 20 files / 680 tests, `pnpm typecheck` **8** `Done`, `pnpm build` = pinned baseline; two QA guard adaptations confirmed in writing (**DR-28 A**: 39-file `src` pin, 48-symbol barrel); eight notes ruled (1 → PM defaults confirmed in force, 2 → `__proto__` skip accepted, 3 → `B-02-08` extended, 6 → duplicated private enums accepted → `B-02-12`); new **`B-02-11`** (F06 uncommitted → commit authorized + fresh-clone re-check) and **`B-02-12`**; F07 card QA-owned line amended (39 → 43/44 files, 48 → 93 symbols) |
| F07 | Review enums (versioned) + English translation file | **ACCEPT** (`features/F07-review-enums-and-translation-gate.md`) | 0 | QA **PASS WITH NOTES**, 0 blocker / 0 major / 0 minor; 9/9 ACs PASS; card never amended; **18 mutants / 18 kills**; `tests/f01` **75/75**, `tests/f04` **121/121**, QA suites **165 + 23** (`tests/phase-02` total **1881** Vitest + **160** `node --test`), `pnpm test` **42 files / 928 tests** ×4 `NODE_ENV`, `packages/shared` review tests 47/47, `pnpm typecheck` **8** `Done`, `pnpm build` = pinned baseline; two QA guard adaptations confirmed in writing (**DR-29 A**: 43-file `src` pin, 93-symbol barrel); six notes ruled (1 → `feltStrength` = `FELT_STRENGTH_IDS`, `B-02-14`; 2 → 17-map translation contract confirmed; 3/4/5 as-is; 6 → `B-02-13`); new **`B-02-13`** (F07 uncommitted → commit authorized + fresh-clone re-check) and **`B-02-14`**; F08 card QA-owned line amended (43 → 49 files, 93 → 97 symbols) |
| F08 | `REVIEW_CONFIG`, `derivePainLevel`, `computeLateByHours` | **current** | 0 | card written: `features/F08-review-config-pain-late-helpers.md`; QA-owned line amended at the F07 gate (src pin 43 → 49 files, barrel 93 → 97 symbols; optional `B-02-14` felt-strength pin) |
| F09 | Review schemas (`PainEntry`, `RunReview`, `StrengthReview`, …) | planned | 0 | card written |
| F10 | `packages/storage`: `StorageAdapter`, `mergeRecords` | planned | 0 | card written |
| F11 | `README.md` Phase 2 refresh | planned | 0 | card written |

## Open Escalations

- none (no behavior-changing spec contradiction). Non-blocking owner awareness items are in
  `plan.md` §"Owner Decisions Needed" (DR-18 defaults, DR-20 `B-01-01`, DR-22 three-line
  root-config ignore amendment).

## Phase 02 Records In Force

- DR-14 (Phase 2 dependency allowlist amendment + `tests/f01` DR-06 guard terms)
- DR-15 (in-house pure ULID, no ULID library)
- DR-16 (`packages/storage` dependency-free in Phase 2; nine collection names)
- DR-17 (record envelope + strict-schema conventions)
- DR-18 (PM contract defaults where the v2 spec is silent on field shapes)
- DR-19 (review constants/`REVIEW_CONFIG` placement and derivation rules)
- DR-20 (`B-01-01` disposition: QA-owned workspace guard, root script unchanged) — **satisfied
  in F01, entry closed**
- DR-21 (Phase 2 test layout: `tests/phase-02/**`, QA-owned vitest config)
- DR-22 (generated Vite cache ignored by `.gitignore` / `eslint.config.js` / `.prettierignore`
  — three one-line root-config edits, landed in F01; the cache is never deleted by an agent) —
  **satisfied in F01, `B-02-01` closed**
- DR-23 (`recordBaseFields` is not part of F01 — the card is the contract; `plan.md` corrected)
- DR-24 (F02 QA guard extensions confirmed in writing — recursive exact 19-file `src` pin,
  exact barrel symbol pin; helper grammar bounds recorded: `parsePace` `M:SS` 1-3 digit
  minutes / `H:MM:SS`, `parseDuration` `MM:SS` 1-2 digit minutes / `H:MM:SS`, `toLocalDate`
  UTC-`Z` instants only, lowercase IANA ids accepted, `units/barrel.test.ts` location)
- DR-25 (F03 QA guard extensions confirmed in writing — recursive exact **25**-file
  `packages/shared/src` pin, exact barrel surface **27** symbols; strict-object unknown-key
  assertion convention: parent path + key in `issue.keys` + key in `issue.message`, never the
  key's own path; `provider`/`model`/`timezone` tightening deferred to the Settings (Phase 9)
  and AI-provider (Phase 21) cards)
- DR-26 (F04 QA guard extensions confirmed in writing — recursive exact **29**-file
  `packages/shared/src` pin, exact barrel surface **34** symbols; **QA-only, scoping-only
  adaptation of `tests/f04/dependency-contract.test.mjs` to DR-14 authorized** for the next QA
  pass — `packages/shared` importer must declare exactly `zod`, the other five `packages/*`
  importers stay `{}`, no assertion lowered; `weightKg`/`plannedWeightKg` fractional kilograms
  confirmed correct per Review §5 + REQ-F04-2; `exerciseId`/`name` plain bounded strings →
  `B-02-08`)
- DR-27 (F05 QA guard adaptations confirmed in writing — recursive exact **33**-file
  `packages/shared/src` pin, exact barrel surface **40** symbols, and the DR-26 B
  `tests/f04/dependency-contract.test.mjs` adaptation with **`B-02-06` closed** at
  `tests/f04` **121/121**; the six F05 note rulings — `Plan.version` unbounded and the
  `peakKm`/`stepKm` PM defaults confirmed in force → `B-02-10`, `PlannedTarget` type export
  accepted, F05 free-text fields → `B-02-08` extended, structure-only template validation
  confirmed with the Phase 4 boundary)
- DR-28 (F06 QA guard adaptations confirmed in writing — recursive exact **39**-file
  `packages/shared/src` pin, exact barrel surface **48** symbols; the eight F06 note rulings —
  the dev bounds the card does not state confirmed as PM defaults in force, the `z.record`
  `__proto__` skip accepted with the no-pollution invariant pinned, `Adjustment.params` string
  values → `B-02-08` extended, duplicate `allowedAdjustmentTypes` / the extra erased
  `AgentSnapshotSession` type / `safeTextSchema` vs plain structural labels / guardrails-not-
  schema-rules accepted as-is, **duplicated module-private enums accepted for Phase 2** — a
  DR-17 deviation forced by the exact barrel pin → `B-02-12`, owned by the Phase 8 rule-engine
  card)
- DR-29 (F07 QA guard adaptations confirmed in writing — recursive exact **43**-file
  `packages/shared/src` pin, exact barrel surface **93** symbols; the six F07 note rulings —
  `REVIEW_ENUMS.feltStrength` = `FELT_STRENGTH_IDS` confirmed as the contract and the QA
  leniency → `B-02-14`, the **17-map translation contract confirmed** (no maps for
  `repsInReserve`/`extraSetsPossible`/`sleepQuality`), the single `TankValue` alias, numeric
  type aliases not required (F09 may add), `REVIEW_TRANSLATION_EN` not frozen accepted, and
  F07's uncommitted state → `B-02-13`)

## Working Notes

- **F07 gate (ACCEPT, rework loop 0):** all 9 acceptance criteria PASS, 0 blocker / 0 major /
  0 minor; the card was never amended. The review **ids/ranges/schemas/`describeRpe`/frozen
  `REVIEW_ENUMS`** landed in `review/enums.ts` and the English labels in
  `review/translation.en.ts` (17 contracted maps, §2.3 labels and tips verbatim, `other.tip ===
  null`, no HTML/DOM sink, `Record<EnumId, …>` typing so a missing or extra id fails
  `pnpm typecheck`); `packages/shared/src` **43** files / 727 tests (+47: enums 31, translation
  16), barrel 48 → **93** runtime symbols. Both guard adaptations are confirmed in writing as
  **DR-29 A** (`src` 39 → **43** files — the card's conditional "43/44" is 43; barrel 48 → **93**
  symbols) — the developer stopped and reported the two red point-in-time pins instead of
  touching `tests/**`. QA's 18 mutation controls were all killed; red-first evidence recorded.
  Six notes ruled: 1 → `REVIEW_ENUMS.feltStrength` = `FELT_STRENGTH_IDS` confirmed as the
  contract (`FELT_STRENGTH_VALUES` stays a top-level export; QA's either-list leniency →
  **`B-02-14`**, F08 QA may pin it exactly, no developer action), 2 → **the 17-map translation
  contract confirmed** (no maps for `repsInReserve`/`extraSetsPossible`/`sleepQuality`; a
  Phase 7C/9 UI card may add one additively), 3 → one `TankValue` alias (REQ-F07-5's `TankId`
  is a naming slip, the Interface Contract wins), 4 → numeric-scale `z.infer` aliases not
  required (erased; F09 may add), 5 → `REVIEW_TRANSLATION_EN` not frozen accepted (only
  `REVIEW_ENUMS` is required frozen), 6 → F07 uncommitted → **`B-02-13`** (orchestrator commit
  `phase-02: review enums and English translation [F07]`, explicit paths only, + QA
  fresh-`git clone` re-check). No red suite remains. The F08 card's QA-owned line was amended at
  this gate (`src` 43 → **49** files, barrel 93 → **97** symbols).

- **F06 gate (ACCEPT, rework loop 0):** all 10 acceptance criteria PASS, 0 blocker / 0 major /
  0 minor; the card was never amended. `Advice`/`Adjustment`/`AgentSnapshot`/`AgentOutput` landed
  as strict schema trees (`domain/{advice,adjustment,agent}.ts`), pure, with `...recordBaseShape`
  reuse on the two records, the two-direction `ruleId` cross-field rule, the single
  `proposedAdjustmentSchema` reused by the snapshot engine block and the AI output, a required
  `AgentOutput.schemaVersion: 1`, no envelope on either document, `safeTextSchema` on every
  AI-facing string, and no clock/randomness/`console.`/I-O/network/`eval`/`Function(`;
  `packages/shared/src` 20 files / 680 tests (+109), barrel 40 → **48** runtime symbols. Both
  guard adaptations are confirmed in writing as **DR-28 A** (`src` 33 → 39 files; barrel 40 → 48
  symbols) — the developer stopped and reported the two red point-in-time pins instead of
  touching `tests/**`. QA's 21 mutation controls were all killed; red-first evidence recorded.
  Eight notes ruled: 1 → PM defaults confirmed in force, 2 → `__proto__` skip accepted (the
  invariant — no prototype pollution, primitives only, ≤ 20 keys — is pinned), 3 →
  `Adjustment.params` strings → **`B-02-08` extended**, 4/5/7/8 accepted as-is, 6 → duplicated
  module-private enums accepted for Phase 2 → **`B-02-12`** (Phase 8 rule-engine card decides
  whether to export shared definitions with its own barrel widening). F06 is **uncommitted** →
  **`B-02-11`** (orchestrator commit `phase-02: advice, adjustment and agent output schemas
  [F06]`, explicit paths only, + QA fresh-`git clone` re-check). No red suite remains. The F07
  card's QA-owned line was amended at this gate (`src` 39 → **43/44** files, barrel 48 → **93**
  symbols; no further `tests/f04` action).

- **F05 gate (ACCEPT, rework loop 0):** all 9 acceptance criteria PASS, 0 blocker / 0 major /
  0 minor; the card was never amended. `Template`/`Plan`/`PlannedSession` landed as strict
  schema trees (`domain/{template,plan}.ts`), pure, with `...recordBaseShape` reuse, the
  cross-field strength rule and no execution path; `packages/shared/src` 17 files / 571 tests
  (+82), barrel 34 → 40 runtime symbols. All three guard adaptations are confirmed in writing
  as **DR-27 A** (`src` 29 → 33 files; barrel 34 → 40 symbols; `tests/f04` DR-26 B adaptation)
  and **`B-02-06` is CLOSED** (`tests/f04` 121/121, 8/8 in `dependency-contract.test.mjs` —
  the DR-26 B closure condition of 120/120 was satisfied and exceeded by the allowed stricter
  same-version test). Six notes ruled: 1-2 → `B-02-10`, 4 → `B-02-08` extended, 3/5/6 accepted
  as-is. F05 is **uncommitted** → **`B-02-09`** (orchestrator commit
  `phase-02: template, plan and planned session schemas [F05]`, explicit paths only, + QA
  fresh-`git clone` re-check). **No red Phase 01 suite remains.** The F06 card's QA-owned line
  was amended at this gate (`src` 33 → **39** files, barrel 40 → **48** symbols; no further
  `tests/f04` action).

- **F04 gate (ACCEPT, rework loop 0):** all 10 acceptance criteria PASS, 0 blocker / 0 major /
  1 minor `D-01-F04-1`; the card was never amended. `D-01-F04-1` is a **pre-existing** Phase-01
  guard red since **F01** (`tests/f04/dependency-contract.test.mjs:163-171` still requires every
  `packages/*` lockfile importer to be `{}` while DR-14 allows `zod` in `packages/shared`); it
  touches no F04 requirement, so F04 is accepted and the fix is a QA-only, scoping-only
  adaptation **authorized for the next QA pass (F05 QA)** — backlog **`B-02-06`**, record
  **DR-26 B** — with closure condition `node --test tests/f04/*.test.mjs` → **120/120** and
  **must close before the Phase 02 gate**. F04 is **uncommitted** → **`B-02-07`**: orchestrator
  commit (`phase-02: activity and strength session schemas [F04]`, explicit paths only) + QA
  fresh-`git clone` re-check (`pnpm test` **35 files / 690 tests** ×4 `NODE_ENV`, `pnpm
  typecheck` **8** `Done`, `pnpm build` = pinned baseline, `tests/f01` **75/75**, `tests/f02`…
  `tests/f07`, QA suites **1258** Vitest + **84** `node --test`). `weightKg` fractional ruling
  confirmed; `exerciseId`/`name` plain strings → **`B-02-08`** (F09 / Phase 4 `parseTemplate`
  card decides). The F05 card's QA-owned line was amended at this gate with the two guard files
  and their expected numbers (29 → **33** files, 34 → **40** symbols) plus the `B-02-06` file
  (`D-01-F06-1` class prevention).

- **F03 gate (ACCEPT, rework loop 0):** all 9 acceptance criteria PASS, 0 blocker / 0 major /
  0 minor; the card was never amended. F03 is **uncommitted**: `B-02-04` covers the
  orchestrator commit (`phase-02: goal, fitness profile and user settings schemas [F03]`,
  explicit paths only, never `git add -A`) plus QA's fresh-`git clone` re-check. The two QA
  guard extensions (25-file `src` pin, 27-symbol barrel pin) are confirmed in writing as
  **DR-25**; the six QA notes are ruled in `features/F03-goal-profile-settings-schemas-gate.md`
  (notes 1-2 → `B-02-05`; notes 3-6 accepted as-is, with the unknown-key assertion convention
  recorded for later QA suites).
- **Carry-forward for F06+ (DR-24 A / DR-25 / DR-26 A / DR-27 A):** every feature that adds files
  under `packages/shared/src` or new barrel exports invalidates the `tests/f01` `src` pin and the
  exact barrel-symbol pin — QA extends both (exact set, stricter) and PM confirms in writing at
  that gate. **F05 is done: `src` 29 → 33 files** (`domain/{template,plan}{,.test}.ts`), **barrel
  34 → 40 symbols** (DR-27 A), and `tests/f04/dependency-contract.test.mjs` is adapted and green
  (`B-02-06` closed). **F06: `src` 33 → 39 files**
  (`domain/{advice,adjustment,agent}{,.test}.ts`), **barrel 40 → 48 symbols** (the eight
  REQ-F06-9 runtime values: `adviceSchema`, `adjustmentTypeSchema`, `adjustmentParamsSchema`,
  `adjustmentSchema`, `agentSnapshotSessionSchema`, `agentSnapshotSchema`,
  `proposedAdjustmentSchema`, `agentOutputSchema`; the six types are erased). Both files are
  named in the F06 card's "QA-owned only" line (amended at the F05 gate; no further
  `tests/f04` action). **F06 is done: `src` 33 → 39 files**, **barrel 40 → 48 symbols**
  (DR-28 A). **F07: `src` 39 → 43/44 files** (`review/enums.ts`, `review/translation.en.ts` +
  their colocated `review/*.test.ts`), **barrel 48 → 93 symbols** (the 45 REQ-F07 runtime
  exports) — both files are named in the F07 card's "QA-owned only" line amended at the F06
  gate (no further `tests/f04` action). **F07 is done: `src` 39 → 43 files**, **barrel 48 → 93
  symbols** (DR-29 A). **F08: `src` 43 → 49 files** (`review/{config,pain,late}{,.test}.ts`),
  **barrel 93 → 97 symbols** (the four REQ-F08-6 runtime exports `REVIEW_CONFIG`,
  `derivePainLevel`, `computeLateByHours`, `isLateReview`; the three F08 types are erased) —
  both files are named in the F08 card's "QA-owned only" line amended at the F07 gate.
- **F02 gate (ACCEPT, rework loop 0):** all 11 acceptance criteria PASS, 0 blocker / 0 major /
  0 minor; card never amended. F02 is **uncommitted**: `B-02-03` covers the orchestrator commit
  (`phase-02: unit helpers and date helpers [F02]`, explicit paths only, never `git add -A`)
  plus QA's fresh-`git clone` re-check.
- **Carry-forward for F03+ (DR-24 A):** the barrel/binding test is
  `packages/shared/src/units/barrel.test.ts`; a card whose feature adds barrel exports and
  wants that file edited must list it in Allowed Files explicitly (`D-01-F06-1` class). Every
  feature that adds files under `packages/shared/src` or new barrel exports invalidates the
  `tests/f01` 19-file `src` pin and the exact barrel-symbol pin — QA extends both (stricter,
  scoping-only) and PM confirms in writing at that gate.
- **F01 gate (ACCEPT, rework loop 0):** all 18 acceptance criteria PASS, 0 blocker / 0 major /
  0 minor; the card was amended once (REQ-F01-12 / AC-F01-15..18, DR-22) after the round-0 dev
  report — an amendment, not a defect. F01 is **uncommitted**: `B-02-02` covers the
  orchestrator commit (`phase-02: record envelope, ULID, primitives, untrusted text [F01]`,
  explicit paths only, never `git add -A`) plus QA's fresh-`git clone` re-check.
- Pre-existing local material: `apps/web/.vite/` (now gitignored, ESLint-ignored and
  Prettier-ignored by DR-22; never deleted or edited by an agent — the gate results are
  identical with or without it) and `.openidea/` (Prettier-ignored only, untouched). Neither is
  Phase 2 work and neither may appear in a commit or as evidence.
- Standing gate checks carried from Phase 01: `pnpm typecheck` prints **8** `Done` lines (now
  also asserted by `tests/f01/workspace-contract.test.mjs`); `pnpm test` from the repo root is
  run with `NODE_ENV` unset, `development`, `test` and `production` (DR-12 B rule 5).
- **F02 QA note (from the F01 test report, Note 4) — DONE at F02:** F02 QA extended the
  `tests/f01` `packages/shared` `src` pin to the recursive exact 19-file set and the exact
  barrel-symbol pin (DR-14 "extended per feature", DR-24 A). **DONE again at F03** (25-file
  set; 27-symbol barrel; DR-25), **again at F04** (29-file set; 34-symbol barrel; DR-26 A) and
  **again at F05** (33-file set; 40-symbol barrel; DR-27 A) and **again at F06** (39-file set;
  48-symbol barrel; DR-28 A) and **again at F07** (43-file set — the card's conditional "43/44"
  measured 43; 93-symbol barrel; DR-29 A). **F08 QA repeats the same extension** for
  `review/{config,pain,late}.ts` + colocated tests (**49** files) and the four REQ-F08-6 runtime
  exports (**97** symbols) — both files are named in the amended F08 card.
- Every card lists the earlier-owned guards it invalidates — `tests/f01/**` for F01 and F10,
  `README.md` + `tests/f07/**` for F11. A missing guard file in Allowed Files is the
  `D-01-F06-1` class of defect.
