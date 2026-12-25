# F04 Gate

- Result: **ACCEPT** (acceptance B; the phase-end pass AC-F04-5 / AC-F04-6 is **not** in this
  round and is the next action)
- Rework loop: **0** (none used)
- Evidence checked: card `features/F04-m1-export-import-perf-ai-readiness.md`,
  `F04-m1-export-import-perf-ai-readiness-test-report.md` (QA **PASS**, **0 production defects**),
  `plan.md`, `state.md`, `status.md`, `backlog.md`, **DR-129 … DR-137**.
- Open defects: **0**. No production, config, dependency, rule or threshold change; no rework
  consumed. PM wrote docs only — no code, test, config or git write.

## Evidence summary (from the QA report, not re-run by PM)

- **AC-F04-1 PASS** — export/import round trip: **229 records** across all 14 collections strictly
  deep-equal (12-week demo + 1 draft; 104-week boundary 2,078 records, 1,815,134 B), checksum
  stable and independently recomputed, 79 full-field review paths covered, 7 corrupt-input cases
  rejected with the DB unchanged, merge semantics, XSS-as-text, privacy invariants.
- **AC-F04-2 PASS** — 2-year render medians (ms, 3 runs, jsdom + fake-indexeddb): Trends **228.6**
  isolated / 269.0–294.8 parallel, Home **120.2**, Plan **145.6**, Advice **94.6** — all **≤ 1000**.
  Headroom ≤ 250 ms met for Home/Plan/Advice and Trends isolated; **not** met for Trends in the
  two parallel full-suite runs (269–295 ms) → PASS in the 250–1000 band, recorded, **`OA-14`**
  opened. Environment stated honestly (not a phone claim); no fixture, budget or assertion tuned.
- **AC-F04-3 PASS** — AI-readiness items 1–4 verified on the demo data (17 advice / 7 adjustments
  `source: 'engine'`, 0 `'ai'`; check-ins linked per session and read by aggregation; 13 readiness
  checkpoints recomputed identical, readiness derived not stored; frozen pipeline + single writer
  `writeAdjustmentRecord`), flag `ai_coach: false`, no AI deps/routes/gateway, no AI settings
  surface.
- **AC-F04-4 PASS** — DR-135 C / DR-136 B re-pin audit: exact/stricter, bite controls intact, no
  further pin edits needed (the re-pinned files stay uncommitted and land with the phase-end pass).
- **Caps:** Vitest **29 / 50** (4 files), `node --test` **1 / 15** files (8 tests). Root lint /
  format:check / build 0, typecheck **8** `Done`, `pnpm test` **177 files / 3080 tests** under
  `NODE_ENV` unset and `production` (one known `B-09-13` flake, standalone 3/3, rerun green).
- **Not in this round:** AC-F04-5 (one fresh clone), AC-F04-6 (full Phase 01–11 regression +
  `phase-regression-report.md`), `docs/reports/m1-report.md`.

## PM rulings on the three findings (no production defect)

- **D-F04-1 — checklist wording corrected, no production change.** The card / roadmap §3 say
  `source: 'rule' | 'ai'`; the frozen DR-17/DR-18 schema is `'engine' | 'ai'` and M1 produces
  `'engine'` only. **Ruling:** the checklist wording is corrected to `'engine'` in the F04 card
  (REQ-F04-4.1); the schema is frozen, no production change, no defect.
- **D-F04-2 — frozen DR-105 pipeline accepted as satisfying checklist item 4; wording corrected;
  backlog item opened.** `proposeAdjustment` has **0** production call sites; the M1 rule path is
  `makeDraft` → `evaluate` → `runEngine` → `writeAdjustmentRecord` (single writer, 4 call sites).
  **Ruling:** the checklist item is satisfied by the frozen pipeline (wording corrected in the
  card, REQ-F04-4.4); no production change in Phase 11. A future AI-source card must route its
  proposals through `proposeAdjustment` — recorded as **`B-11-07`** (owner, non-blocking).
- **D-F04-3 — accepted as recorded, no defect.** The frozen `userSettingsSchema` keeps the Phase
  02 `ai` sub-object as a disabled placeholder (`enabled: false`, `monthlyCallBudget: 20`, no
  provider/model/credential, no UI control); the roadmap's "no AI settings in M1" is read as "no
  AI configuration surface". No production change.

## Backlog / owner actions

- **`B-11-06`** new — F04 commit **AUTHORIZED** (`phase-11: M1 acceptance B export/import, 2-year
  render, AI-readiness [F04]`, explicit paths only, never `git add -A`): `tests/phase-11/f04-*/**`
  (6 files), the F04 reports (card, test report, this gate), the PM docs, **plus the DR-135 C /
  DR-136 B re-pinned guard files** (6 guard files / 7 arms + `tests/f06/component.test.mjs`).
- **`B-11-07`** new — future AI-source card routes proposals through `proposeAdjustment`
  (D-F04-2); owner, non-blocking, no Phase 11 production change.
- **`B-11-08`** new — **phase-end pass pending** (DR-133 D): one fresh clone outside the repo, one
  full Phase 01–11 regression, `docs/reports/phase-11/phase-regression-report.md`,
  `docs/reports/m1-report.md`, then `phase-report.md` / `phase-gate.md`, state `awaiting_owner`,
  stop for owner review. Must close before the Phase 11 gate.
- **`OA-14`** opened — real mid-range-phone measurement of the 2-year render (Trends parallel
  269–295 ms; no device claim made by an agent, DR-113).
- **`B-09-02` CLOSED** — proxy evidence delivered and `OA-14` opened (DR-134 terms); the device
  measurement lives in `OA-14`. `B-07-03` demo-data half closed / Settings "current weights" UI
  open; `B-11-01`, `B-11-03`, `B-11-05` stand; everything else carried stays open, non-blocking;
  nothing reopens.

## Next action

**Phase-end pass (F04 remainder, DR-133 D):** commit F04 tests/report + the DR-135/136 re-pins
(`B-11-06`), one fresh clone, full Phase 01–11 regression, `phase-regression-report.md`, then
`docs/reports/m1-report.md`, `phase-report.md`, `phase-gate.md`, state `awaiting_owner`, stop for
owner review. PM rulings recorded as **DR-138**.
