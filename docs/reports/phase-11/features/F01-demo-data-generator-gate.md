# F01 Gate

- Result: **ACCEPT**
- Rework loop: **0** (none used)
- Evidence checked: card `features/F01-demo-data-generator.md` (REQ-F01-1…12, AC-F01-1…11),
  `F01-demo-data-generator-dev-report.md`, `F01-demo-data-generator-test-report.md` (QA **PASS**,
  **0 production defects**, **49/49 Vitest acceptance tests**, 18/18 static node guards),
  `plan.md`, `state.md`, `status.md`, `backlog.md`, **DR-129 … DR-134**.
- Open defects: **0**; 7 red assertions in 6 older cross-phase guard files are PM-ruled
  (below), not F01 defects; no rework consumed.
- Next: **F02 — "Load demo data" button** (`features/F02-load-demo-data-button.md`).
- Commit of F01 **AUTHORIZED** → `B-11-01`. Phase-end re-pin **AUTHORIZED (QA-only, exact/stricter)**
  → **DR-135**, `B-11-02`.
- PM rulings recorded as **DR-135**.

## Evidence summary (from the QA report, not re-run by PM)

- **AC-F01-1 … AC-F01-11 all PASS.** `packages/shared/src/demo/` = exactly six files
  (`index`, `prng`, `generator` + one colocated `*.test.ts` each); `packages/shared/src/index.ts`
  gains one additive line (`export * from './demo';`); barrel runtime surface **103 → 107**
  (`DEMO_SEED`, `DEMO_PROFILE`, `generateDemoData`, `demoDatasetCounts`).
- Determinism, purity and schema validity held: same input → deep-equal dataset, different seed →
  different dataset, no clock/`Math.random`/`node:*`/`@coach/*`/I/O in the demo modules; every
  record validated through its shared schema with fail-closed `RangeError` naming record + field;
  ids canonical ULIDs, unique, stable per seed.
- Dataset (measured, `DEMO_SEED`, `startDate` 2026-12-07): **12 weeks** = 20 activities / 62 laps /
  36 strength sessions / 22 run reviews / 36 strength reviews / 36 follow-ups / 12 weekly reviews /
  12 plan weeks (207,634 B); **104 weeks** = 204 / 623 / 312 / 206 / 312 / 312 / 104 / 104
  (1,815,134 B) — clears the REQ-F01-10 thresholds. **R01–R22 reachable**, read from the rule
  modules and `REVIEW_CONFIG`; no `advice`/`adjustments`/`drafts` in the data.
- Suites: F01 Vitest **7 files / 49 tests** ×2 (cap 50); F01 `node --test` **18/18** ×2 (cap 15),
  zero `not ok`; `tests/f01` **66/66**; phase-02 Vitest **47 files / 2376 tests**; phase-05 source
  scans **114/114**; `tests/f04/dependency-contract` 9/9.
- Root: install --frozen-lockfile 0 · lint 0 · `pnpm typecheck` **8** `Done` · `pnpm test`
  **175 files / 3045 tests** under `NODE_ENV` unset **and** `production` · `pnpm format:check` 0 ·
  `pnpm build` 0 (precache 8 / 1301.46 KiB — record only).
- Scope held: `packages/shared/src/demo/**` + the two additive barrel/test lines, QA-owned
  `tests/phase-11/**`, the two DR-133 C pins and the reports. No manifest, tsconfig, lockfile,
  schema, config, rule or dependency change; no `apps/**`, no AI, no network; no assertion
  lowered, skipped or widened. QA also fixed two of its own guard-bite self-tests without lowering
  either (semicolon-tolerant barrel grammar; `node:` import token added to `FORBIDDEN_TOKENS`).
- Two optional Appendix A fields (`restingHr: 58`, `maxHr: 188`) accepted as recorded: `maxHr` is
  required for R04 to be reachable honestly (DR-97 §8), and the Appendix A values are verbatim.

## Pre-authorized pins QA applied (DR-133 C, exact/additive — confirmed)

`tests/f01/workspace-contract.test.mjs` (top-level `+ 'demo'`, exact `src` **51 → 57**, floor
**51 → 57**), `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` (runtime surface
**103 → 107** + the four `it.each` names). New `tests/phase-11/vitest.config.ts` (QA-owned, DR-133 A).

## Ruling — 7 red assertions in 6 older cross-phase guard files

Out of the DR-133 C F01 list, so QA correctly stopped and reported. All six are pre-`demo/`
**single-definition / point-in-time pins** that a legitimate new consumer in
`packages/shared/src/demo/generator.ts` now also matches — not production defects: the generator
must validate through `activityLapSchema` (REQ-F01-7) and must emit the contracted synthetic
`['A','B','C']` template values and the `'sharp'` pain character (scenarios 8, 4). **AUTHORIZED —
QA-only, exact/stricter, in the one phase-end pass (DR-133 D)**: **DR-135**, `B-11-02`.

| File | Red | Ruling |
|---|---|---|
| `tests/phase-02/f04-activity-and-strength-schemas/f04-source-scan.test.mjs` | 2 arms (`'A'/'B'/'C'` literal single-module; `activityLapSchema` declared only in `activity.ts`) | re-pin exact: allow-list `demo/generator.ts` as a **consumer** (`activityLapSchema` imported, never redeclared) and as the one non-`domain/strength.ts` site of the template-order literal; no assertion lowered |
| `tests/phase-02/f05-template-plan-session-schemas/f05-source-scan.test.mjs` | 1 arm (`'A' \| 'B' \| 'C'` single definition) | same exact scope re-pin |
| `tests/phase-02/f07-review-enums-and-translation/f07-source-scan.test.mjs` | 1 arm (A/B/C literal only in `domain/strength.ts`) | same exact scope re-pin |
| `tests/phase-02/f08-review-config-pain-late-helpers/f08-source-scan.test.mjs` | 1 arm (escalating character ids only in F07 id lists + `pain.ts`) | exact scope re-pin for the one contracted `character: 'sharp'` demo value |
| `tests/phase-02/f09-review-schemas/f09-source-scan.test.mjs` | 1 arm (escalating pain ids stay in `review/enums.ts` + `review/pain.ts`) | exact scope re-pin, same site |
| `tests/phase-08/f01-engine-foundation/f01-source-pins.test.mjs` | 1 arm (`packages/shared/src` file count 57 vs 51) | exact re-pin **51 → 57**, same values as DR-133 C |

No production data changes to satisfy a guard; no assertion deleted, skipped or loosened; a bite
control on every re-pinned arm; before → after reported per assertion. **Any other same-class
Phase 11 pin found red at phase end is covered by the same authorization** (QA-only, exact/stricter,
reported in the QA report; PM reviews the diff). A QA suite cannot be red at the phase gate
(`B-01-06` / `B-02-20` precedent).

**No REQ, AC, interface, cap or threshold moved.**

## Backlog

- **`B-11-01`** opened — F01 commit authorization (below).
- **`B-11-02`** opened — the DR-135 phase-end re-pin (6 files now + any same-class Phase 11 pin);
  **must close before the Phase 11 gate**.
- Open and unchanged: `B-09-02` (F04), `B-07-03` demo-data half (F01's generator seeds a starting
  weight per exercise — measured in the delivered dataset; the Settings weights UI stays out of
  scope), `B-09-05` (no Playwright — owner decision), `B-09-09`, `B-09-13`, `B-08-14`, `B-03-05`,
  `B-03-06`, `B-02-22`, `B-01-10` and every earlier carried item. Nothing reopens.

## Commit authorization (`B-11-01`)

F01 is uncommitted at gate time (all evidence is working-tree evidence). On this ACCEPT the
orchestrator commits `phase-11: deterministic demo-data generator [F01]` with **explicit paths
only — never `git add -A`**, keeping `.commandcode/taste/taste.md` (pre-existing modification),
`.openidea/` (untracked), `apps/web/.vite/` (gitignored) and any F02 paths out:

- `packages/shared/src/demo/{index,prng,generator}.ts` + `{index,prng,generator}.test.ts`
- `packages/shared/src/index.ts`, `packages/shared/src/index.test.ts`
- QA-owned: `tests/phase-11/vitest.config.ts`, `tests/phase-11/f01-demo-data-generator/**`,
  `tests/f01/workspace-contract.test.mjs`,
  `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts`
- the F01 reports (card, dev report, test report, this gate) and the PM docs
  (`docs/reports/decisions.md`, `status.md`, `backlog.md`,
  `docs/reports/phase-11/{state.md,features/F02-load-demo-data-button.md}`,
  `memory-bank/{activeContext.md,progress.md}`)

`packages/shared/package.json`, every other manifest/tsconfig/`pnpm-lock.yaml` and all `apps/**` are
unchanged and stay out. The DR-135 re-pin is **not** part of this commit — it lands in the phase-end
pass (`B-11-02`). Per DR-129 E the fresh clone and full Phase 01–11 regression run once at the
phase end (F04).
