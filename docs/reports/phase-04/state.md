# Phase 04 State

- Phase: 04
- Title: planner
- Branch: `phase-04-planner` (created from `integration` after the Phase 03 owner approval,
  `docs/reports/phase-03/OWNER_APPROVED.md`, 2026-12-17, "Approved. Continue to next phase. Recorded
  defaults accepted as documented.", authorized phase 04)
- Status: in_progress
- Current feature: **F03** — `parseTemplate(json | csv)` (`features/F03-parse-template.md`)
- Feature order: F01, F02, F03, F04, F05, F06, F07
- Rework loop: 0
- Blocked: no
- Next: **developer builds F03**; the next QA pass (F03 QA, or a dedicated QA pass the orchestrator
  schedules first) applies the **DR-54** QA-only fix (`D-04-F02-1` — TypeScript-AST import detection
  in `tests/phase-04/f01-planner-skeleton-and-workspace-links/f01-package-and-purity.test.ts`) and
  re-measures the phase-04 runner green, then QA verifies F03 → PM gate F03.
  Still open and due before the **Phase 04 phase gate**: `B-04-01` (F01 commit + fresh-clone
  re-check), `B-04-02`'s clone half (`tests/f05` **89/89** with zero `not ok`; the working-tree half is
  already measured green in the F02 QA pass), `B-04-03` (F02 commit + fresh-clone re-check) and
  `B-04-04` (the DR-54 fix + closure).

## F02 record (ACCEPT at rework loop 0 — DR-54)

- QA verdict **PASS WITH NOTES**, **0 blocker / 0 major**, **1 minor `D-04-F02-1`** (pre-existing
  QA-owned guard overreach in an F01 pin, **not F02 code**), **AC-F02-1 … AC-F02-8 PASS**. Gate:
  `features/F02-pace-tokens-and-expressions-gate.md`.
- Delivered `packages/planner/src/{pace-token,expression}{,.test}.ts` + additive barrel and
  `index.test.ts` names: `packages/planner/src` **4 → 8** files, runtime surface
  `['PLANNER_LIMITS']` → **1 → 4** names (`parsePaceToken`, `parseExpression`, `evaluateExpression`);
  module-private mirrors of the eight pace tokens / offset ceiling 600 / four variables / three
  functions / 500-char length / depth 8 (REQ-F02-7 forbids imports); single anchored pace regex, a
  hand-written recursive-descent expression parser closing at **six** `ExpressionNode` variants (the
  DR-53 D `binary` node included) and a `typeof`-first, no-precedence evaluator. `packages/planner/`
  `package.json`/`tsconfig.json`, `packages/shared/**`, `packages/fitness/**`, `pnpm-lock.yaml` and
  root configs unchanged; the developer edited no `tests/**` file.
- Measured (QA-run): install 0; lint 0; `pnpm typecheck` **8 `Done`**; `pnpm test` **59 files / 1704
  tests** ×4 `NODE_ENV` (planner project **4 files / 219 tests**: config 15, index 5, pace-token 73,
  expression 126); format 0; build = pinned baseline; `tests/f01` **78/78**, `tests/f04` **121/121**
  (`dependency-contract` 8/8), **`tests/f05` 89/89 with zero `not ok`** (`D-04-F01-01` closure
  reproduces); Phase 02 `node --test` **265/265** with zero `not ok` + isolated Vitest **47 / 2371**;
  isolated Phase 03 QA **44 / 742** + `node --test` **71 suites / 207 tests** with zero `not ok`;
  F02 QA suite **6 files / 281 tests, 3× green, 0 flakes**; phase-04 runner **11 files / 337 tests —
  336 passed, 1 failed (`D-04-F02-1`)**.
- `D-04-F02-1` **fix AUTHORIZED now, QA-only (DR-54) → `B-04-04`**, not backlog-only: the phase-04
  suite cannot be red at a phase gate and the red is a false positive. The raw-text
  `importSpecifiers()` arm matches `require("fs")` / `import("fs")` inside the string literals
  AC-F02-4 requires; the authorized form is TypeScript-AST detection over the same exact 8-file set
  (stricter; string literals ignored by construction) **plus a bite control** and the cosmetic
  describe-title correction. Closure: F01 suite **56/56**, phase-04 runner green (337 expected,
  reported as measured), ×3, `tests/f01` **78/78**; **before the Phase 04 gate**.
- **DR-53 confirmed in writing (DR-54 C):** the five DR-53 B test edits are scoping-only, additive
  and stricter; **DR-53 C** is in F03/F04/F05/F06 (plus the DR-54 bullet added to F03); **DR-53 D** is
  satisfied by the delivered six-variant AST (closed union, no evaluator precedence, malformed
  `binary` → `RangeError`) and by QA's exact deep-equality pins. Notes N-01 … N-07 ruled (N-05
  cosmetic title authorized; N-07 corrects DR-53 A's red count six → **seven** measured).
- **`B-04-03` — F02 uncommitted at gate time; commit AUTHORIZED** (`phase-04: pace tokens and
  expression parser [F02]`) with explicit paths only, never `git add -A`; the DR-54 fix, if it lands
  after, gets its own commit (`phase-04: AST import detection in F01 QA guard [gate]`).

## F02 fresh-clone re-check (`B-04-03`, outstanding)

QA re-runs from a fresh `git clone` at the F02 commit: clone `git status --porcelain` empty before and
after; `pnpm install --frozen-lockfile` 0; `pnpm lint` 0; `pnpm format:check` 0; `pnpm typecheck` **8**
`Done`; `pnpm test` **59 files / 1704 tests** ×4 `NODE_ENV` (`packages/planner` **4 / 219**);
`pnpm build` = pinned baseline; `pnpm test:e2e` 0 (Phase 9 notice); `tests/f01` **78/78** (exact flat
**8**-file planner `src` set, runtime surface 4 names), `tests/f02` 38/38, `tests/f03…f07`
**398/398** sequential → Phase 01 **514/514**, `tests/f04` **121/121**, `tests/f05` **89/89**;
`tests/phase-02` `node --test` **265/265** zero `not ok` + isolated Vitest **47 / 2371**; isolated
Phase 03 **44 / 742** + `node --test` **71 suites / 207 tests** zero `not ok`; isolated Phase 04
**11 files / 337 tests** ×3 — **green with the DR-54 fix, 336/337 without it** (report as measured).
One clone closes `B-04-01`, `B-04-02` and `B-04-03`.


## Features

| Id | Feature | Card | Gate |
|---|---|---|---|
| F01 | planner skeleton, workspace links, `exports` keys, `PLANNER_LIMITS` | `features/F01-planner-skeleton-and-workspace-links.md` | **ACCEPT — rework loop 0** (`features/F01-planner-skeleton-and-workspace-links-gate.md`) |
| F02 | pace-token grammar + named-function expression parser | `features/F02-pace-tokens-and-expressions.md` | **ACCEPT — rework loop 0** (`features/F02-pace-tokens-and-expressions-gate.md`); 1 minor `D-04-F02-1` fixed QA-only by **DR-54** → `B-04-04` |
| F03 | `parseTemplate(json \| csv)` | `features/F03-parse-template.md` | pending |
| F04 | `generatePlan` + warnings | `features/F04-generate-plan.md` | pending |
| F05 | built-in `marathon-2day-v1` template (JSON + CSV) + owner snapshot | `features/F05-builtin-marathon-template.md` | pending |
| F06 | `diffPlans` + `rebaselinePlan` | `features/F06-diff-and-rebaseline.md` | pending |
| F07 | `README.md` Phase 4 refresh (`B-03-01`) | `features/F07-readme-phase4-refresh.md` | pending |

## F01 record (ACCEPT, rework loop 0 — DR-52)

- QA verdict **PASS WITH NOTES**, **0 blocker / 0 major**, **1 minor `D-04-F01-01`** (pre-existing
  PM-owned doc row, not F01 code), **AC-F01-1 … AC-F01-8 all PASS**. Delivered
  `packages/planner/package.json` (exactly `@coach/shared` + `@coach/fitness` as `workspace:*`, no
  dev/peer/optional, no `zod`), `packages/planner/src/{config,config.test,index,index.test}.ts`
  (deep-frozen `PLANNER_LIMITS` with the **10** contracted keys; relative re-export barrel;
  `PACKAGE_NAME` retired), the one additive `"exports": { ".": "./src/index.ts" }` key in
  `packages/shared/package.json` and `packages/fitness/package.json`, `pnpm-lock.yaml` (planner
  importer only, `+8 / −1`); `packages/planner/tsconfig.json`, `packages/shared/src/**`,
  `packages/fitness/src/**`, root configs and `tests/**` untouched by the developer.
- Measured evidence: `pnpm install --frozen-lockfile` 0; `pnpm lint` 0; `pnpm typecheck` **8**
  `Done`; `pnpm test` **57 files / 1503 tests** ×4 `NODE_ENV` (`packages/planner` 2 files / 18
  tests); `pnpm format:check` 0; `pnpm build` = pinned baseline (`dist/index.html` 0.57 kB, CSS
  7.22 kB, JS 348.14 kB │ gzip 108.18 kB, precache 7 entries / 347.71 KiB); `tests/f01` **78/78**
  (exact flat **4**-file planner `src` set), `tests/f04` **121/121**, `tests/phase-02` `node --test`
  **265/265** with zero `not ok`, isolated Phase 02 Vitest **47 files / 2371 tests**, isolated Phase
  03 QA **44 / 742**, isolated Phase 04 QA **5 files / 53 tests ×3**; seven guard-bite mutations fail
  closed. `tests/f05` **88/89** in the working tree — the single `not ok` is `D-04-F01-01`.
- `D-04-F01-01` **RESOLVED PM-doc-side** (DR-52 B): `docs/reports/owner-actions.md` rows
  `OA-01`/`OA-02`/`OA-03` restored to `pending — not yet reported by the owner`; **no QA guard
  adaptation** (adapting the `AC-F05-11` assertion would weaken the criterion). Closure: `tests/f05`
  **89/89** with zero `not ok` in the next QA pass, re-verified in the `B-04-01` clone; must close
  before the phase gate.
- Card corrected post-gate (DR-52 C): AC-F01-4 "11 contracted keys" → **10** (REQ-F01-4 / Interface
  Contract / DR-50 A4 enumeration is the contract; delivered object has exactly 10); AC-F01-6 counts
  updated to the measured **78 / 121 / 265**.
- QA guard adaptations confirmed in writing (DR-49 §C, DR-52 D): `tests/f01/lib.mjs`,
  `tests/f01/workspace-contract.test.mjs` (placeholder → positive pinning, exact 4-file `src` pin;
  the quote-tolerant lockfile key regex is scoping, not weakening), the Phase 02 manifest guard
  (`DEPENDENCY_FREE_PACKAGES` four, planner allowlist + positive importer pin, shared exact keys +
  `exports` value pin), `tests/f04/dependency-contract.test.mjs` (`PACKAGE_IMPORTER_DEPS`).
- **`B-04-01` — F01 uncommitted at gate time; commit AUTHORIZED** (`phase-04: planner skeleton,
  workspace links, PLANNER_LIMITS [F01]`), explicit paths only, never `git add -A`. Expected
  fresh-clone numbers in `features/F01-planner-skeleton-and-workspace-links-gate.md` §6 (= the
  `B-04-01` row): `pnpm test` **57 files / 1503 tests** ×4 `NODE_ENV`, `tests/f01` **78/78**,
  `tests/f02` 38/38, `tests/f03…f07` **398/398** sequential → Phase 01 **514/514**, `tests/f05`
  **89/89**, `tests/phase-02` **265/265** zero `not ok` + isolated **2371/2371**, Phase 03 isolated
  **742** + node **207** zero `not ok`, Phase 04 isolated **5 / 53**.

## F01 fresh-clone re-check (`B-04-01`, outstanding)

QA re-runs from a fresh `git clone` at the F01 commit: clone `git status --porcelain` empty before
and after; `pnpm install --frozen-lockfile` 0; `pnpm lint` 0; `pnpm format:check` 0;
`pnpm typecheck` **8** `Done`; `pnpm test` **57 files / 1503 tests** ×4 `NODE_ENV`;
`pnpm build` = pinned baseline; `pnpm test:e2e` 0 (Phase 9 notice); `tests/f01` **78/78**,
`tests/f02` 38/38, `tests/f03…f07` **398/398** sequential (Phase 01 **514/514**), **`tests/f05`
89/89** (`D-04-F01-01` closure), `tests/phase-02` **265/265** zero `not ok`, isolated Phase 02
Vitest **47 / 2371**, isolated Phase 03 **44 / 742**, Phase 03 `node --test` **71 suites / 207
tests**, isolated Phase 04 **5 / 53** ×3. One clone closes `B-04-01` and the `D-04-F01-01` closure;
must close before the phase gate.

## Phase Basis

- Previous phase: **03 approved by the owner on 2026-12-17** (`docs/reports/phase-03/OWNER_APPROVED.md`,
  "Authorized next phase: 04"); no `OA-06` item blocks Phase 4 (recorded defaults accepted).
- Source: `COACH_APP_BUILD_PLAN_V2.md` "Phase 3: Template engine and plan generator" + §4.1, §4.2,
  §4.3, Appendix A, Appendix B, Appendix C, per `docs/workflow/TIMELINE.md` phase 4 (6 h, shared
  with phase 5).
- Phase artifacts written at phase start: `docs/reports/phase-04/plan.md`, this file, seven feature
  cards; decisions **DR-49 …… DR-51**.

## Decisions / Escalations

- **DR-49** — planner workspace links + `exports` keys + the four pre-authorized QA guard
  adaptations (dependency record).
- **DR-50** — Phase 4 PM contract defaults (`parseTemplate`, `generatePlan`, `diffPlans`,
  `rebaselinePlan`, warnings, determinism), plus the `B-02-08` Phase 4 half, `B-02-10`
  (**decided, no code change**) and `B-03-11` (**decided**).
- **DR-51** — Phase 4 test layout (`tests/phase-04/**` + isolated QA runner), pre-authorized guard
  pin extensions, standing gate rules carried forward.
- **DR-52** — Phase 4 **F01 gate: ACCEPT (rework loop 0)**; `D-04-F01-01` resolved **PM-doc-side**
  (`OA-01`/`OA-02`/`OA-03` back to pending; a QA guard adaptation of `AC-F05-11` **rejected** as a
  weakening; standing rule: an owner action is discharged only by an explicit owner report, never by
  a phase approval alone; `OA-06`'s row corrected to discharged on the owner's explicit note);
  AC-F01-4 wording **11 → 10**; the four DR-49 §C QA guard adaptations confirmed in writing (incl.
  the quote-tolerant lockfile key regex as scoping); `B-04-01` commit AUTHORIZED.
- **DR-53** — Phase 4 **F02 gate-prep**: the PM card guard-scope omission **`G-04-F02-01`**
  (`tests/phase-04/f01-…/**` pins not named by the F02 card) → **QA-only, scoping-only, stricter
  authorization** for the three F01 phase-04 suite files (exact `SRC_FILES` **4 → 8**, exact
  runtime surface **1 → 4**, purity scan scoped to the four production modules with the
  18-pattern table byte-identical + a literal-stripped test-file arm, the `longestRecentRunKm`
  literal arm replaced by a behavioural equality pin); **the standing rule** that every later card
  names those files too (applied additively to F03…F06); and the **`ExpressionNode` contract
  amendment** — the sixth `binary` variant added to the card + `plan.md`, closed at six variants,
  no precedence logic in the evaluator, malformed `binary` → `RangeError`, **no AC/tolerance
  weakened, no rework, rework loop stays 0**.
- **DR-54** — Phase 4 **F02 gate: ACCEPT (rework loop 0)**. DR-53 confirmed in writing (the five
  QA-only test edits scoping-only/stricter; DR-53 C applied to F03/F04/F05/F06; DR-53 D satisfied by
  the delivered closed six-variant AST, no evaluator precedence, malformed `binary` → `RangeError`);
  notes N-01 … N-07 ruled (**N-05** cosmetic title authorized, **N-07** DR-53 A's red count six →
  **seven** measured); **`D-04-F02-1` fixed now, QA-only** — `f01-package-and-purity.test.ts`'s
  raw-text `importSpecifiers()` arm replaced by **TypeScript-AST import detection** (string literals
  ignored by construction, **stricter**; naive literal-stripping rejected as vacuous; bite control
  required; closure = F01 phase-04 suite **56/56**, phase-04 runner green ×3, `tests/f01` **78/78**,
  **before the Phase 04 gate**) → `B-04-04`; **`B-04-03`** (F02 commit + fresh-clone re-check)
  AUTHORIZED; `B-04-02`'s working-tree half measured green (`tests/f05` **89/89**, zero `not ok`).
  **No F02 rework, rework loop stays 0, nothing merged, no tag.**
- Escalations open: **none.** No behavior-changing spec contradiction was found; the spec-silent
  spots are recorded as defaults in DR-50 with a recommended resolution.

## Guard Watch (re-checked at phase start; F01 status updated at the F01 gate)

- **Invalidated by F01 (QA-only, pre-authorized in the F01 card / DR-49 §C) — ALL FOUR LANDED and
  confirmed in writing at the F01 gate (DR-52 D):**
  `tests/f01/lib.mjs` (`DR14_PACKAGE_DEPS` gains `planner`),
  `tests/f01/workspace-contract.test.mjs` (`packages/planner` placeholder block retired → positive
  pinning, exact flat **4**-file `src` set; quote-tolerant lockfile key regex = scoping),
  `tests/phase-02/f01-record-envelope-and-ulid/f01-workspace-manifest.test.mjs`
  (`DEPENDENCY_FREE_PACKAGES` loses `planner` → four remain; shared manifest key list gains
  `exports` + value pin; positive `packages/planner` importer pin),
  `tests/f04/dependency-contract.test.mjs` (`PACKAGE_IMPORTER_DEPS` gains `packages/planner`).
  Measured: `tests/f01` **78/78**, `tests/f04` **121/121**, Phase 02 `node --test` **265/265**.
- **Added at the F01 gate (PM-doc-side, not a guard adaptation):** `docs/reports/owner-actions.md`
  rows `OA-01`/`OA-02`/`OA-03` restored to `pending` (DR-52 B) → `tests/f05` **89/89** re-measured in
  the next QA pass / the `B-04-01` clone.
- **Invalidated by F02 (QA-only, named in the F02 card — DR-51 B + DR-53 B):** the `tests/f01` planner
  exact `src` set **4 → 8** (`expression{,.test}.ts`, `pace-token{,.test}.ts`); the **dev-owned**
  `packages/planner/src/index.test.ts` runtime names grow **additively 1 → 4** (`parsePaceToken`,
  `parseExpression`, `evaluateExpression` — three new names, corrected at the F01 gate, DR-52 G);
  **the three F01 phase-04 suite files** — `tests/phase-04/f01-planner-skeleton-and-workspace-links/
  f01-package-and-purity.test.ts` (exact `SRC_FILES` **4 → 8**; purity scan scoped to the four
  production modules with the pattern table byte-identical, plus a literal-stripped test-file arm and
  a bite control; the `longestRecentRunKm` literal arm replaced by a behavioural equality pin),
  `f01-barrel.test.ts` (exact runtime surface **1 → 4**), `f01-guard-bite.test.ts` (title text only);
  QA's own `tests/phase-04/f02-*` suite. `tests/f01` is expected to stay **78/78** (the additive
  `src`-set extension changes no test count); `tests/f05` is re-measured at **89/89** (DR-52 B
  closure condition). **Status at the F02 gate: all of these landed; `tests/f01` 78/78 and `tests/f05`
  89/89 (zero `not ok`) measured green.**
- **Added at the F02 gate (QA-only, DR-54 — `D-04-F02-1`):**
  `tests/phase-04/f01-planner-skeleton-and-workspace-links/f01-package-and-purity.test.ts` — the
  **import-detection arm** stops scanning raw text (which false-positived on AC-F02-4's own
  `require("fs")`/`import("fs")` string literals) and uses **TypeScript-AST detection** over the same
  exact 8-file set, plus a bite control and the cosmetic "four-file" → "eight-file" describe title.
  Stricter, nothing lowered; closure = F01 phase-04 suite **56/56** + phase-04 runner green, ×3, and
  `tests/f01` **78/78** → `B-04-04`. The standing DR-53 C rule stays in force for F03…F07 (a feature
  that grows `packages/planner/src` or its runtime surface names the `tests/phase-04/f01-…/**` pins
  with exact values too); the **DR-54 bullet is now also in the F03 card** so the next pass can apply
  the fix.
- **Standing guard rule (adopted at the F02 gate-prep, DR-53 C):** a feature that grows
  `packages/planner/src` or its runtime surface invalidates the point-in-time exact pins in
  `tests/phase-04/f01-…/**` **as well as** `tests/f01/workspace-contract.test.mjs` — every card
  (F03…F07) names all of them with the expected **exact** values. F03, F04, F05 and F06 cards carry
  the added QA-only bullets (src set **8 → 10 → 12 → 13 → 17**, runtime surface **4 → 6 → 7 → 7 → 9**).
- **Invalidated by F07 (QA-only, pre-authorized in the F07 card):** the three Phase 02 F11 README
  assertions in `tests/phase-02/f11-readme-phase2-refresh/f11-readme-phase2.test.mjs`
  (`checkSummary`, `checkLayout`, `checkWhatExists`) — scoping-only adaptation with positive
  pinning; `tests/f07/**` stays byte-identical.
- **Not invalidated (PM re-checked):** `packages/shared/src` and `packages/fitness/src` are
  untouched by Phase 4 (no `packages/shared/src` file-count or barrel-symbol pin moves);
  `tests/phase-03/f01…f06/**` (their fitness manifest assertions are per-field, their
  `packages/fitness: {}` importer regex still holds); `tests/phase-02/f02-source-scan` and
  `f04-source-scan` (walk `packages/shared/src` only); `tests/f01/clean-clone.test.mjs` (the
  lockfile must be committed with F01 so `--frozen-lockfile` stays green);
  `tests/f01/scope-boundary.test.mjs` (no forbidden names in the planner `src` file list);
  `tests/f05`/`f06` dependency guards (no new external dependency).

## Working Notes

- No UI, no storage, no network, no secrets in Phase 4 → no manual browser / 375 px / offline /
  privacy check applies; owner review is code + reports.
- `pnpm install` **is** required once in F01 (workspace links) — the developer runs it and commits
  the updated `pnpm-lock.yaml`; afterwards no install is needed.
- Standing gate checks: `pnpm typecheck` **8** `Done`; `pnpm test` ×4 `NODE_ENV`; zero `not ok`
  lines in every `node --test` claim; phase QA runners isolated; build-bearing earlier-phase suites
  sequential; `pnpm build` = pinned baseline; gate numbers recorded **as measured**.
