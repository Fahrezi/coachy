# F01 Gate

- Result: **ACCEPT**
- Rework loop: **0** (none used)
- Evidence checked: card `features/F01-engine-foundation-adjustment-pipeline.md` (REQ-F01-1…12,
  AC-F01-1…11, DR-95…DR-99), `F01-…-dev-report.md` (incl. the DR-99 A amendment),
  `F01-…-test-report.md` (QA **PASS**, **0 blocker / 0 major / 0 minor**, 5 non-blocking notes),
  `plan.md`, `state.md`, `status.md`, `backlog.md`, **DR-95 … DR-99**.
- Open defects: **0** (0 blocker / 0 major / 0 minor); 0 production defects; no rework consumed.
- Next: **F02 — R01–R14**. Commit of F01 **AUTHORIZED** → `B-08-01`. PM rulings recorded as **DR-100**.

## Evidence summary (from the QA report, not re-run by PM)

- **AC-F01-1 … AC-F01-11 all PASS**: manifest/lockfile contract, purity + relative barrel (6 runtime
  exports, types type-only), deep-frozen `ENGINE_CONFIG` with `REVIEW_CONFIG` reused by identity,
  exact 12-type shared enum (existing 4 unchanged, shared `src` 51 files, no new symbol), propose
  fail-closed/non-mutating, every guardrail rejects with its stable code and accepts compliant boundaries,
  all 12 types apply + undo with deterministic diff and untouched input, invalid dates `RangeError`
  naming argument + value, README narrow refresh, pins exact/additive only.
- Suites: F01 Vitest **50/50 ×2** (5 files, cap 50/50); F01 `node --test` source pins **11/11 ×2**
  (1/15 guard files); coach-engine colocated **5 files / 43 tests**; shared colocated `adjustment` 35 and
  `agent` 52.
- Pins updated (all exact/additive, before → after in the QA report): `tests/f01/workspace-contract`
  59/59 (5 placeholder tests retired, 6 positive added; **`tests/f01/lib.mjs` byte-identical**),
  `tests/f04/dependency-contract` 9/9, `tests/phase-02/f01-…/f01-workspace-manifest` 13/13,
  `tests/phase-02/f06-…` **6 files / 132/132** (enum arms + `f06-property.test.ts`), phase-02 `f11`
  19/19, phase-04 `f07` 15/15; full phase-02 suite 47 files / 2372; no other guard touched.
- Root: `pnpm install --frozen-lockfile` 0 · `pnpm lint` 0 · `pnpm typecheck` **8** `Done` ·
  `pnpm test` **116 files / 2649 tests** under `NODE_ENV` unset **and** `production` ·
  `pnpm format:check` 0 · `pnpm build` 0 (precache 8 / **973.70 KiB**).
- Scope held: `packages/coach-engine` new files + `packages/shared/src/domain/{adjustment.ts,
  adjustment.test.ts,agent.test.ts}` + `pnpm-lock.yaml` coach-engine importer + the three named README
  regions + QA tests/pins only. No `packages/fitness`, `packages/planner`, `packages/storage`, `apps/**`,
  `db/`, `templates/` change; no new external dependency; no AI, no UI, no network; no mutation testing,
  no timezone matrix, no per-feature clone.

## Rulings

| Note | Ruling |
|---|---|
| **N-1 — DR-99 A observed resolved** (only the stale four-type arms re-pinned to `unknown_type`; `agent.test.ts` 52/52; root 2649/2649 in both environments) | **ACCEPT.** DR-99 A discharged; Known Gap 1 closed. |
| **N-2 — DR-99 B scope: the property pin needed 4 bad-id pick lists, not 2** (`adjustment.type` and `proposal.type` also named now-valid ids and would have failed the seeded sweep). | **ACCEPT AS-IS, DR-99 B read as the *value lists that name now-valid ids***: the two named lists plus those two further lists, each re-pointed to genuinely unknown ids. Verified scope: value lists only — seeds, case counts, families, bounds, `issueAt` paths and the determinism arms byte-identical; no assertion deleted, lowered or skipped; developer did not touch the file. **PM omission** (DR-99 B enumerated two of four), recorded not hidden; any *other* pin change would still need PM. |
| **N-3 — `tests/f01/lib.mjs` untouched**; `workspace-contract.test.mjs` carries a local `PACKAGE_DEPENDENCY_ALLOWLIST` for the one new importer. | **ACCEPT** — correct restraint (not pre-authorized). The phase-end re-pin pass may consolidate it if it chooses; no F01 rework. |
| **N-4 — dev report says 44 colocated coach-engine tests, measured 43** (config 4, propose 9, validate 14, apply 14, index 2). | **ACCEPT** — report arithmetic only; every card area is covered, no test missing. |
| **N-5 — `repeat_week` pace/intensity exemption**: `collectPostViolations` skips `repeat_week` because copies carry new ULIDs (dev Assumption: copies replicate existing plan targets rather than make a target faster). | **ACCEPT AS-IS** — recorded default. **Binding note for F04:** the property suite treats `repeat_week` copies as an accepted exemption from the pace-allowance/intensity comparison and still asserts every other guardrail (weekly volume, race date, one-per-week, past freeze); if a copied target can be shown faster than the allowance, F04 QA reports to PM — F01 does not reopen. |
| **Build baseline 973.39 → 973.70 KiB** (F01 adds `packages/coach-engine`, no UI). | **ACCEPT** — record only; no test pins a byte count; DR-98's phase-end pass owns the baseline record. |

**No REQ, AC, interface, cap or threshold moved.**

## Commit authorization (`B-08-01`)

F01 is uncommitted at gate time (all evidence is working-tree evidence). On this ACCEPT the orchestrator
commits `phase-08: coach-engine foundation, adjustment pipeline, guardrails [F01]` with **explicit paths
only — never `git add -A`**, keeping `.commandcode/taste/taste.md` (modified) and `.openidea/` (untracked)
out:

`packages/coach-engine/package.json`,
`packages/coach-engine/src/{index.ts,index.test.ts,types.ts,config.ts,config.test.ts,adjustment-propose.ts,adjustment-propose.test.ts,adjustment-validate.ts,adjustment-validate.test.ts,adjustment-apply.ts,adjustment-apply.test.ts}`,
`packages/shared/src/domain/{adjustment.ts,adjustment.test.ts,agent.test.ts}`,
`pnpm-lock.yaml` (coach-engine importer only), `README.md` (the three authorized regions),
`tests/f01/workspace-contract.test.mjs`, `tests/f04/dependency-contract.test.mjs`,
`tests/phase-02/f01-record-envelope-and-ulid/f01-workspace-manifest.test.mjs`,
`tests/phase-02/f06-advice-adjustment-agent-schemas/{advice-adjustment.acceptance.test.ts,agent-output.acceptance.test.ts,agent-snapshot.acceptance.test.ts,barrel.acceptance.test.ts,f06-fixtures.ts,f06-property.test.ts}`,
`tests/phase-02/f11-readme-phase2-refresh/f11-readme-phase2.test.mjs`,
`tests/phase-04/f07-readme-phase4-refresh/f07-readme-phase4.test.ts`,
`tests/phase-08/vitest.config.ts`, `tests/phase-08/f01-engine-foundation/**`,
the F01 reports (`F01-…{-dev-report,-test-report,-gate}.md`), `docs/reports/phase-08/{state.md,time-log.md}`
and the PM doc updates (`docs/reports/{decisions.md,status.md,backlog.md}`,
`memory-bank/{activeContext,progress}.md`).

F01's fresh-clone re-check is **not** claimed here — DR-98's **one** phase-end pass (one cross-phase
guard re-pin pass, one fresh clone, one full Phase 01–08 regression) covers F01–F04 together.

## Scope of this gate

Documentation only: PM made no code, test, config or git write. Nothing merged, no tag, no deploy or
secret command, no `OWNER_APPROVED.md`. Phase 08 stays **F01 of four accepted**, now **F02 of four**,
rework loop 0, not blocked, no escalation open.
