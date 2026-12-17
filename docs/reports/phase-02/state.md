# Phase 02 State

- Phase: 02
- Title: shared-schemas
- Branch: `phase-02-shared-schemas` (created from `integration` after Phase 01 owner approval)
- Status: **awaiting_owner** (phase complete — full phase regression PASS; owner review pending)
- Current feature: **none — all eleven features ACCEPT.** F08 at rework loop 1 (round 2, closed);
  F01–F07, F09, F10 and F11 at rework loop 0. Phase report:
  `docs/reports/phase-02/phase-report.md`; phase gate: `docs/reports/phase-02/phase-gate.md`.
- Feature order: F01, F02, F03, F04, F05, F06, F07, F08, F09, F10, F11
- Rework loop: **0** (F08 accepted at rework loop 1 of 3; `D-01-F08-1` closed; F09, F10 and F11
  accepted at rework loop 0)
- Blocked: no
- Next: **stop for owner review.** The phase is complete at committed HEAD
  `1984cef072eeff01b86b13ccc9ec934a04e5bee1` on branch `phase-02-shared-schemas`:
  - QA full phase regression **PASS** — `docs/reports/phase-02/phase-regression-report.md`
    (clean clone at `1984cef`, 0 defects): install 0, lint 0, `pnpm typecheck` **8** `Done`,
    `pnpm test` **49 files / 1140 tests** ×4 `NODE_ENV`, `format:check` 0, `pnpm build` = pinned
    baseline, `test:e2e` 0, `wrangler deploy --dry-run` 0 (no deploy), `tests/f01` **76/76**,
    `tests/f02` 38/38, `tests/f03` 76/76, `tests/f04` **121/121**, `tests/f05` 89/89, `tests/f06`
    56/56, `tests/f07` 56/56 (**512/512**), Phase 02 `node --test` **264/264 with zero `not ok`**
    (×3; `f01-vite-ignore-config` 14/14 in the clone, `f02-source-scan` 14/14, F11 suite 19/19),
    isolated Phase 02 Vitest **47 files / 2371 tests** ×3 (+ production), `packages/shared/src`
    **51** files, barrel **103** symbols, `packages/storage` 4 files / 51 tests.
  - PM: `phase-report.md` + `phase-gate.md` written (**DR-36**); `status.md`, `backlog.md`,
    `owner-actions.md`, `memory-bank/activeContext.md` and `memory-bank/progress.md` updated;
    state set to **`awaiting_owner`**.
  - **Twelve backlog items CLOSED** on that evidence: `B-02-02`, `B-02-03`, `B-02-04`, `B-02-07`,
    `B-02-09`, `B-02-11`, `B-02-13`, `B-02-15`, `B-02-16`, `B-02-19`, `B-02-20` and `B-02-21`.
    Still open and **non-blocking**, each owned by a later card: `B-02-05`, `B-02-08`, `B-02-10`,
    `B-02-12`, `B-02-18`, `B-02-22`.
  - **Owner review** (`docs/reports/owner-actions.md` §"Phase 02 owner review"): read
    `phase-gate.md`, `phase-report.md`, `phase-regression-report.md`, `plan.md`, `state.md`,
    `backlog.md`, `decisions.md` (DR-14…DR-36); answer **`OA-05`** (confirm or override the
    recorded contract defaults — DR-18 field-level defaults incl. the required
    `AgentOutput.schemaVersion: 1`, DR-20, DR-22, DR-14); then approve by writing
    `docs/reports/phase-02/OWNER_APPROVED.md` or reject with notes in
    `docs/reports/owner-feedback.md`. **No new manual browser/375 px/offline check applies** —
    Phase 02 is pure data code. **`OWNER_APPROVED.md` does not exist; PM never writes it. No
    merge, no tag** (`m1-ready` only after Phase 11). Phase 03 may not start until the owner
    approval file exists.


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
| F09 | Review schemas (`PainEntry`, `RunReview`, `StrengthReview`, …) | **ACCEPT** (`features/F09-review-schemas-gate.md`) | 0 | QA **PASS WITH NOTES**, 0 blocker / 0 major / **1 minor `D-01-F09-1`** (pre-existing F02 guard: `it.each` in a `node:test` file → suite-definition error, 4 assertions never ran; **not F09 code** → fix **authorized now**, QA-only one-line class, `B-02-17`; does not reopen F09); **14/14 ACs PASS**; F09 **296/296** Vitest ×3 + **20/20** `node --test` ×3, QA Phase 02 **2291/2291** (43 files), **9/9 mutants killed** (incl. guard mutants G1/G2/G3), `tests/f01` **75/75** (`src` pin **51**), `tests/f04` **121/121**, barrel pin **103**, root `pnpm test` **46 files / 1090 tests** ×4 `NODE_ENV`, `pnpm typecheck` **8** `Done`, `pnpm build` = pinned baseline; three guard adaptations confirmed in writing (**DR-33 A**, incl. the DR-32 F04-scan form); notes N1-N7 ruled (**DR-33**); **new standing rule: zero `not ok` lines in every `node --test` claim** (**DR-33 C**); **`B-02-16` (F09 commit + fresh-clone re-check) AUTHORIZED** |
| F10 | `packages/storage`: `StorageAdapter`, `CollectionName`, `mergeRecords` | **ACCEPT** (`features/F10-storage-adapter-and-merge-gate.md`) | 0 | QA **PASS WITH NOTES**, **0 blocker / 0 major / 0 minor**, 10/10 ACs PASS; F10 QA **80** Vitest ×3 + **33** `node --test` ×3, Phase 02 QA Vitest **2371/2371** (47 files), Phase 02 guard run **245/245** with 0 `not ok`, **14 mutants / 14 killed**, `tests/f01` **76/76**, `tests/f04` **121/121**, root `pnpm test` **49 files / 1140 tests** ×4 `NODE_ENV`, `pnpm typecheck` **8** `Done`, `pnpm build` = pinned baseline; the DR-14 `packages/storage` guard adaptation and the **`B-02-17` fix** confirmed in writing (**DR-34 A**), notes N1-N6 ruled (**DR-34 C**); **`B-02-17` CLOSED**; new **`B-02-18`** (non-blocking, `mergeRecords` grammar/ms notes) and **`B-02-19`** (F10 commit + fresh-clone re-check, **AUTHORIZED**) |
| F11 | `README.md` Phase 2 refresh | **ACCEPT** (`features/F11-readme-phase2-refresh-gate.md`) | 0 | QA **PASS WITH NOTES**, 0 blocker / 0 major / **1 minor `D-01-F11-1`** (pre-existing QA-owned F01 guard, **not F11 code** → fix **authorized now**, QA-only scoping, `B-02-20`; does not reopen F11); **6/6 ACs PASS**; F11 QA **19/19** `node --test` ×3 with 0 `not ok` (7 acceptance + 12 negative controls, biting on the Phase 01 README fixture); `tests/f07` **56/56 with `tests/**` untouched**; README diff `21 11` in the three permitted regions; root gauntlet green (install 0, lint 0, `pnpm typecheck` **8** `Done`, `pnpm test` **49 files / 1140 tests** ×4 `NODE_ENV`, format 0, `pnpm build` = pinned baseline, `test:e2e` 0, `tests/f01`…`f07` **512/512**, Phase 02 Vitest **2371/2371**, Phase 02 `node --test` **264/264** in the working tree) and in a fresh clone at `5db4d7e` **except** that one guard (`f01-vite-ignore-config` 12/14, 243/245); notes N1-N4 ruled (**DR-35**); **`B-02-20`** (fix, AUTHORIZED), **`B-02-21`** (F11 commit + fresh-clone re-check, **AUTHORIZED**), **`B-02-22`** (property-suite timeout headroom, non-blocking); F11 card QA-owned line amended |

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
- DR-32 (F09 gate-prep — **card omission closed**: a QA-only, scoping-only adaptation of
  `tests/phase-02/f04-activity-and-strength-schemas/f04-source-scan.test.mjs` is
  **authorized** — scope only `/\bstrengthReview/i` + `/\bRunReview\b/` to the two F04 modules, keep
  `/\blapSchema\b/`/`/\bLapSchema\b/` package-wide and byte-identical, add the positive ownership pin
  `… deepStrictEqual(..., ['review/schemas.ts'])` inside the same `it` so `tests/f04` stays
  **121/121** and the Phase-02 guard run returns to **186/186**; the two card-named pins are
  confirmed in writing — exact `src` 49 → **51**, barrel 97 → **103** with the measured six-name
  diff; **no commit for F09** until an ACCEPT gate → `B-02-16`)
- DR-33 (F09 **ACCEPT at rework loop 0** — A: the three guard adaptations confirmed in writing
  (exact `src` **49 → 51**, exact barrel **97 → 103**, and the DR-32 F04-scan form with its
  definition-form ownership pin and unchanged counts); B: **`D-01-F09-1` fixed now** — QA-only
  one-line class in `tests/phase-02/f02-units-and-date-helpers/f02-source-scan.test.mjs`
  (`it.each(MODULES)` → a `for` loop of `it`; `it.each` stays legal in Vitest files), closure before
  the F10 gate with zero `not ok` lines and the measured count → `B-02-17`; **not** a rework and
  **not** backlogged; C: **new standing rule — every `node --test` claim reports zero `not ok`
  lines**, because `node:test` masks suite-definition errors; D: **`B-02-16` AUTHORIZED** with the
  commit message, explicit path list and expected fresh-clone numbers; E: F10/F11 re-checked —
  neither invalidates a `tests/phase-02` package-wide scan, no card amendment)
- DR-34 (F10 **ACCEPT at rework loop 0** — A: the two QA test edits confirmed in writing (the
  DR-14 item 3 `packages/storage` positive pinning in `tests/f01/workspace-contract.test.mjs`,
  5 placeholder `it`s retired → 6 positive `it`s, exact flat 8-file `src` set, `tests/f01`
  **76/76**; and the `B-02-17` / `D-01-F09-1` fix in `f02-source-scan.test.mjs`,
  `it.each(MODULES)` → `for` loop, **14/14** with **0 `not ok`**, phase-02 guard run **245/245**);
  B: **`B-02-17` CLOSED**; C: notes N1-N6 ruled (N1 accept **76/76** — 75 − 5 + 6 arithmetic, no
  re-merge; N2 instant-grammar leniency and N3 ms resolution accepted as-is → **`B-02-18`**;
  N4 within-input duplicate ties without tombstone preference accepted as the literal
  REQ-F10-6 rules 4-5 + DR-16; N5 literal `isTombstone` accepted; N6 three QA-side
  test-expectation errors accepted, no implementation defect); D: **`B-02-19` (F10 commit +
  fresh-clone re-check) AUTHORIZED**, **`B-02-18`** opened non-blocking; E: the F09 commit
  exists at `45161f2` and the `B-02-17` fix shipped with F10, **`B-02-16`'s fresh-clone
  re-check still outstanding**, F11 re-checked — no card amendment, `B-02-08`/`B-02-12` gain no
  new member)
- DR-35 (F11 **ACCEPT at rework loop 0** — A: F11 accepted on 6/6 ACs, the QA 19-test guard
  (7 acceptance + 12 negative controls) biting on the Phase 01 README fixture, `tests/f07`
  **56/56 with `tests/**` untouched**, README diff `21 11` in the three permitted regions, the
  root gauntlet green in the working tree and in a fresh clone at `5db4d7e`; B: **`D-01-F11-1`
  fixed now, QA-only, not a rework and not backlogged** — one file
  `tests/phase-02/f01-record-envelope-and-ulid/f01-vite-ignore-config.test.mjs`: cache-presence
  test working-tree-aware (present → every assertion verbatim; absent in a clone → the test
  still runs and passes on a real invariant, recommended `git ls-files apps/web/.vite` empty),
  `git check-ignore` probe path-existence-independent (trailing-slash directory form and/or
  `--no-index`, keeping the three probes and the `.gitignore:\d+:\.vite/` pin), a bite proof in
  the clone, closure = fresh clone **264/264 with zero `not ok`** and the working tree the same,
  per-file count reported as measured (default **14**) → **`B-02-20`**; C: notes N1-N4 ruled
  (N1 = concurrent-load property-suite timeouts accepted, **the phase regression runs the
  phase-02 Vitest runner isolated** → **`B-02-22`**; N2 = F11 uncommitted → **`B-02-21`**;
  N3 = QA-owned test defect, correctly not edited mid-pass; N4 = dev-report claims reproduced);
  D: **`B-02-21` (F11 commit `phase-02: README Phase 2 refresh [F11]`, explicit paths only, then
  the fix commit `phase-02: clone-safe f01 vite-ignore guard [gate]`, then QA fresh-clone
  re-check at that HEAD) AUTHORIZED** — that one clone closes `B-02-20`, `B-02-21` and the ten
  outstanding `B-02-02`…`B-02-19` items; **F11 card QA-owned line amended** to name the
  authorized file; `B-02-05`/`B-02-08`/`B-02-10`/`B-02-12`/`B-02-18` unchanged)
- DR-36 (Phase 02 **gate** — full regression **PASS** at `1984cef` (final: install 0, lint 0,
  typecheck **8** `Done`, `pnpm test` **49/1140** ×4 `NODE_ENV`, format 0, build = baseline,
  `test:e2e` 0, dry-run 0, `tests/f01`…`f07` **512/512**, Phase 02 `node --test` **264/264** ×3
  with zero `not ok`, isolated Phase 02 Vitest **47/2371** ×3 + production, 213 spec-derived
  probe assertions ×4 `TZ`); **the twelve outstanding items CLOSED** (`B-02-02`, `B-02-03`,
  `B-02-04`, `B-02-07`, `B-02-09`, `B-02-11`, `B-02-13`, `B-02-15`, `B-02-16`, `B-02-19`,
  `B-02-20`, `B-02-21`); regression notes **N-R-01…N-R-08** ruled (no action); `B-02-05`,
  `B-02-08`, `B-02-10`, `B-02-12`, `B-02-18`, `B-02-22` carried non-blocking to later cards;
  **owner gate REQUIRED**, milestone tag **not yet**, no `OWNER_APPROVED.md`, no merge, no tag)

## Working Notes

- **Phase 02 gate (written, `awaiting_owner`) — DR-36:** all eleven features ACCEPT (F08 at rework
  loop 1; the other ten at rework loop 0), 0 blocker / 0 major / 0 minor open; QA's full phase
  regression **PASS** from a clean clone at `1984cef` (0 defects; numbers in `phase-report.md`
  §"Commands / Regression" and `phase-gate.md` §"Full regression evidence"); `phase-report.md` +
  `phase-gate.md` written; the twelve outstanding backlog items **CLOSED**; six non-blocking items
  carried (`B-02-05`, `B-02-08`, `B-02-10`, `B-02-12`, `B-02-18`, `B-02-22`); owner gate
  **REQUIRED** (`OA-05` is the single confirmation item — the DR-18/DR-20/DR-22/DR-14 defaults);
  **PM did not write `OWNER_APPROVED.md`; the branch is not merged and not tagged**; Phase 03 is
  blocked until the owner approval file exists.

- **F11 gate (ACCEPT, rework loop 0) — `features/F11-readme-phase2-refresh-gate.md`:** QA
  verdict **PASS WITH NOTES**, 0 blocker / 0 major / **1 minor `D-01-F11-1`** (pre-existing
  QA-owned F01 guard, not F11 code → fixed now, QA-only scoping, **`B-02-20`**), **6/6 ACs
  PASS**. Evidence: F11 QA **19/19** ×3 with 0 `not ok` (the guard fails on the Phase 01 README
  fixture; 12 negative controls), `tests/f07` **56/56 with no edit**, README diff `21 11` in the
  three permitted regions only, `tests/f01` **76/76**, `tests/f02`…`f07` 512/512, Phase 02
  Vitest **2371/2371** (47 files), Phase 02 `node --test` **264/264** (working tree) and
  **243/245** in a fresh clone at `5db4d7e` (the one guard), root `pnpm test` **49 files / 1140
  tests** ×4 `NODE_ENV`, `pnpm typecheck` **8** `Done`, `pnpm build` = pinned baseline.
  **`B-02-20` (fix) and `B-02-21` (F11 commit + clone re-check) AUTHORIZED; `B-02-22` opened
  non-blocking.** Notes N1-N4 ruled (**DR-35 C**). **All eleven features ACCEPT — next is phase
  completion.**

- **F10 gate (ACCEPT, rework loop 0) — `features/F10-storage-adapter-and-merge-gate.md`:** QA
  verdict **PASS WITH NOTES**, **0 blocker / 0 major / 0 minor**, **10/10 ACs PASS**; F10 QA
  **80** Vitest ×3 + **33** `node --test` ×3, Phase 02 QA Vitest **2371/2371** (47 files),
  Phase 02 guard run **245/245** with 0 `not ok`, **14 mutants / 14 killed**, `tests/f01`
  **76/76**, `tests/f04` **121/121**, root `pnpm test` **49 files / 1140 tests** ×4 `NODE_ENV`,
  `pnpm typecheck` **8** `Done`, `pnpm build` = pinned baseline. Delivered:
  `packages/storage/src/{types,adapter,merge}.ts` + rewritten barrel (`PACKAGE_NAME` retired) +
  4 colocated test files (51 tests); `CollectionName`/`COLLECTION_NAMES` = the nine Phase 4
  names, `StorageAdapter` seven members with both `read` overloads, `mergeRecords` pure LWW
  with tombstones, code-unit sort and a component-wise instant check (no `Date.parse`
  rollover). **`B-02-17` CLOSED** (fix landed, `f02-source-scan.test.mjs` **14/14** with 0
  `not ok`, PM count confirmed by measurement); **`B-02-19` AUTHORIZED** (F10 commit, explicit
  paths, `package.json`/`pnpm-lock.yaml` out); **`B-02-18`** opened non-blocking. Notes N1-N6
  ruled (**DR-34 C**). **F11 was the last feature — now ACCEPT at rework loop 0.**

- **F09 gate (ACCEPT, rework loop 0) — `features/F09-review-schemas-gate.md`:** QA verdict **PASS
  WITH NOTES** (0 blocker / 0 major / **1 minor `D-01-F09-1`**), **14/14 ACs PASS**; F09 **296/296**
  Vitest ×3 + **20/20** `node --test` ×3, QA Phase 02 **2291/2291** (43 files), **9/9 mutants killed**
  (M1-M6 schema + G1-G3 guard), `tests/f01` **75/75** (`src` pin **51**), `tests/f04` **121/121**,
  barrel pin **103**, root `pnpm test` **46 files / 1090 tests** ×4 `NODE_ENV`, `pnpm typecheck` **8**
  `Done`, `pnpm build` = pinned baseline. The three guard adaptations were PM-reviewed in the files —
  scoping-only, exact sets kept, and the F04 scan in the authorized DR-32 form (lap patterns
  package-wide byte-identical, review patterns filtered to the two F04 modules, definition-form
  ownership pin inside the same `it`, counts unchanged). **`D-01-F09-1` (pre-existing F02 guard,
  `it.each` in a `node:test` file → 4 `AC-F02-10` assertions never ran; `node:test` hides it in
  `# fail`) is fixed now, QA-only, one line class → `B-02-17`, closed before the F10 gate; F09 does
  not reopen.** New standing rule (**DR-33 C**): every `node --test` claim reports **zero `not ok`**
  lines. **`B-02-16` (F09 commit + fresh-clone re-check) AUTHORIZED** — explicit paths only, and the
  F02 guard fix joins that commit only if it lands first.

- **F09 gate-prep (dev report received; gate not yet opened):** the developer delivered
  `review/schemas.ts` + `review/schemas.test.ts` (97 tests) + one barrel line and reported three
  red point-in-time pins: the two the card names and a third it does not —
  `tests/phase-02/f04-activity-and-strength-schemas/f04-source-scan.test.mjs` (`AC-F04-9` leaf
  `:111-124` scans all of `packages/shared/src` for `/\bstrengthReview/i` / `/\bRunReview\b/` and
  asserts `[]`). He stopped and reported instead of editing `tests/**` (DR-10 rule 1 / DR-14 item 5)
  — correct. PM ruling **DR-32**: card omission (`D-01-F06-1` class), adaptation authorized as
  scoping-only **plus** a stricter positive ownership pin; card QA-owned line now names three files.
  Measured state before the QA edit: `tests/f01` **74/75** (`src` pin), f01 barrel `AC-F01-10`
  (205/206; `tests/phase-02` 1994/1995), Phase-02 `node --test` **185/186** (this leaf), `tests/f04`
  **121/121**, colocated review **209/209**, root `pnpm test` 46 files / 1090 tests ×4 `NODE_ENV`,
  `pnpm typecheck` **8** `Done`, `pnpm build` = pinned baseline. **F09 is uncommitted → `B-02-16`;
  no commit until ACCEPT.**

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
  "QA-owned only" line amended at the F08 gate. **DR-32 adds the third class of invalidated guard:**
  a `tests/phase-02/**` **source scan that walks all of `packages/shared/src`** — the F09 card now
  names the F04 scan too, and every later card must check for these scans (not just the two pins).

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
  class of defect (prevented for F09 at this gate). **F11 invalidated no guard by measurement**
  (`tests/**` untouched before QA's own F11 files; `tests/f07` 56/56 unedited, no `tests/f01` or
  `tests/phase-02` scan red) — the F11 card's QA-owned line was amended at the F11 gate only to
  name `tests/phase-02/f01-record-envelope-and-ulid/f01-vite-ignore-config.test.mjs` for the
  authorized `D-01-F11-1` fix (`B-02-20`).
- **Standing rule added at the F11 gate (DR-35 C, for the phase regression):** run the phase-02
  Vitest runner **isolated** — the two 10,000-case property suites (`f09-property.test.ts`,
  `f10-merge-property.test.ts`) can time out at the 5 s default when `pnpm build` and the
  phase-01 suites run concurrently (`B-02-22`, non-blocking; isolated ×3 → 2371/2371).
