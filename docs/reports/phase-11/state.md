# Phase 11 State

- Phase: 11
- Title: demo-data generator and M1 hardening (final M1 phase)
- Status: in_progress (**F01 + F02 + F03 + F04 ACCEPT — rework loop 0, 0 open defects; F04
  acceptance B accepted, phase-end pass pending**; **DR-129 … DR-138**)
- Current feature: **F04 phase-end pass** (F01, F02, F03, F04 accepted)
- Feature order: F01, F02, F03, F04
- Rework loop: 0 (phase rework budget unspent)
- Blocked: no
- Branch: `phase-11-m1-hardening` (from `integration` after Phase 10 owner approval 2026-12-24,
  `docs/reports/phase-10/OWNER_APPROVED.md` "Approved. Continue to Phase 11. After Phase 11, owner
  will rework the plan.")
- Next: **phase-end pass (F04 remainder, DR-133 D → `B-11-08`)**: commit F04 tests/report + the
  DR-135 C / DR-136 B re-pins (`B-11-06`), one fresh clone, full Phase 01–11 regression,
  `phase-regression-report.md`, then `docs/reports/m1-report.md`, `phase-report.md`,
  `phase-gate.md`, state `awaiting_owner`, stop for owner review. Orchestrator commits F01
  (`B-11-01`), F02 (`B-11-03`), F03 (`B-11-05`) if not yet landed.

## F04 gate record (2026-12-25 — DR-138)

- **F04 ACCEPT at rework loop 0** — `features/F04-m1-export-import-perf-ai-readiness-gate.md`:
  QA **PASS**, **0 production defects**, **AC-F04-1 … AC-F04-4 PASS** (AC-F04-5 fresh clone and
  AC-F04-6 full Phase 01–11 regression are the phase-end pass, not this round); F04 Vitest
  **29 / 50** (4 files), F04 `node --test` **1 / 15** files (8 tests); export/import **229
  records** deep-equal across 14 collections (104-week boundary 2,078 records, 1,815,134 B);
  perf medians Trends **228.6** isolated / **269.0–294.8** parallel, Home **120.2**, Plan
  **145.6**, Advice **94.6** — all **≤ 1000**; headroom ≤ 250 ms met except Trends in the two
  parallel runs (PASS band, recorded); AI-readiness items 1–4 PASS; DR-135 C / DR-136 B re-pin
  audit exact/stricter, no further pin edits; root lint / format:check / build 0, typecheck
  **8** `Done`, `pnpm test` **177 files / 3080 tests** under `NODE_ENV` unset and `production`
  (known `B-09-13` flake, standalone 3/3, rerun green). QA-only delivery:
  `tests/phase-11/f04-*/**` (6 files) + the QA report; no production/config/dependency/rule/
  threshold change.
- **Rulings (DR-138):** D-F04-1 checklist wording `'rule'` → `'engine'` corrected in the card
  (schema frozen, no production change); D-F04-2 frozen DR-105 pipeline accepted as satisfying
  checklist item 4 (`proposeAdjustment` 0 production call sites; card wording corrected; future
  AI-source card routes through it → `B-11-07`); D-F04-3 frozen disabled `ai` settings placeholder
  accepted as "no AI configuration surface", no defect.
- **`OA-14` opened** (real mid-range-phone measurement; Trends parallel 269–295 ms, no device
  claim); **`B-09-02` CLOSED** on the proxy evidence + `OA-14` opened.
- Commit **AUTHORIZED → `B-11-06`** (`phase-11: M1 acceptance B export/import, 2-year render,
  AI-readiness [F04]`, explicit paths only, never `git add -A`): `tests/phase-11/f04-*/**`, the
  F04 reports, PM docs, **and the DR-135 C / DR-136 B re-pinned guard files** (6 guard files /
  7 arms + `tests/f06/component.test.mjs`).
- **`B-11-08`** new — phase-end pass pending (fresh clone, full Phase 01–11 regression,
  `phase-regression-report.md`, `m1-report.md`, `phase-report.md`, `phase-gate.md`, state
  `awaiting_owner`, stop for owner); must close before the Phase 11 gate.
- Records: **DR-138** (decisions.md); `B-11-06`, `B-11-07`, `B-11-08` new, `B-09-02` CLOSED
  (backlog.md); `OA-14` (owner-actions.md). `B-11-01`, `B-11-03`, `B-11-05` stand; `B-07-03`
  demo-data half closed / Settings UI open; nothing reopens.

## F03 gate record (2026-12-24 — DR-137)

- **F03 ACCEPT at rework loop 0** —
  `features/F03-m1-rule-chart-pipeline-acceptance-gate.md`: QA **PASS**, **0 production defects**,
  **AC-F03-1 … AC-F03-8 all PASS**; F03 Vitest **4 files / 50 tests ×2** (cap 50), F03
  `node --test` **3 files / 12 tests ×2** (cap 15) zero `not ok`, the 6 DR-135 files +
  `tests/f06/component.test.mjs` **144/144**; root lint / format:check / build 0 (precache 8 /
  1325.06 KiB — record only), `pnpm typecheck` **8** `Done`, `pnpm test` **177 files / 3080 tests**
  under `NODE_ENV` unset and `production`.
- Delivered (QA-only, no production file): `tests/phase-11/f03-rule-chart-pipeline/**` (9 files:
  fixtures, rules matrix, negative matrix, pipeline, charts jsdom, source pins, dist pins,
  cross-process determinism) + the QA report. All 22 rules R01–R22 fire through the app engine
  path; clean-window / trimmed / empty-history / determinism negatives green; every chart + 7E
  display rendered with series equal to its model; Accept/Reject/Undo + latest-only + R22
  guardrail refusal; no-network proof over 124 `apps/web/src` modules, 5 demo modules and built
  `dist/**`.
- **Rule note ruled (DR-137 B): R18/R19/R20 are drafts-only by engine design** — their firing
  surface is the draft (`strength_increase_weight` 36, `strength_add_set` 36, `strength_reduce` 7),
  R21 emits advice + drafts; not a defect, no card change, no backlog item.
- **DR-137 C — the DR-135 C / DR-136 B re-pins were applied in F03, not in the phase-end pass:
  timing deviation only, accepted.** PM read-only diff review confirmed all 8 arms exact as
  authorized (6 guard files / 7 arms + `tests/f06/component.test.mjs` `headingCount` 3 → 4); the
  `'stopped'` arm in `f08`/`f09` is the same class in already-named files and accepted as recorded.
  **`B-11-02` and `B-11-04` CLOSED**; the F04 phase-end pass audits them in the fresh clone and
  re-runs the full Phase 01–11 regression. The re-pinned files commit with that pass, not with F03.
- Commit **AUTHORIZED → `B-11-05`** (`phase-11: M1 acceptance A rule, chart, pipeline and
  no-network proof [F03]`, explicit paths only, never `git add -A`).
- Records: **DR-137** (decisions.md); `B-11-05` new, `B-11-02`/`B-11-04` CLOSED (backlog.md).
  `B-11-01`, `B-11-03` stand; `B-09-02` (F04), `B-07-03` demo-data half closed / Settings UI open;
  nothing reopens.

## F02 gate record (2026-12-24 — DR-136)

- **F02 ACCEPT at rework loop 0** — `features/F02-load-demo-data-button-gate.md`: QA **PASS**, **0
  production defects**, **AC-F02-1 … AC-F02-11 all PASS**; F02 Vitest **4 files / 33 tests ×2**
  (cap 50), F02 `node --test` **12/12 ×2** (cap 15) zero `not ok`, phase-05 source scans
  **114/114**, phase-10 `f02-source-pins` **11/11**, `f02-pages.acceptance` **8/8**, affected
  cross-phase node guards **614 / 613** (the one fail is the F06 pin below); root install
  --frozen-lockfile / lint / `format:check` / build 0 (precache 8 / 1325.06 KiB — record only),
  `pnpm typecheck` **8** `Done`, `pnpm test` **177 files / 3080 tests** under `NODE_ENV` unset and
  `production` (one known `B-09-13` flake, standalone 3/3, rerun green).
- Delivered: `apps/web/src/demoData/{loadDemoData.ts,LoadDemoDataButton.tsx}` + colocated tests
  (16 + 13), one import line + one JSX line in `SettingsPage.tsx`, `SettingsPage.test.tsx` +5,
  8 additive `settings.demoData*` keys (46 → 54, 17 groups unchanged) + `translation.test.ts` +1;
  loader writes the ten collections through `services.adapter` only (228 writes), nothing to
  `advice`/`adjustments`/`drafts`/`syncQueue`, repeat load upserts; guard over the ten written
  collections; ships in the production build (no `DEV` gate), F06 stub untouched and absent from
  `dist/**`; no manifest, tsconfig, lockfile, schema, config, rule or dependency change.
- Pins applied (DR-133 C, exact/additive, confirmed): three phase-05 `storageImporters` **20 → 23**,
  phase-10 `TOP_LEVEL_DIRECTORIES` **16 → 17** (`+ 'demoData'`), phase-10 `/settings` `<h2>` list
  **7 → 8**.
- **DR-136 B — `tests/f06/component.test.mjs:442` `headingCount` 3 → 4 AUTHORIZED, QA-only, exact,
  in the ONE phase-end pass** (`B-11-04`, closes before the Phase 11 gate): the new F02 `<h2>`
  "Demo data" adds a fourth heading; `tests/f06/**` is never pre-authorized so QA stopped and
  reported — PM enumeration gap, no production change, no rework; same authorization covers any
  other same-class Phase 11 pin found red at phase end.
- **DR-136 C — card note corrected:** the Required Test Coverage bullet "a store with only
  `advice` → confirm path" contradicted REQ-F02-5; REQ-F02-5 governs (a store holding only `advice`
  loads directly) and the bullet is fixed in the F02 card. No AC moved.
- Commit **AUTHORIZED → `B-11-03`** (`phase-11: load demo data button [F02]`, explicit paths only,
  never `git add -A`); the DR-135/DR-136 re-pins are not part of it.
- Records: **DR-136** (decisions.md); `B-11-03`, `B-11-04` (backlog.md). `B-11-01`, `B-11-02`,
  `B-09-02` (F04) and `B-07-03` demo-data half unchanged; nothing reopens.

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
