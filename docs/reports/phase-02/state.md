# Phase 02 State

- Phase: 02
- Title: shared-schemas
- Branch: `phase-02-shared-schemas` (created from `integration` after Phase 01 owner approval)
- Status: in_progress
- Current feature: **F04**
- Feature order: F01, F02, F03, F04, F05, F06, F07, F08, F09, F10, F11
- Rework loop: 0
- Blocked: no
- Next: **developer builds F04** — `Activity` (+ `ActivityLap`) and `StrengthSession` (+
  `StrengthSet`, `StrengthExercise`, the single `strengthTemplateSchema` /
  `strengthSkipReasonSchema`) in `packages/shared/src/domain/{activity,strength}.ts` + the
  barrel per `docs/reports/phase-02/features/F04-activity-and-strength-schemas.md` → QA
  verifies (`tests/phase-02/f04-*/**`, DR-21; F04 QA also extends the `tests/f01`
  `packages/shared` `src` pin 25 → **29** files and the
  `tests/phase-02/f01…/barrel.test.ts` exact-set pin 27 → **34** symbols, DR-14 item 3 /
  DR-24 A / DR-25) → PM gate

## Feature Status

| Id | Feature | Gate | Rework loop | Notes |
|---|---|---|---|---|
| F01 | Record envelope, ULID, primitives, untrusted text (+ `zod` in `packages/shared`, `tests/f01` guard adaptation, `B-01-01` guard, DR-22 `.vite` ignores) | **ACCEPT** (`features/F01-record-envelope-and-ulid-gate.md`) | 0 | QA **PASS WITH NOTES**, 0 defects; `tests/f01` **75/75**, QA suites **206 + 33**; root gates green incl. `pnpm typecheck` **8** `Done`, `pnpm test` 25 files / 339 tests ×4 `NODE_ENV`, `pnpm build` = Phase 01 baseline; **`B-01-01` and `B-02-01` closed**; new **`B-02-02`** (F01 uncommitted → commit authorized + fresh-clone re-check) |
| F02 | Unit helpers (pace, duration) and date helpers | **ACCEPT** (`features/F02-units-and-date-helpers-gate.md`) | 0 | QA **PASS WITH NOTES**, 0 defects; 11/11 ACs PASS; `tests/f01` **75/75**, QA suites **312 + 11** (`tests/phase-02` total 518), `pnpm test` **30 files / 530 tests** ×4 `NODE_ENV`, `pnpm typecheck` **8** `Done`, `pnpm build` = pinned baseline; two QA guard extensions confirmed in writing (**DR-24**); new **`B-02-03`** (F02 uncommitted → commit authorized + fresh-clone re-check) |
| F03 | `Goal`, `FitnessProfile` (+ `RunResult`), `UserSettings` schemas | **ACCEPT** (`features/F03-goal-profile-settings-schemas-gate.md`) | 0 | QA **PASS WITH NOTES**, 0 defects; 9/9 ACs PASS; `tests/f01` **75/75**, QA suites **401 + 20** (`tests/phase-02` total **919** Vitest + 64 `node --test`), `pnpm test` **33 files / 607 tests** ×4 `NODE_ENV`, `pnpm typecheck` **8** `Done`, `pnpm build` = pinned baseline, 9/9 mutants killed; two QA guard extensions confirmed in writing (**DR-25**); 6 QA notes ruled; new **`B-02-04`** (F03 uncommitted → commit authorized + fresh-clone re-check) and **`B-02-05`** (later Settings/Phase 21 tightening) |
| F04 | `Activity` (+ laps), `StrengthSession` schemas | **current** | 0 | card written: `features/F04-activity-and-strength-schemas.md`; QA-owned guard line amended (25 → 29 files, 27 → 34 barrel symbols) |
| F05 | `Template`, `Plan`, `PlannedSession` schemas | planned | 0 | card written |
| F06 | `Advice`, `Adjustment`, `AgentSnapshot`, `AgentOutput` schemas | planned | 0 | card written |
| F07 | Review enums (versioned) + English translation file | planned | 0 | card written |
| F08 | `REVIEW_CONFIG`, `derivePainLevel`, `computeLateByHours` | planned | 0 | card written |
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

## Working Notes

- **F03 gate (ACCEPT, rework loop 0):** all 9 acceptance criteria PASS, 0 blocker / 0 major /
  0 minor; the card was never amended. F03 is **uncommitted**: `B-02-04` covers the
  orchestrator commit (`phase-02: goal, fitness profile and user settings schemas [F03]`,
  explicit paths only, never `git add -A`) plus QA's fresh-`git clone` re-check. The two QA
  guard extensions (25-file `src` pin, 27-symbol barrel pin) are confirmed in writing as
  **DR-25**; the six QA notes are ruled in `features/F03-goal-profile-settings-schemas-gate.md`
  (notes 1-2 → `B-02-05`; notes 3-6 accepted as-is, with the unknown-key assertion convention
  recorded for later QA suites).
- **Carry-forward for F04+ (DR-24 A / DR-25):** every feature that adds files under
  `packages/shared/src` or new barrel exports invalidates the `tests/f01` `src` pin and the
  exact barrel-symbol pin — QA extends both (exact set, stricter) and PM confirms in writing
  at that gate. F04: `src` 25 → **29** files (`domain/{activity,strength}{,.test}.ts`), barrel
  27 → **34** symbols (7 runtime: `strengthTemplateSchema`, `strengthSkipReasonSchema`,
  `strengthSetSchema`, `strengthExerciseSchema`, `strengthSessionSchema`, `activityLapSchema`,
  `activitySchema`). Both files are named in the F04 card's QA-owned line.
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
  set; 27-symbol barrel; DR-25). F04 QA repeats the same extension for
  `domain/{activity,strength}{,.test}.ts` (29 files) and the seven REQ-F04-9 runtime symbols
  (34) — both files are named in the F04 card.
- Every card lists the earlier-owned guards it invalidates — `tests/f01/**` for F01 and F10,
  `README.md` + `tests/f07/**` for F11. A missing guard file in Allowed Files is the
  `D-01-F06-1` class of defect.
