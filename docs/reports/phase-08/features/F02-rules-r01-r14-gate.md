# F02 Gate

- Result: **ACCEPT** (round 2 — rework loop **1** spent and closed)
- Rework loop: **1** (of one permitted; `R-01` and `R-02` closed both majors)
- Evidence checked: card `features/F02-rules-r01-r14.md` (REQ-F02-1…12, AC-F02-1…7, Allowed Files,
  pre-authorized QA pins), `F02-rules-r01-r14-dev-report.md` (incl. §"Rework Round 1"),
  `F02-rules-r01-r14-test-report.md` (round 2: QA **PASS**, **0 blocker / 0 major / 0 minor**),
  `plan.md`, `state.md`, `status.md`, `backlog.md`, **DR-95 … DR-101**.
- Open defects: **0** (0 blocker / 0 major / 0 minor). `D-08-F02-1` and `D-08-F02-2` **CLOSED**.
- Next: **F03 — readiness §6.1 + R15–R22**. F02 commit **AUTHORIZED** → `B-08-08`. PM ruling
  recorded as **DR-102**.

## Decision — ACCEPT

F02 meets AC-F02-1 … AC-F02-7 on the delivered code, the single permitted rework closed both major
production defects inside the gate's allowed files, and the 5 previously red QA acceptance tests
flipped **PASS unedited** (QA test files byte-identical between rounds; content hashes in the QA
report). No REQ, AC, interface, cap or threshold moved. PM made no code, test, config or git write.

## Evidence summary (from the QA report, not re-run by PM)

- **AC-F02-1 … AC-F02-7 all PASS**: 14 rule modules with exact ids/codes, non-empty plain `why`,
  `evaluate`, `Rule` from `../types`; rules dir the exact 30-file set; every rule ≥ 3 colocated tests;
  all 14 rule fixtures trigger and the no-trigger fixtures stay silent; every pinned boundary green
  (R01 110% + recovery weeks, R02/R03 7-day/future boundaries, R04 missing HR + 3-run edge, R05
  15 s/km, R06 exact `easyFast - 15`, R07 5-day pair, R08 pain alert, R09 18 km, R10 48 h + follow-up
  override, R11 labels, R12 two 14-day windows, R13 > 10 s/km, R14 56 days); determinism,
  non-mutation, plain text ≤ 400, no clock/random/host-TZ; thresholds from the frozen
  `RULE_THRESHOLDS` + `ENGINE_CONFIG`; barrel unchanged (4 runtime + 1 type export, no new symbol).
- Suites: F02 acceptance **15 Vitest files / 48 tests** (cap 50) + **1** `node --test` guard file
  (22 tests); phase-08 runner **20 files / 98 tests ×2** (F01 50/50, F02 **48/48**); F02 source pins
  **22/22 ×2**; `tests/f01/workspace-contract` **59/59 ×2**; coach-engine colocated **20 files /
  101 tests** (was 90, +11 dev regression rows); F01 source pins 11/11, `tests/f01` scope-boundary +
  clean-clone 20/20, f04 dependency-contract 9/9; phase-02 f06 132/132 + source scan 30/30, phase-02
  f01 workspace-manifest 13/13.
- Root: `pnpm install --frozen-lockfile` 0 · `pnpm lint` 0 · `pnpm format:check` 0 · `pnpm typecheck`
  **8** `Done` · `pnpm test` **131 files / 2707 tests** ×2 `NODE_ENV` (unset, `production`) · `pnpm
  build` 0 (precache 8 / 973.70 KiB, unchanged).
- Scope held: production change confined to `packages/coach-engine/src/rules/rule-helpers.ts`; dev
  colocated tests exactly the 8 allowed files; **all 14 rule modules untouched**; no `src/index.ts`,
  `config.ts`, `types.ts`, F01 pipeline, `packages/shared|fitness|planner|storage`, `apps/**`, `db/`,
  `templates/`, root config or `pnpm-lock.yaml` change; `tests/**` QA-owned and unedited in the rework
  window; `src/rules` still the exact 30-file tree; no threshold moved.

## Rework 1 closure

| Defect | Severity | Status | Closure evidence |
|---|---|---|---|
| `D-08-F02-1` — slot-first session/activity classification | major | **CLOSED** (R-01) | kind-first `classifySession` (strength → long → quality → easy, `slot` fallback only for unrecognised kinds) + `classifyActivity` strength fall-through to the note-marker path; `{slot:'quality', kind:'easy'}` (`q-base-strides`) is easy; race/test/time_trial stay quality; the 4 red R04/R06/R12 tests PASS unedited; R02/R05/R10/R13 follow-on rows added |
| `D-08-F02-2` — R10 follow-up linked via the logged `StrengthSession.id` | major | **CLOSED** (R-02) | `followUpsForStrengthSession` links by equal non-null `plannedSessionId`, else `review.plannedSessionId === null` + same date + template; the `session.id` clause is removed; the red R10 soreness-1 test PASSes unedited, soreness-2 boundary still warns; fixture corrected + wrong-id negative row |

Both repairs are confined to `rule-helpers.ts`; no rule module, threshold, barrel or config file
changed. Rework budget for F02 is **spent and closed** — no escalation needed, F02 does not reopen.

## Rulings

| Item | Ruling |
|---|---|
| QA applied pre-authorized guard pins (`f02-source-pins.test.mjs` `stripComments` + positive `export` guard 21/22 → 22/22; `workspace-contract.test.mjs` additive 30-file `src/rules` arm 59/59) | **ACCEPT** — exact/additive, before → after in the QA report, nothing deleted, lowered or skipped; `tests/f01/lib.mjs` untouched. |
| `B-08-06` — most R01–R14 thresholds read from the module-local frozen `RULE_THRESHOLDS` in `rule-helpers.ts` rather than `ENGINE_CONFIG` | **ACCEPT AS-IS** (as ruled at the round-1 gate) — no magic threshold inside any rule file, one edit point isolated; owner a later F01/PM config pass; **not** reopened by the rework. |
| `B-08-07` — dev "lint/format blocked outside scope" | **CLOSED**, record only: root `lint` / `format:check` clean in both QA rounds. |
| QA's scope/impact by-catch (phase-02 f06 re-runs, f04 dependency contract) | **Record only** — nothing outside F02 regressed; no pin moved in the rework window. |

**No rework loop remains for F02 (1 of 1 used). No REQ, AC, interface, cap or threshold moved.**

## Commit authorization (`B-08-08`)

F02 is uncommitted at gate time (all F02 evidence is working-tree evidence). On this ACCEPT the
orchestrator commits `phase-08: rules R01-R14 [F02]` with **explicit paths only — never
`git add -A`**, keeping `.commandcode/taste/taste.md` (modified), `.openidea/` (untracked) and any
non-F02 working-tree change out:

- `packages/coach-engine/src/rules/**` — the exact **30** delivered files: `r01-volume-jump.ts` …
  `r14-stale-fitness.ts` with their 14 colocated `*.test.ts`, plus `rule-helpers.ts` and
  `rule-helpers.test.ts`;
- `tests/phase-08/f02-r01-r14/**` — the **19** QA files (14 per-rule acceptance tests,
  `f02-rule-contract.acceptance.test.ts`, `f02-fixtures.ts`, `f02-assertions.ts`, `f02-rules.ts`,
  `f02-source-pins.test.mjs`);
- `tests/f01/workspace-contract.test.mjs` (QA pin: additive 30-file `src/rules` arm);
- `docs/reports/phase-08/features/F02-rules-r01-r14{,-dev-report,-test-report,-gate}.md`,
  `docs/reports/phase-08/{state.md,time-log.md}`,
  `docs/reports/{decisions.md,status.md,backlog.md}`,
  `memory-bank/{activeContext,progress}.md`.

Nothing else: no `packages/coach-engine/src/{index,config,types}.ts`, no F01 pipeline/config file, no
other package, `apps/**`, `db/`, `templates/`, root config, `pnpm-lock.yaml` or `tests/fixtures/**`
entry is part of this commit. If the F01 commit (`B-08-01`) has not landed yet, run it first under its
own authorization — do not fold F01 files into the F02 commit. F02's fresh-clone re-check rides on
DR-98's **one** phase-end pass (one cross-phase guard re-pin pass, one fresh clone, one full Phase
01–08 regression), not claimed here.

## Round 1 record (history — superseded by the ACCEPT above)

Round 1 (`DR-101`) was **SEND BACK**, rework loop 1: QA **FAIL**, **0 blocker / 2 major / 0 minor**
(`D-08-F02-1` slot-first classification, `D-08-F02-2` R10 follow-up linked by the logged session id),
**5 deterministic red QA tests** in both runs (`Test Files 4 failed | 16 passed (20)`, `Tests 5
failed | 93 passed (98)`): `f02-r04-easy-hr-high` › triggers + › edge, `f02-r06-easy-too-fast` ›
triggers, `f02-r12-easy-trend` › triggers, `f02-r10-strength-conflict` › "prefers the follow-up: leg
soreness 1 inside the 48 h window does not warn". Root checks were green then at 2696 tests. Rework
instructions `R-01` (kind-first classification with the `slot` fallback only for unrecognised kinds)
and `R-02` (link by planned session id) and the allowed-file subset were issued in that gate;
`B-08-05` recorded the rework, and both items are discharged by the round-2 evidence above.

## Scope of this gate

Documentation only: PM made no code, test, config or git write. Nothing merged, no tag, no deploy or
secret command, no `OWNER_APPROVED.md`. Phase 08 stays **in_progress** — **F01 and F02 ACCEPT**
(commit authorized `B-08-01`, `B-08-08`), current feature **F03**, rework budget for F02 spent and
closed, not blocked, no escalation open; F04 not opened.
