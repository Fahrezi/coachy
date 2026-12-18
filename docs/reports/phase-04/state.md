# Phase 04 State

- Phase: 04
- Title: planner
- Branch: `phase-04-planner` (created from `integration` after the Phase 03 owner approval,
  `docs/reports/phase-03/OWNER_APPROVED.md`, 2026-12-17, "Approved. Continue to next phase. Recorded
  defaults accepted as documented.", authorized phase 04)
- Status: in_progress
- Current feature: **F02** — pace-token grammar + named-function expression parser
  (`features/F02-pace-tokens-and-expressions.md`; card written, ready for the developer)
- Feature order: F01, F02, F03, F04, F05, F06, F07
- Rework loop: 0
- Blocked: no
- Next: developer builds F02 → QA verifies F02 (and re-measures `tests/f05` **89/89** for the
  `D-04-F01-01` closure) → PM gate F02

## Features

| Id | Feature | Card | Gate |
|---|---|---|---|
| F01 | planner skeleton, workspace links, `exports` keys, `PLANNER_LIMITS` | `features/F01-planner-skeleton-and-workspace-links.md` | **ACCEPT — rework loop 0** (`features/F01-planner-skeleton-and-workspace-links-gate.md`) |
| F02 | pace-token grammar + named-function expression parser | `features/F02-pace-tokens-and-expressions.md` | pending |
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
- **Invalidated by F02 (QA-only, named in the F02 card — DR-51 B):** the `tests/f01` planner exact
  `src` set **4 → 8** (`expression{,.test}.ts`, `pace-token{,.test}.ts`); the **dev-owned**
  `packages/planner/src/index.test.ts` runtime names grow **additively 1 → 4** (`parsePaceToken`,
  `parseExpression`, `evaluateExpression` — three new names, corrected at the F01 gate, DR-52 G);
  QA's own `tests/phase-04/f02-*` suite. `tests/f01` is expected to stay **78/78** (the additive
  `src`-set extension changes no test count); `tests/f05` is re-measured at **89/89** (DR-52 B
  closure condition).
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
