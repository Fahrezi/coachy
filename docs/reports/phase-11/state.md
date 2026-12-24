# Phase 11 State

- Phase: 11
- Title: demo-data generator and M1 hardening (final M1 phase)
- Status: in_progress (**F01 ACCEPT — rework loop 0, 0 open defects; current feature F02**;
  **DR-129 … DR-135**)
- Current feature: **F02** (F01 accepted)
- Feature order: F01, F02, F03, F04
- Rework loop: 0 (phase rework budget unspent)
- Blocked: no
- Branch: `phase-11-m1-hardening` (from `integration` after Phase 10 owner approval 2026-12-24,
  `docs/reports/phase-10/OWNER_APPROVED.md` "Approved. Continue to Phase 11. After Phase 11, owner
  will rework the plan.")
- Next: developer + QA build **F02** (`features/F02-load-demo-data-button.md`, QA authors
  `tests/phase-11/f02-load-demo-data/**` in parallel); orchestrator commits F01 (`B-11-01`)

## F01 gate record (2026-12-24 — DR-135)

- **F01 ACCEPT at rework loop 0** — `features/F01-demo-data-generator-gate.md`: QA **PASS**, **0
  production defects**, **AC-F01-1 … AC-F01-11 all PASS**; F01 Vitest **7 files / 49 tests** ×2
  (cap 50), F01 `node --test` **18/18** ×2 (cap 15) zero `not ok`, `tests/f01` **66/66**, phase-02
  Vitest **47 / 2376**, phase-05 scans **114/114**, `tests/f04/dependency-contract` 9/9; root
  install --frozen-lockfile / lint / `format:check` / build 0, `pnpm typecheck` **8** `Done`,
  `pnpm test` **175 files / 3045 tests** under `NODE_ENV` unset **and** `production`.
- Delivered: `packages/shared/src/demo/{index,prng,generator}.ts` + three colocated tests (exactly
  six files), `packages/shared/src/index.ts` one additive line, barrel runtime surface **103 → 107**
  (`DEMO_SEED`, `DEMO_PROFILE`, `generateDemoData`, `demoDatasetCounts`); `packages/shared/src`
  **51 → 57**; 12-week dataset 20/62/36/22/36/36/12/12, 104-week 204/623/312/206/312/312/104/104
  (1,815,134 B); R01–R22 reachable; no `advice`/`adjustments`/`drafts`; no manifest, tsconfig,
  lockfile, schema, config, rule or dependency change.
- **DR-135** (PM enumeration gap, not a QA/developer defect): 7 red assertions in **6 older
  cross-phase guard files** — `tests/phase-02/f04-…/f04-source-scan.test.mjs` (2),
  `f05-…/f05-source-scan.test.mjs` (1), `f07-…/f07-source-scan.test.mjs` (1),
  `f08-…/f08-source-scan.test.mjs` (1), `f09-…/f09-source-scan.test.mjs` (1) and
  `tests/phase-08/f01-…/f01-source-pins.test.mjs` (shared `src` 57 vs 51) — **AUTHORIZED QA-only,
  exact/stricter, in the one phase-end pass** (`B-11-02`, closes before the Phase 11 gate); any
  other same-class Phase 11 pin found red at phase end is covered. No production change.
- Commit **AUTHORIZED → `B-11-01`** (`phase-11: deterministic demo-data generator [F01]`, explicit
  paths only, never `git add -A`). The DR-135 re-pin is not part of that commit.
- Records: **DR-135** (decisions.md); `B-11-01`, `B-11-02` (backlog.md). `B-09-02` (F04) and
  `B-07-03` demo-data half (F01, seeded by the generator) unchanged; nothing reopens.

## Phase 11 scope (DR-129)

| Id | Feature | Owner lane | Depends on |
|---|---|---|---|
| F01 | Deterministic demo-data generator `packages/shared/src/demo/**` | developer + QA parallel authoring | none |
| F02 | "Load demo data" button `apps/web/src/demoData/**` | developer + QA parallel authoring | F01 |
| F03 | M1 acceptance A — R01–R22 matrix, charts, accept/reject/undo, no-network | **QA-led** (developer only on PM-assigned defects) | F01, F02 |
| F04 | M1 acceptance B — export/import, 2-year budget, AI-readiness, clean-room + regression | **QA-led** | F01, F03 |

Then: one cross-phase guard re-pin pass, one fresh clone, one full Phase 01–11 regression,
`docs/reports/phase-11/phase-report.md` + `phase-gate.md` + `docs/reports/m1-report.md`, state
`awaiting_owner`, **stop for owner review**. The `m1-ready` tag is written by the orchestrator only
after `docs/reports/phase-11/OWNER_APPROVED.md`.

## Records (this PM pass)

- Plan `plan.md`; cards `features/F01-demo-data-generator.md`,
  `features/F02-load-demo-data-button.md`,
  `features/F03-m1-rule-chart-pipeline-acceptance.md`,
  `features/F04-m1-export-import-perf-ai-readiness.md`.
- Decisions: **DR-129** (scope + 4 cards), **DR-130** (no dependency, no new package, generator
  inside `packages/shared/src/demo/**`), **DR-131** (generator contract defaults), **DR-132**
  ("Load demo data" contract defaults — shipped, not a `DEV`-only stub, one directory + one import
  line + one JSX line), **DR-133** (M1 acceptance measurement rules, test layout, caps,
  pre-authorized QA pins), **DR-134** (backlog posture).
- Backlog: no new item at phase start; `B-09-02`, `B-07-03` are owned by this phase (F04 / F01),
  `B-09-05` (Playwright) is **not** (owner decision); everything else carried stays open and
  non-blocking (DR-134).
- PM wrote only `docs/**` and `memory-bank/**`: no code, test, config or git write.
