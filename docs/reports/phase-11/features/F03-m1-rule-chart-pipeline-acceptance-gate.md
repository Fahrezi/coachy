# F03 Gate

- Result: **ACCEPT**
- Rework loop: **0** (none used)
- Evidence checked: card `features/F03-m1-rule-chart-pipeline-acceptance.md` (REQ-F03-1…10,
  AC-F03-1…8), `F03-m1-rule-chart-pipeline-acceptance-test-report.md` (QA **PASS**, **0 production
  defects**, **50/50 F03 Vitest acceptance tests ×2**, **12/12 F03 `node --test` guards ×2**),
  `plan.md`, `state.md`, `status.md`, `backlog.md`, **DR-129 … DR-136**, and a read-only check of the
  eight re-pinned assertions.
- Open defects: **0**. No production, config, dependency, rule or threshold change in the card; no
  rework consumed.
- Next: **F04 — M1 acceptance B** (`features/F04-m1-export-import-perf-ai-readiness.md`, QA-led,
  doubles as the phase-end pass).
- Commit of F03 **AUTHORIZED** → `B-11-05`. **`B-11-02` and `B-11-04` CLOSED** (re-pins applied,
  exact, diff reviewed) — the F04 phase-end pass still re-verifies them in the fresh clone and the
  full Phase 01–11 regression.
- PM rulings recorded as **DR-137**.

## Evidence summary (from the QA report, not re-run by PM)

- **AC-F03-1 … AC-F03-8 all PASS.** QA-owned `tests/phase-11/f03-rule-chart-pipeline/**` only
  (`f03-fixtures.ts`, `f03-rules-matrix.acceptance.test.ts`, `f03-negative-matrix.acceptance.test.ts`,
  `f03-pipeline.acceptance.test.ts`, `f03-charts.acceptance.test.tsx`, `f03-source-pins.test.mjs`,
  `f03-dist-pins.test.mjs`, `f03-cross-process-entry.ts`,
  `f03-determinism-cross-process.test.mjs`) + the QA report; no change to
  `tests/phase-11/vitest.config.ts`, root `vitest.config.ts`, the root `test` script or the
  11-script inventory.
- **Rules (AC-F03-2 / AC-F03-3).** All 22 rules **R01 … R22 fire at least once** on the 12-week
  demo data through the app path `loadEngineRecords → buildEvaluateContext → evaluate`; fired
  rule-id set is exactly `R01…R22`, no unregistered id. Negatives: clean-window (weeks 1–2) carries
  none of R01, R02, R04, R05, R06, R07, R08, R11, R12, R13, R15, R17, R20, R21, R22 and 0 advice;
  trimmed datasets (same generator + seed) drop R16 (no challenges), R17 (no skipped reviews) and
  R18/R19/R20/R21 (no strength subset); empty history gives 0 advice / 0 drafts; repeat runs and
  two processes (`TZ=UTC` vs `America/New_York`) are identical.
- **Charts (AC-F03-4).** Every chart and 7E display rendered through the real screens on the
  seeded demo services, each series equal to its model (volume 12 weeks, long-run 12/11, easy pace
  15 points, VDOT 1 point, readiness red + 13 weekly checkpoints with reasons, felt/RPE 20/20/36,
  pain map `calf:left` with the left-calf entry, 6-week challenge frequency 3 entries, 15
  RIR-bearing exercises, readiness history, Plan/Activity review markers, Home + Strength log,
  Advice tab lines with why, Accept/Reject/Undo UI); no empty state, XSS note renders as text,
  offline fetch double answered only same-origin `/api/health` (0 non-health URLs).
- **Accept / Reject / Undo (AC-F03-5).** Through `runEngine` at `2026-11-22`: Accept writes a new
  plan version + diff + `accepted`; Reject leaves the plan byte-unchanged; `undoLastAccepted`
  restores the previous plan and returns `proposed`; Undo offered for the most recent accepted only;
  R22 `extend_recovery` refused by `validateAdjustment` (`param_out_of_range`), plan unchanged,
  disabled Accept + violation list rendered; no valid demo proposal targets peak/taper or a red
  day.
- **No network (AC-F03-6).** 124 non-test `apps/web/src` modules: `fetch(` call sites = exactly
  `apps/web/src/api/health.ts` (`'/api/health'`), 0 alternate transports, 0 external URLs; 5 demo
  modules 0 URLs / 0 network tokens; built `dist/**` after `pnpm build`: endpoints `['/api/health']`
  only, 0 AI/coach route strings, 0 alternate transports, precache 8 entries none `/api/`, `sw.js`
  runtime rules = the Phase 01 set (`NetworkOnly` ×1, no caching strategy).
- **Fixtures (AC-F03-7).** Every `tests/phase-11/**` fixture uses `generateDemoData`; no
  hand-written copy of the Appendix A values.
- **Suites.** F03 Vitest **4 files / 50 tests ×2** (cap 50); F03 `node --test` **3 files / 12 tests
  ×2** (cap 15) zero `not ok`; the 6 DR-135 files + `tests/f06/component.test.mjs` **144/144**;
  `pnpm lint` 0 · `pnpm format:check` 0 · `pnpm typecheck` **8** `Done` · `pnpm build` 0 · `pnpm
  test` **177 files / 3080 tests** under `NODE_ENV` unset **and** `production`.
- **Scope held:** no production/config/lockfile/manifest/tsconfig/schema/rule/threshold change, no
  Playwright, no new dependency, no Phase 08/09/10 suite edit, no assertion deleted, skipped,
  focused or widened.

## Rule note — R18 / R19 / R20 are drafts-only by design

R18, R19 and R20 emit **adjustment drafts only** (`finalizeResult([], adjustments)` in the engine —
`strength_increase_weight`, `strength_add_set`, `strength_reduce`; 36 / 36 / 7 drafts), so their
firing surface is the draft itself: rule id, the rule's own draft type, owned exercise/target and
the registry `why`. R21 emits 93 advice **and** 27 drafts. **PM ruling: this is engine design, not a
defect and not a card change** — the matrix's draft assertion is the correct evidence for those
three rules; every other rule is asserted on advice (rule id, severity, owned date/links, `why`).
No backlog item; no rework.

## Ruling — the eight DR-135 C / DR-136 B re-pins were applied in F03 (timing only; accepted)

The F03 card says nothing is pre-authorized for edit in F03 and the DR-135 C / DR-136 B re-pins were
slated for the **one phase-end pass** (DR-133 D). QA applied them in this F03 round instead
(report §7): the six older cross-phase guard files (7 arms — `f04` 2, `f05` 1, `f07` 1, `f08` 1,
`f09` 1, `tests/phase-08/f01-engine-foundation/f01-source-pins.test.mjs` shared `src` **51 → 57**)
and `tests/f06/component.test.mjs` `headingCount` **3 → 4**.

**PM diff review (read-only, confirmed):** every re-pin is the exact authorized value, names
`demo/generator.ts` as an allow-listed **consumer**, keeps `deepStrictEqual`/exact equality (a third
site still fails), and leaves every other arm byte-identical — `f04:68` `['demo/generator.ts',
'domain/strength.ts']`, `f04:112` lap-schema array, `f05:232`, `f07:315` template-order literal,
`f08:212` and `f09:185` conditional exact arrays, phase-08 `files.length === 57`, `headingCount === 4`
with the h1 / nav / stub assertions untouched.

- **Ruling:** a **sequencing deviation only**, not a QA overreach or a scope change — the edits were
  already authorized (DR-135 C, DR-136 B), are test-only, QA-owned, exact/stricter, and nothing else
  in those files moved. Accepted as applied.
- **One arm beyond DR-135 C's literal wording:** the `'stopped'` pain/effect literal in `f08`/`f09`
  (synthetic scenario-week-8 data, 3 occurrences) alongside `'sharp'`. Same class of
  single-definition pin, in files DR-135 C already names, covered by DR-135 C's same-class
  authorization. **Accepted as recorded**; `'burning'`/`'slowed'` arms unchanged.
- **What F04 still owes:** the phase-end pass audits these re-pins back to exact/stricter-only
  inside the fresh clone, and the full Phase 01–11 regression re-runs them. `B-11-02` and `B-11-04`
  are **CLOSED** on this diff review; the re-pinned files stay **out** of the F03 commit and land in
  the phase-end pass commit.

## Backlog

- **`B-11-02` CLOSED** and **`B-11-04` CLOSED** — DR-135 C / DR-136 B re-pins applied, exact, PM
  diff reviewed (above).
- **`B-11-05`** opened — F03 commit authorization (below).
- `B-11-01`, `B-11-03` (F01/F02 commits) stand as recorded. Open and unchanged: `B-09-02` (F04),
  `B-07-03` demo-data half closed / Settings "current weights" UI open, `B-09-05`, `B-09-09`,
  `B-09-13`, `B-08-14`, `B-03-05`, `B-03-06`, `B-02-22`, `B-01-10` and every earlier carried item.
  Nothing reopens. No new defect item.

## Commit authorization (`B-11-05`)

F03 is uncommitted at gate time (all F03 evidence is working-tree evidence). On this ACCEPT the
orchestrator commits `phase-11: M1 acceptance A rule, chart, pipeline and no-network proof [F03]`
with **explicit paths only — never `git add -A`**, keeping `.commandcode/taste/taste.md`
(pre-existing modification), `.openidea/` (untracked), `apps/web/.vite/` (gitignored), the F01/F02
commits (`B-11-01`, `B-11-03`) and the seven re-pinned guard files out:

- QA-owned: `tests/phase-11/f03-rule-chart-pipeline/**` (9 files, test-only — no production file)
- the F03 reports (card, test report, this gate) and the PM docs (`docs/reports/decisions.md`,
  `status.md`, `backlog.md`, `docs/reports/phase-11/{state.md,time-log.md}`,
  `memory-bank/{activeContext.md,progress.md}`)

Every manifest/tsconfig/`pnpm-lock.yaml` is unchanged and stays out. The DR-135 C / DR-136 B
re-pin diff commits with the F04 phase-end pass (DR-133 D). Per DR-129 E the fresh clone and full
Phase 01–11 regression run once at the phase end (F04).
