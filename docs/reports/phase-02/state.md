# Phase 02 State

- Phase: 02
- Title: shared-schemas
- Branch: `phase-02-shared-schemas` (created from `integration` after Phase 01 owner approval)
- Status: in_progress
- Current feature: **F02**
- Feature order: F01, F02, F03, F04, F05, F06, F07, F08, F09, F10, F11
- Rework loop: 0
- Blocked: no
- Next: **developer builds F02** — unit helpers (`paceSecPerKm`, `formatPace`, `parsePace`,
  `formatDuration`, `parseDuration`) and date helpers (`isValidLocalDate`, `toLocalDate`,
  `mondayOfWeek`, `weeksBetween`) in `packages/shared/src/units/**` + `src/date/**` →
  QA verifies (`tests/phase-02/f02-*/**` under DR-21) → PM gate

## Feature Status

| Id | Feature | Gate | Rework loop | Notes |
|---|---|---|---|---|
| F01 | Record envelope, ULID, primitives, untrusted text (+ `zod` in `packages/shared`, `tests/f01` guard adaptation, `B-01-01` guard, DR-22 `.vite` ignores) | **ACCEPT** (`features/F01-record-envelope-and-ulid-gate.md`) | 0 | QA **PASS WITH NOTES**, 0 defects; `tests/f01` **75/75**, QA suites **206 + 33**; root gates green incl. `pnpm typecheck` **8** `Done`, `pnpm test` 25 files / 339 tests ×4 `NODE_ENV`, `pnpm build` = Phase 01 baseline; **`B-01-01` and `B-02-01` closed**; new **`B-02-02`** (F01 uncommitted → commit authorized + fresh-clone re-check) |
| F02 | Unit helpers (pace, duration) and date helpers | **in progress** | 0 | card written: `features/F02-units-and-date-helpers.md` |
| F03 | `Goal`, `FitnessProfile`, `UserSettings` schemas | planned | 0 | card written |
| F04 | `Activity` (+ laps), `StrengthSession` schemas | planned | 0 | card written |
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

## Working Notes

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
- **F02 QA note (from the F01 test report, Note 4):** the `tests/f01` `packages/shared` `src`
  file-set pin is the F01 layout — F02 QA must extend it (DR-14 "extended per feature") with
  `units/pace.ts`, `units/duration.ts`, `date/local-date.ts`, `date/week.ts`.
- Every card lists the earlier-owned guards it invalidates — `tests/f01/**` for F01 and F10,
  `README.md` + `tests/f07/**` for F11. A missing guard file in Allowed Files is the
  `D-01-F06-1` class of defect.
