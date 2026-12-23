# F04 Gate

- Result: **ACCEPT** (rework loop **0**)
- Rework loop: **0** (none spent)
- Evidence checked: card `features/F04-evaluate-property-integration.md` (REQ-F04-1…8, AC-F04-1…9,
  Allowed Files, pre-authorized pins), `F04-evaluate-property-integration-dev-report.md`,
  `F04-evaluate-property-integration-test-report.md` (QA **PASS**, **0 blocker / 0 major / 0 minor**,
  **17** Vitest acceptance tests, **10,000-case** seeded property suite, pins green, root **2769**),
  `plan.md`, `state.md`, `status.md`, `backlog.md`, **DR-95 … DR-104**.
- Open defects: **0** (0 blocker / 0 major / 0 minor).
- Next: **Phase 08 phase-end pass (DR-98)** — one cross-phase guard re-pin pass, one fresh clone outside
  the repo, one full Phase 01–08 regression, then one PM `phase-report.md` + `phase-gate.md` and stop for
  owner review. F04 commit **AUTHORIZED** → `B-08-11`. PM ruling recorded as **DR-105**.

## Decision — ACCEPT

F04 meets AC-F04-1 … AC-F04-9 on the delivered code, QA found no defect, and no rework was needed. All
four Phase 08 features are now **ACCEPT**. No REQ, AC, interface, cap or threshold moved. PM made no code,
test, config or git write.

## Evidence summary (from the QA report, not re-run by PM)

- **AC-F04-1 … AC-F04-9 all PASS.** `RULES` = the frozen 22-entry registry in exact `R01…R22` order with
  unique non-empty id/code/why and a module-load completeness check; `evaluate` returns exactly
  `{ advice, adjustments }`, runs every rule in registry order with the same context, is id-ordered,
  deterministic, pure and non-mutating, and fails closed with `RangeError` on malformed `now`/context;
  rule `AdjustmentDraft`s are returned **unchanged** (no `proposeAdjustment`-equivalent normalization) as
  ruled in the card, with `validateAdjustment`/`applyAdjustment` remaining the caller's step; the final
  barrel re-exports relative modules only with the exact **9**-name runtime surface (`ENGINE_CONFIG`,
  `proposeAdjustment`, `validateAdjustment`, `applyAdjustment`, `undoAdjustment`,
  `AdjustmentValidationError`, `computeReadiness`, `evaluate`, `RULES`), no individual rule export.
- **Property suite (10,000 seeded cases, mulberry32, ≤ 10 `it` blocks):** every `validateAdjustment`-
  accepted draft applied via `applyAdjustment` keeps every guardrail (weekly +10 %/template cap +0.11 km,
  race date immutable, past/horizon sessions byte-identical, mutable-window containment, one-per-7-day
  `weekly_limit` unless red, no faster-than-allowance target); no `strength_increase_weight`/
  `strength_add_set` proposal survives `peak`/`taper`, red readiness or a pain alert; 12-step red-readiness
  sequences keep every guardrail with `undoAdjustment` restoring each step; `computeReadiness` is
  deterministic; repeated `evaluate` deep-equal with deep-frozen inputs unchanged.
- **Suites:** F04 acceptance **3 files / 17 tests ×2** (cap 50) + **1** `node --test` guard file 10/10 ×2;
  phase-08 runner **35 files / 164 tests** (F01 50, F02 48, F03 49, F04 17); F04 source pins 10/10 ×2,
  F01 pins **11/11 ×2**, F02 pins **22/22 ×2**, F03 pins **17/17 ×2**, `tests/f01/workspace-contract`
  **59/59 ×2**, `tests/f04/dependency-contract` 9/9, `tests/f01/scope-boundary` 7/7; coach-engine
  colocated **32 files / 163 tests** (was 156).
- **Root:** `pnpm install --frozen-lockfile` / `lint` / `format:check` 0 · `typecheck` **8** `Done` ·
  `pnpm test` **143 files / 2769 tests** ×2 `NODE_ENV` (unset, `production`) · `build` 0 (precache 8 /
  973.70 KiB, unchanged).
- **Scope held:** `packages/coach-engine/src` **15** flat files + **50** `src/rules` files. Dev wrote only
  the F04 Allowed Files (`evaluate{,.test}.ts`, `rules/registry{,.test}.ts`, `index.ts`/`index.test.ts`
  additively, its own report) — no F01 pipeline, no F02/F03 rule module, no `config.ts`/`types.ts`, no
  other package, `apps/**`, `db/`, `templates/`, root config or `pnpm-lock.yaml`. QA wrote only
  `tests/phase-08/f04-evaluate-integration/**` (7 files), the four pre-authorized guard pins and its
  report; `tests/f01/lib.mjs` untouched. No new external dependency, no AI/UI/network/logging.

## Rulings

| Item | Ruling |
|---|---|
| QA's applied pre-authorized pins (barrel runtime 7 → 9 embedding `evaluate` + `RULES` in `f01/f02/f03-source-pins.test.mjs`; flat `src` 13 → 15; `src/rules` 48 → 50 exact; the "no `./rules` re-export" arm tightened to "exactly one `./rules` module = `./rules/registry`, exporting only `RULES`"; `workspace-contract` 13 → 15 + import allowlist + 50 `src/rules`, 57/59 → 59/59) | **ACCEPT** — exact/stricter, before → after per arm in the QA report, every `deepStrictEqual` exact set kept, nothing deleted, lowered, skipped or regex-widened; F02/F03-only arms intact. `f04-source-pins.test.mjs` stayed green unedited. |
| REQ-F04-3 — rule `AdjustmentDraft`s returned unchanged, guardrail validation left to the caller's `validateAdjustment`/`applyAdjustment` | **ACCEPT as documented** — the card's own ruling; confirmed in the dev report and exercised by the QA property suite (every accepted draft is validated then applied). |
| `B-08-04` — `repeat_week` pace/intensity exemption in the F04 property suite (DR-100 A) | **CLOSED** — the QA suite carries the DR-100 A exemption for `repeat_week` copies inside the 10,000-case guardrail sweep while still asserting weekly volume, race date, one-per-week and past freeze; **no copied target faster than the allowance was shown**, so F01 is not reopened. |
| `B-08-06`, `B-08-09` — `ENGINE_CONFIG` threshold/pattern config gap | **Unchanged, open, non-blocking** — owner a later F01/PM config pass. F04 adds no new module-local threshold object; the registry reads the rule modules as delivered. |
| `tests/f01/clean-clone.test.mjs` not run; no mutation testing; no timezone matrix | **Record only** — per DR-98 caps. The fresh clone and the full Phase 01–08 regression ride on the **one** phase-end pass. |

**No rework loop consumed for F04 (0 of 1). No REQ, AC, interface, cap or threshold moved.**

## Commit authorization (`B-08-11`)

F04 is uncommitted at gate time (all F04 evidence is working-tree evidence). On this ACCEPT the
orchestrator commits `phase-08: evaluate, rule registry, final barrel [F04]` with **explicit paths only —
never `git add -A`**, keeping `.commandcode/taste/taste.md` (modified), `.openidea/` (untracked) and any
non-F04 working-tree change out:

- `packages/coach-engine/src/evaluate.ts`, `packages/coach-engine/src/evaluate.test.ts`;
- `packages/coach-engine/src/rules/registry.ts`, `packages/coach-engine/src/rules/registry.test.ts`;
- `packages/coach-engine/src/index.ts`, `packages/coach-engine/src/index.test.ts` (final 9-name barrel);
- `tests/phase-08/f04-evaluate-integration/**` — the **7** QA files (`f04-registry`, `f04-evaluate`,
  `f04-property` acceptance tests, `f04-assertions.ts`, `f04-fixtures.ts`, `f04-guardrails.ts`,
  `f04-source-pins.test.mjs`);
- `tests/f01/workspace-contract.test.mjs`, `tests/phase-08/f01-engine-foundation/f01-source-pins.test.mjs`,
  `tests/phase-08/f02-r01-r14/f02-source-pins.test.mjs`,
  `tests/phase-08/f03-readiness-r15-r22/f03-source-pins.test.mjs` (QA pins);
- `docs/reports/phase-08/features/F04-evaluate-property-integration{,-dev-report,-test-report,-gate}.md`,
  `docs/reports/phase-08/{state.md,time-log.md}`, `docs/reports/{decisions.md,status.md,backlog.md}`,
  `memory-bank/{activeContext,progress}.md`.

Nothing else: no F01 pipeline file, no F02/F03 rule module, no `config.ts`/`types.ts`, no other package,
`apps/**`, `db/`, `templates/`, root config, `pnpm-lock.yaml` or `tests/fixtures/**` entry. The F01
(`B-08-01`), F02 (`B-08-08`) and F03 (`B-08-10`) commits have landed (`51dc69d`, `d6c8c29`, `89f9de7`); F04
is the last feature commit of the phase. F04's fresh-clone re-check rides on the DR-98 phase-end pass, not
claimed here.

## Next: phase-end pass (`B-08-12`, DR-98 — one pass)

No feature remains. The single phase-end pass: **(1) one cross-phase guard re-pin pass** (any point-in-time
pin the whole phase moved; `B-08-02`'s optional `tests/f01/lib.mjs` consolidation is in scope), **(2) one
fresh `git clone` outside the repo at the F01–F04 HEAD**, **(3) one full Phase 01–08 regression** (root
`install --frozen-lockfile`, `lint`, `format:check`, `typecheck` 8 `Done`, `test` in all four `NODE_ENV`
values, `build`, plus every affected guard suite and the phase-08 runner), **(4) one PM `phase-report.md` +
`phase-gate.md`**, then **stop for owner review**. No milestone tag. `B-08-11` must land first.

## Scope of this gate

Documentation only: PM made no code, test, config or git write. Nothing merged, no tag, no deploy or
secret command, no `OWNER_APPROVED.md`. Phase 08 stays **in_progress** — **F01, F02, F03 and F04 ACCEPT
(all four features)**, rework loops spent 0 on F01/F03/F04 and 1-and-closed on F02, not blocked, no
escalation open; next action the DR-98 phase-end pass.
