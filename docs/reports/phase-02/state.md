# Phase 02 State

- Phase: 02
- Title: shared-schemas
- Branch: `phase-02-shared-schemas` (created from `integration` after Phase 01 owner approval)
- Status: in_progress
- Current feature: **F09** (review schemas — card issued)
- Feature order: F01, F02, F03, F04, F05, F06, F07, F08, F09, F10, F11
- Rework loop: **0** (F08 accepted at rework loop 1 of 3; `D-01-F08-1` closed)
- Blocked: no
- Next: **developer builds F09** per
  `docs/reports/phase-02/features/F09-review-schemas.md` (`PainEntry`, `RunReview`,
  `StrengthExerciseReview`, `StrengthReview`, `NextDayFollowUp`, `WeeklyReview` in
  `packages/shared/src/review/schemas.ts` + the barrel; allowed files
  `review/schemas.ts`, `review/schemas.test.ts`, `packages/shared/src/index.ts`, the F09 dev
  report) → **QA verifies** (F09 suite; QA Phase 02 Vitest ≥ 1995 + the new F09 tests;
  `node --test` **186/186**; guard pins extended by QA — `tests/f01/workspace-contract.test.mjs`
  exact `src` set 49 → **51** (`review/schemas{,.test}.ts`) and
  `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` exact runtime surface 97 → **103**
  (the six REQ-F09-9 schema values), QA confirms the measured set; `tests/f01` **75/75**,
  `tests/f04` **121/121**; root gauntlet incl. `pnpm typecheck` **8** `Done` and `pnpm test` in
  all four `NODE_ENV` values) → PM gate. `PainEntry` must be assignable to F08's `PainEntryLike`
  and F09 must not re-implement `derivePainLevel`.
  **Separately (orchestrator, before the phase gate):** `B-02-15` — commit F08
  (`phase-02: review config, pain and late helpers [F08]`, explicit paths only, never
  `git add -A`) and have QA re-run the fresh-clone re-check (expected numbers in the F08 gate
  §"Fresh-Clone Re-check"). **`B-02-15` plus the F01–F07 commit items must close before the
  Phase 02 gate.**


## Feature Status

| Id | Feature | Gate | Rework loop | Notes |
|---|---|---|---|---|
| F01 | Record envelope, ULID, primitives, untrusted text (+ `zod` in `packages/shared`, `tests/f01` guard adaptation, `B-01-01` guard, DR-22 `.vite` ignores) | **ACCEPT** (`features/F01-record-envelope-and-ulid-gate.md`) | 0 | QA **PASS WITH NOTES**, 0 defects; `tests/f01` **75/75**, QA suites **206 + 33**; root gates green incl. `pnpm typecheck` **8** `Done`, `pnpm test` 25 files / 339 tests ×4 `NODE_ENV`, `pnpm build` = Phase 01 baseline; **`B-01-01` and `B-02-01` closed**; new **`B-02-02`** (F01 uncommitted → commit authorized + fresh-clone re-check) |
| F02 | Unit helpers (pace, duration) and date helpers | **ACCEPT** (`features/F02-units-and-date-helpers-gate.md`) | 0 | QA **PASS WITH NOTES**, 0 defects; 11/11 ACs PASS; `tests/f01` **75/75**, QA suites **312 + 11** (`tests/phase-02` total 518), `pnpm test` **30 files / 530 tests** ×4 `NODE_ENV`, `pnpm typecheck` **8** `Done`, `pnpm build` = pinned baseline; two QA guard extensions confirmed in writing (**DR-24**); new **`B-02-03`** (F02 uncommitted → commit authorized + fresh-clone re-check) |
| F03 | `Goal`, `FitnessProfile` (+ `RunResult`), `UserSettings` schemas | **ACCEPT** (`features/F03-goal-profile-settings-schemas-gate.md`) | 0 | QA **PASS WITH NOTES**, 0 defects; 9/9 ACs PASS; `tests/f01` **75/75**, QA suites **401 + 20** (`tests/phase-02` total **919** Vitest + 64 `node --test`), `pnpm test` **33 files / 607 tests** ×4 `NODE_ENV`, `pnpm typecheck` **8** `Done`, `pnpm build` = pinned baseline, 9/9 mutants killed; two QA guard extensions confirmed in writing (**DR-25**); 6 QA notes ruled; new **`B-02-04`** (F03 uncommitted → commit authorized + fresh-clone re-check) and **`B-02-05`** (later Settings/Phase 21 tightening) |
| F04 | `Activity` (+ laps), `StrengthSession` schemas | **ACCEPT** (`features/F04-activity-and-strength-schemas-gate.md`) | 0 | QA **PASS WITH NOTES**, 0 blocker / 0 major / 1 minor `D-01-F04-1` (stale Phase-01 `tests/f04` dependency guard, red since F01, outside F04 scope → `B-02-06`, closed at F05); 10/10 ACs PASS; 17/17 mutants killed; `tests/f01` **75/75**, QA suites **339 + 20** (`tests/phase-02` total **1258** Vitest + **84** `node --test`), `pnpm test` **35 files / 690 tests** ×4 `NODE_ENV`, `pnpm typecheck` **8** `Done`, `pnpm build` = pinned baseline; two QA guard extensions confirmed in writing (**DR-26 A**); `weightKg` ruling confirmed; **`B-02-07`** (F04 uncommitted), **`B-02-08`** (`exerciseId`/`name` plain strings) |
| F05 | `Template`, `Plan`, `PlannedSession` schemas | **ACCEPT** (`features/F05-template-plan-session-schemas-gate.md`) | 0 | QA **PASS WITH NOTES**, 0 blocker / 0 major / 0 minor; 9/9 ACs PASS; card never amended; 16 mutants / 17 kills; `tests/f01` **75/75**, `tests/f04` **121/121**, QA suites **326 + 23** (`tests/phase-02` total **1584** Vitest + **107** `node --test`), `pnpm test` **37 files / 772 tests** ×4 `NODE_ENV`, `packages/shared` 17 files / 571 tests, `pnpm typecheck` **8** `Done`, `pnpm build` = pinned baseline; three QA guard adaptations confirmed in writing (**DR-27 A**: 33-file `src` pin, 40-symbol barrel, the DR-26 B `tests/f04` adaptation); **`B-02-06` CLOSED**; six notes ruled (1-2 → `B-02-10`; 4 → `B-02-08` extended; 3/5/6 as-is); **`B-02-09`** (F05 uncommitted) and **`B-02-10`** |
| F06 | `Advice`, `Adjustment`, `AgentSnapshot`, `AgentOutput` schemas | **ACCEPT** (`features/F06-advice-adjustment-agent-schemas-gate.md`) | 0 | QA **PASS WITH NOTES**, 0 blocker / 0 major / 0 minor; 10/10 ACs PASS; card never amended; **21 mutants / 21 kills**; `tests/f01` **75/75**, `tests/f04` **121/121**, QA suites **132 + 30** (`tests/phase-02` total **1716** Vitest + **137** `node --test`), `pnpm test` **40 files / 881 tests** ×4 `NODE_ENV`, `packages/shared` 20 files / 680 tests, `pnpm typecheck` **8** `Done`, `pnpm build` = pinned baseline; two QA guard adaptations confirmed in writing (**DR-28 A**: 39-file `src` pin, 48-symbol barrel); eight notes ruled (1 → PM defaults confirmed in force, 2 → `__proto__` skip accepted, 3 → `B-02-08` extended, 6 → duplicated private enums accepted → `B-02-12`); **`B-02-11`** (F06 uncommitted) and **`B-02-12`** |
| F07 | Review enums (versioned) + English translation file | **ACCEPT** (`features/F07-review-enums-and-translation-gate.md`) | 0 | QA **PASS WITH NOTES**, 0 blocker / 0 major / 0 minor; 9/9 ACs PASS; card never amended; **18 mutants / 18 kills**; `tests/f01` **75/75**, `tests/f04` **121/121**, QA suites **165 + 23** (`tests/phase-02` total **1881** Vitest + **160** `node --test`), `pnpm test` **42 files / 928 tests** ×4 `NODE_ENV`, `packages/shared` review tests 47/47, `pnpm typecheck` **8** `Done`, `pnpm build` = pinned baseline; two QA guard adaptations confirmed in writing (**DR-29 A**: 43-file `src` pin, 93-symbol barrel); six notes ruled (1 → `feltStrength` = `FELT_STRENGTH_IDS`, `B-02-14`; 2 → 17-map translation contract confirmed; 3/4/5 as-is; 6 → `B-02-13`); **`B-02-13`** (F07 uncommitted) |
| F08 | `REVIEW_CONFIG`, `derivePainLevel`, `computeLateByHours`, `isLateReview` | **ACCEPT** round 2 (`features/F08-review-config-pain-late-helpers-gate.md`) | **1** | Round 1 **SEND BACK** on `D-01-F08-1` (calendar-impossible instants accepted via `Date.parse` rollover) → rework instruction R-01 → **round 2 ACCEPT**: QA **PASS WITH NOTES**, **0 blocker / 0 major / 0 minor**, `D-01-F08-1` **CLOSED** (delivered test flips PASS **unedited**, 3/3), 8/8 ACs PASS, F08 **114/114** Vitest ×3 + **26/26** `node --test` ×3, QA Phase 02 **1995/1995** ×3 + **186/186** `node --test`, colocated review **112/112**, `tests/f01` **75/75**, `tests/f04` **121/121**, root `pnpm test` **45 files / 993 tests** ×4 `NODE_ENV`, `pnpm typecheck` **8** `Done`, `pnpm build` = pinned baseline; new mutation controls ML1/ML2/ML5 killed by the delivered test (+ML3 by colocated rows), ML4/ML6/ML7 equivalent; accepted grammar **not narrowed** (0 of 7,704 schema-valid instants lost); guard pins unchanged **49 / 97**; QA guard adaptations (**DR-30 A**), dev flags (**DR-30 B**), round-2 notes N1-N4 ruled (**DR-31**); **`B-02-14` CLOSED**, **`B-02-15` (F08 commit + fresh-clone re-check) AUTHORIZED** |
| F09 | Review schemas (`PainEntry`, `RunReview`, `StrengthReview`, …) | current | 0 | card issued (`features/F09-review-schemas.md`); QA-owned guard line amended at the F08 gate (exact `src` pin 49 → **51**, barrel surface 97 → **103**, QA confirms the measured set) |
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
  exact barrel symbol pin; helper grammar bounds recorded)
- DR-25 (F03 QA guard extensions confirmed in writing — recursive exact **25**-file
  `packages/shared/src` pin, exact barrel surface **27** symbols; strict-object unknown-key
  assertion convention; `provider`/`model`/`timezone` tightening deferred to Phase 9 / Phase 21)
- DR-26 (F04 QA guard extensions confirmed in writing — exact **29**-file `src` pin, **34**-symbol
  barrel; QA-only, scoping-only adaptation of `tests/f04/dependency-contract.test.mjs` authorized;
  `weightKg`/`plannedWeightKg` fractional kilograms confirmed correct; `exerciseId`/`name` plain
  bounded strings → `B-02-08`)
- DR-27 (F05 QA guard adaptations confirmed in writing — exact **33**-file `src` pin, **40**-symbol
  barrel, and the `tests/f04` adaptation with **`B-02-06` closed** at **121/121**; six F05 note
  rulings incl. `Plan.version` unbounded + `peakKm`/`stepKm` defaults → `B-02-10`)
- DR-28 (F06 QA guard adaptations confirmed in writing — exact **39**-file `src` pin, **48**-symbol
  barrel; eight F06 note rulings incl. `Adjustment.params` strings → `B-02-08` extended and the
  duplicated module-private enums accepted for Phase 2 → `B-02-12`)
- DR-29 (F07 QA guard adaptations confirmed in writing — exact **43**-file `src` pin, **93**-symbol
  barrel; six F07 note rulings incl. `REVIEW_ENUMS.feltStrength` = `FELT_STRENGTH_IDS` → `B-02-14`
  and the 17-map translation contract confirmed)
- DR-30 (F08 round-1 rulings — A: exact **49**-file `src` pin and **97**-symbol barrel confirmed;
  B: `D-01-F08-1` fixed in rework 1 via module-local calendar/time-of-day component bounds in
  `review/late.ts`, the accepted instant grammar confirmed, `ReviewConfig = typeof REVIEW_CONFIG`
  confirmed with the widening deferred to the consuming phase)
- DR-31 (F08 round-2 ACCEPT — `D-01-F08-1` **CLOSED** with the delivered test flipping PASS
  unedited and the accepted grammar un-narrowed; 4 non-equivalent mutants killed, ML4/ML6/ML7
  equivalent; QA notes N1-N4 ruled; **`B-02-14` CLOSED**; **`B-02-15` authorized** with paths and
  expected numbers; F09 card QA-owned guard line amended — 49 → **51** files, 97 → **103** symbols)

## Working Notes

- **F08 gate round 2 (ACCEPT, rework loop 1):** round 2 verdict **PASS WITH NOTES** — 0 blocker /
  0 major / 0 minor, `D-01-F08-1` **CLOSED**, 8/8 ACs PASS. The fix stayed inside R-01: module-local
  calendar/time-of-day component bounds in `review/late.ts` (~30 lines + `daysInMonth`/`isLeapYear`),
  checked **as written** before `Date.parse`, both argument positions, `Z` and numeric offsets; no
  F01 import, no new export, no new file, no signature change, no threshold literal, no clock. The
  delivered `D-01-F08-1` test flipped PASS **unedited** (3/3; test/fixture mtimes predate the code,
  `git diff --numstat -- tests/` unchanged). Accepted grammar **not narrowed** (0 of 7,704
  `isoDateTimeSchema`-valid Z instants lost; optional-seconds and numeric-offset forms kept;
  naive/date-only still rejected); independent 31,752-string corpus and 5,136 real instants exact.
  Triangles closed: `B-02-14` (exact `FELT_STRENGTH_IDS` pin, M28) **CLOSED**; `B-02-15` (F08 commit
  + QA fresh-clone re-check) **AUTHORIZED** with paths and expected numbers; F09 card QA-owned line
  amended so both invalidated guard files are named (49 → **51** files, 97 → **103** symbols) —
  `D-01-F06-1` class prevention. **F09 is the current feature.**

- **F08 gate round 1 (SEND BACK, rework loop 1) — history:** QA verdict **PASS WITH NOTES**, 0
  blocker / 0 major / **1 minor `D-01-F08-1`**, 8/8 ACs PASS, 113/114 F08 Vitest + 26/26
  `node --test`, **28 mutants / 28 kills**, red-first evidence. **`D-01-F08-1` fixed now, not
  backlogged:** V8's `Date.parse` rolled calendar-impossible instants over (`2026-02-30T10:00:00Z` →
  96 h instead of `RangeError`), so the same input was accepted in Node and rejected in another
  engine and the helper returned hours for a **different** instant — against REQ-F08-3 and against
  the package's own `isoDateTimeSchema`, which F09 will run on the same stored fields. Rejected
  alternatives: ACCEPT + backlog (red QA test in an accepted feature — `B-01-06` precedent) and
  removing/skipping the test (weakens coverage). QA guard adaptations confirmed (**DR-30 A**);
  dev flags ruled (**DR-30 B**); card clarified (REQ-F08-3 + AC-F08-6, nothing weakened).

- **F07 gate (ACCEPT, rework loop 0):** all 9 ACs PASS, 0 blocker / 0 major / 0 minor; card never
  amended; review ids/ranges/schemas/`describeRpe`/frozen `REVIEW_ENUMS` in `review/enums.ts` and the
  English labels in `review/translation.en.ts` (17 contracted maps, `other.tip === null`, no HTML/DOM
  sink); `src` 43 files / 727 tests, barrel 48 → **93** symbols (**DR-29 A**); 18 mutants / 18 kills;
  six notes ruled; F07 uncommitted → **`B-02-13`**.

- **F06 gate (ACCEPT, rework loop 0):** all 10 ACs PASS, 0 blocker / 0 major / 0 minor; card never
  amended; `Advice`/`Adjustment`/`AgentSnapshot`/`AgentOutput` as strict schema trees, pure, single
  `proposedAdjustmentSchema` reused, required `AgentOutput.schemaVersion: 1`, `safeTextSchema` on
  every AI-facing string; barrel 40 → **48** symbols (**DR-28 A**); 21 mutants / 21 kills; eight notes
  ruled (`params` strings → `B-02-08` extended; duplicated private enums → `B-02-12`); F06
  uncommitted → **`B-02-11`**.

- **F05 gate (ACCEPT, rework loop 0):** all 9 ACs PASS; `Template`/`Plan`/`PlannedSession` strict and
  pure with structure-only template validation; barrel 34 → **40** symbols; **`B-02-06` CLOSED**
  (`tests/f04` **121/121**); six notes ruled; F05 uncommitted → **`B-02-09`**.

- **F04 gate (ACCEPT, rework loop 0):** all 10 ACs PASS, 1 minor `D-01-F04-1` (pre-existing Phase-01
  guard red since F01 → `B-02-06`, QA-only DR-14 adaptation authorized, closed at F05); `weightKg`
  fractional ruling confirmed; `exerciseId`/`name` plain strings → **`B-02-08`**; F04 uncommitted →
  **`B-02-07`**.

- **F03 gate (ACCEPT, rework loop 0):** all 9 ACs PASS; guard extensions confirmed (**DR-25**);
  notes 1-2 → **`B-02-05`**, 3-6 as-is; F03 uncommitted → **`B-02-04`**.

- **Carry-forward for F09+ (DR-24 A / DR-25 A / … / DR-31 D):** every feature that adds files under
  `packages/shared/src` or new barrel exports invalidates the `tests/f01` `src` pin and the exact
  barrel-symbol pin — QA extends both (exact set, stricter) and PM confirms in writing at that gate.
  **F08 is done: `src` 43 → 49 files, barrel 93 → 97 symbols (DR-30 A); the rework changed neither.**
  **F09: `src` 49 → 51 files** (`review/schemas{,.test}.ts`), **barrel 97 → 103 symbols** (the six
  REQ-F09-9 runtime schema values; the six types are erased) — both files are named in the F09 card's
  "QA-owned only" line amended at the F08 gate.

- **F02 gate (ACCEPT, rework loop 0):** all 11 ACs PASS; card never amended; F02 uncommitted →
  **`B-02-03`**. **F01 gate (ACCEPT, rework loop 0):** all 18 ACs PASS; card amended once
  (REQ-F01-12 / AC-F01-15..18, DR-22); F01 uncommitted → **`B-02-02`**.

- Pre-existing local material: `apps/web/.vite/` (gitignored, ESLint-ignored and Prettier-ignored by
  DR-22; never deleted or edited by an agent) and `.openidea/` (Prettier-ignored only, untouched).
  Neither is Phase 2 work and neither may appear in a commit or as evidence.
- Standing gate checks carried from Phase 01: `pnpm typecheck` prints **8** `Done` lines (also
  asserted by `tests/f01/workspace-contract.test.mjs`); `pnpm test` from the repo root is run with
  `NODE_ENV` unset, `development`, `test` and `production` (DR-12 B rule 5).
- Every card lists the earlier-owned guards it invalidates — `tests/f01/**` for F01 and F10,
  `README.md` + `tests/f07/**` for F11. A missing guard file in Allowed Files is the `D-01-F06-1`
  class of defect (prevented for F09 at this gate).
