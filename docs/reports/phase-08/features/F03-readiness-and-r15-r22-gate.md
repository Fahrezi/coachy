# F03 Gate

- Result: **ACCEPT** (rework loop **0**)
- Rework loop: **0** (none spent)
- Evidence checked: card `features/F03-readiness-and-r15-r22.md` (REQ-F03-1…12, AC-F03-1…9, Allowed Files,
  pre-authorized pins, DR-103 amendment), `F03-readiness-and-r15-r22-dev-report.md`,
  `F03-readiness-and-r15-r22-test-report.md` (QA **PASS**, **0 blocker / 0 major / 0 minor**),
  `plan.md`, `state.md`, `status.md`, `backlog.md`, **DR-95 … DR-103**.
- Open defects: **0** (0 blocker / 0 major / 0 minor).
- Next: **F04 — `evaluate` integration, rule registry, seeded property & determinism**
  (`features/F04-evaluate-property-integration.md`, not opened). F03 commit **AUTHORIZED** → `B-08-10`.
  PM ruling recorded as **DR-104**.

## Decision — ACCEPT

F03 meets AC-F03-1 … AC-F03-9 on the delivered code, QA found no defect, and no rework was needed. No
REQ, AC, interface, cap or threshold moved. PM made no code, test, config or git write.

## Evidence summary (from the QA report, not re-run by PM)

- **AC-F03-1 … AC-F03-9 all PASS**: `computeReadiness` red/amber/green matrix with the exact reason codes
  and stable order (`readiness.ts`), the eight rule modules `r15-pain-escalation.ts` …
  `r22-low-feel-streak.ts` with exact ids/codes/plain `why`/`evaluate`, the shared pure
  `rules/strength-helpers.ts`, and the additive barrel export (`computeReadiness`; types unchanged);
  R15 alert-on-pain / warn-only niggle; R16 shared `REVIEW_TRANSLATION_EN.challenges[id].tip` with the
  inclusive 14-day cooldown and null-tip `other` silent; R17 `repeat_week` only on 2 missed key sessions;
  R22 3-review low-feel streak; R18/R19 phase + readiness-green gates and plate rounding; R20 hold then
  3rd-occurrence reduce (peak/taper reduce-only); R21 soreness + 48 h conflict, 2-occurrence move/lighter;
  amber/red suppress every load increase, R20 still lowers; determinism, non-mutation, purity, no
  clock/random/host-TZ, thresholds sourced from `ENGINE_CONFIG`/`REVIEW_CONFIG`, advice ≤ 400 chars.
- Suites: F03 acceptance **12 Vitest files / 49 tests** (cap 50) ×2 + **1** `node --test` guard file
  (17/17 ×2); phase-08 runner **32 files / 147 tests ×2** (F01 50, F02 48, F03 49); F01 source pins
  **11/11 ×2**, F02 source pins **22/22 ×2**, `tests/f01/workspace-contract` **59/59 ×2**;
  coach-engine colocated **30 files / 156 tests** (was 101, +55 F03 rows).
- Root: `pnpm install --frozen-lockfile` 0 · `pnpm lint` 0 · `pnpm format:check` 0 · `pnpm typecheck`
  **8** `Done` · `pnpm test` **141 files / 2762 tests** ×2 `NODE_ENV` (unset, `production`) · `pnpm build`
  0 (precache 8 / 973.70 KiB, unchanged). `tests/f04/dependency-contract` 9/9, `tests/f01/scope-boundary`
  7/7.
- Scope held: `packages/coach-engine/src` **13** flat files + **48** `src/rules` files; dev wrote only
  the F03 Allowed Files (readiness pair, 8 rule pairs, `strength-helpers` pair, `index.ts`/`index.test.ts`
  additively, its own report); no `config.ts`, `types.ts`, F01 pipeline, F02 rule module,
  `packages/shared|fitness|planner|storage`, `apps/**`, `db/`, `templates/`, root config or
  `pnpm-lock.yaml` change; QA wrote only `tests/phase-08/f03-readiness-r15-r22/**` (16 files), the two
  DR-103 pins, the pre-authorized `workspace-contract` arm, and its report. `tests/f01/lib.mjs` untouched.

## Rulings

| Item | Ruling |
|---|---|
| DR-103 pins applied by QA (`f01-source-pins.test.mjs` barrel runtime 6 → 7 + readiness types, 10/11 → 11/11; `f02-source-pins.test.mjs` flat `src` 11 → 13, `src/rules` 48-file exact inventory, barrel 6 → 7, 19/22 → 22/22; `workspace-contract.test.mjs` 13-file `src` + 48-file `rules` + import allowlist, 57/59 → 59/59) | **ACCEPT** — exact/stricter, before → after per arm in the QA report, all `deepStrictEqual` sets kept, nothing deleted, lowered, skipped or regex-widened; F02-only arms intact. |
| Dev Known Gap 1 — `LOWER_BODY_EXERCISE_PATTERN` lives in `rules/strength-helpers.ts`, no `ENGINE_CONFIG` key (`config.ts` is F01-owned, outside F03 Allowed Files) | **ACCEPT AS-IS** → **`B-08-09`**, owner a later F01/PM config pass (same class as `B-08-06`); not a rework, no F03 reopen. |
| F03 spec-silent numbers in two frozen module-local objects (`REVIEW_SERIES_THRESHOLDS` in `readiness.ts`, `STRENGTH_THRESHOLDS` in `strength-helpers.ts`) | **ACCEPT AS-IS** — `B-08-06` extended to cover them (F02's `RULE_THRESHOLDS` precedent: one edit point, no magic threshold in a rule body, everything in `ENGINE_CONFIG`/`REVIEW_CONFIG` read from there). |
| Dev Known Gap 3 — `pnpm format:check` red on 12 untracked QA-owned F03 test files | **CLOSED**, record only — QA formatted its own 12 files (whitespace only, no assertion touched); root `format:check` 0 in both runs. |
| `tests/f01/clean-clone.test.mjs` not run in the F03 pass (timed out at 30 s, not claimed as evidence) | **Record only** — the fresh clone and the full Phase 01–08 regression ride on DR-98's **one** phase-end pass. |

**No rework loop consumed for F03 (0 of 1). No REQ, AC, interface, cap or threshold moved.**

## Commit authorization (`B-08-10`)

F03 is uncommitted at gate time (all F03 evidence is working-tree evidence). On this ACCEPT the
orchestrator commits `phase-08: readiness and rules R15-R22 [F03]` with **explicit paths only — never
`git add -A`**, keeping `.commandcode/taste/taste.md` (modified), `.openidea/` (untracked) and any
non-F03 working-tree change out:

- `packages/coach-engine/src/readiness.ts`, `packages/coach-engine/src/readiness.test.ts`;
- `packages/coach-engine/src/rules/{r15-pain-escalation,r16-challenge-pattern,r17-skip-pattern,r18-strength-progress,r19-strength-add-set,r20-strength-overreach,r21-strength-to-run-conflict,r22-low-feel-streak,strength-helpers}.ts` and their 9 colocated `*.test.ts` (**18** files);
- `packages/coach-engine/src/index.ts`, `packages/coach-engine/src/index.test.ts` (additive `computeReadiness` + surface pin);
- `tests/phase-08/f03-readiness-r15-r22/**` — the **16** QA files (12 acceptance tests, `f03-assertions.ts`, `f03-fixtures.ts`, `f03-rules.ts`, `f03-source-pins.test.mjs`);
- `tests/phase-08/f01-engine-foundation/f01-source-pins.test.mjs` and `tests/phase-08/f02-r01-r14/f02-source-pins.test.mjs` (DR-103 pins);
- `tests/f01/workspace-contract.test.mjs` (QA pin: F03 `src` 11 → 13, `src/rules` 30 → 48, import allowlist);
- `docs/reports/phase-08/features/F03-readiness-and-r15-r22{,-dev-report,-test-report,-gate}.md`, `docs/reports/phase-08/{state.md,time-log.md}`, `docs/reports/{decisions.md,status.md,backlog.md}`, `memory-bank/{activeContext,progress}.md`.

Nothing else: no `packages/coach-engine/src/{config,types}.ts`, no F01 pipeline file, no F02 rule module,
no other package, `apps/**`, `db/`, `templates/`, root config, `pnpm-lock.yaml` or `tests/fixtures/**`
entry. If the F01 (`B-08-01`) or F02 (`B-08-08`) commit has not landed, run it first under its own
authorization — do not fold F01/F02 files into the F03 commit (`tests/f01/workspace-contract.test.mjs`
carries F02's 30-file arm and F03's 13/48 pin; whichever commit lands first takes its own edit). F03's
fresh-clone re-check rides on DR-98's **one** phase-end pass, not claimed here.

## Scope of this gate

Documentation only: PM made no code, test, config or git write. Nothing merged, no tag, no deploy or
secret command, no `OWNER_APPROVED.md`. Phase 08 stays **in_progress** — **F01, F02 and F03 ACCEPT**
(commits authorized `B-08-01`, `B-08-08`, `B-08-10`), current feature **F04**, rework loops spent 0 on
F01/F03 and 1-and-closed on F02, not blocked, no escalation open; F04 not opened.
