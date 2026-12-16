# F01 Gate

- Result: ACCEPT
- Rework loop: 0
- Evidence checked: dev report (`features/F01-workspace-root-tooling-dev-report.md`), QA test
  report (`features/F01-workspace-root-tooling-test-report.md`), commands (QA re-ran the full
  root command set and `node --test tests/f01/*.test.mjs`: 71 tests / 19 suites, 71 pass,
  0 fail, 0 skipped)
- Open defects: 0 blocker, 0 major, 2 minor -> backlog `B-01-01` (D-01-F01-1), `B-01-02`
  (D-01-F01-2); plus observation `B-01-03`
- Next: PM confirms the F02 card against this gate, then developer builds F02
  (`apps/api`: Hono + `GET /api/health` + D1 binding config)

## Gate Basis

QA verdict: PASS WITH NOTES. No acceptance criterion was weakened, and no threshold,
tolerance, guardrail, or test was lowered.

| Criterion | Result | Evidence |
|---|---|---|
| AC-F01-1 | PASS (with note D-01-F01-2) | clean-copy `pnpm install --frozen-lockfile` exit 0, `node_modules` created, committed lockfile byte-unchanged; negative: adding `left-pad` makes frozen install exit non-zero |
| AC-F01-2 | PASS | `pnpm lint` exit 0, `> eslint .` no findings; negative: file with `any` -> exit 1, `@typescript-eslint/no-explicit-any` |
| AC-F01-3 | PASS | `pnpm typecheck` exit 0, 6/6 `packages/* typecheck: Done` lines; negative: TS2322 type error -> exit non-zero |
| AC-F01-4 | PASS | `Test Files 6 passed (6)` / `Tests 6 passed (6)`; boundary: no projects -> non-zero `Startup Error` |
| AC-F01-5 | PASS | `All matched files use Prettier code style!`; `docs/` markdown ignored; negative: unformatted `.ts` fails |
| AC-F01-6 | PASS | `packages/{shared,fitness,planner,coach-engine,agent,storage}` and `db/migrations` present |
| AC-F01-7 | PASS | `db/migrations/README.md` states the three-table rule and "no SQL migrations"; no `.sql` files |
| AC-F01-8 | PASS | root and package dependencies within DR-06 allowlist; placeholder packages declare none |
| AC-F01-9 | PASS | `.gitignore` covers every REQ-F01-9 path; `git check-ignore` matches secrets/build output and ignores source files |

## Defect Triage

| Id | Severity | Decision |
|---|---|---|
| D-01-F01-1 | minor | ACCEPTED AS NOTE -> backlog `B-01-01`. `pnpm typecheck` (`pnpm -r run typecheck`) exits 0 and silently skips a package that omits its `typecheck` script. Root cause is the root script body fixed by `plan.md` §Root scripts; pnpm 10.18 has no inverse of `--if-present`, so it cannot be fixed inside F01 without a script-contract change. AC-F01-3 still holds: all six packages define `typecheck` and QA observed one `Done` line per package. The card's planned failure-mode test is therefore NOT satisfied and is carried as an open backlog item, not waived. |
| D-01-F01-2 | minor | ACCEPTED AS NOTE -> backlog `B-01-02`. F01 files are uncommitted, so AC-F01-1 was evidenced from a clean working-tree copy rather than a `git clone`. Orchestrator commit is required (not blocked): commit F01 as `phase-01: workspace and root tooling [F01]`, then QA re-verifies AC-F01-1 (install from `--frozen-lockfile`) and the `.gitignore` `git check-ignore` check from a fresh `git clone` of that commit. |

## Conditions / Follow-ups

1. **Orchestrator commit of F01 is required** (do not block it) -> then QA closes `B-01-02`
   with a real `git clone` install check before the phase gate. If the clone check fails,
   F01 reopens and the phase gate records it.
2. `B-01-01` needs a PM decision in a later card (candidate: F07 root-script work or a
   Phase 2 tooling card) because it requires `scripts/` or root-script scope. Until then,
   QA confirms at every feature gate that `pnpm typecheck` prints one `Done` line for every
   workspace package that defines `typecheck` (6 after F01, 7 after F02, 8 after F03).
3. `pnpm build` exit 0 at F01 is **not** build evidence: no package defines a `build` script
   yet. Build evidence starts with F02/F03.
4. Root `deploy:api` / `deploy:web` targets do not exist yet and are owner-only; no agent
   ran them.

## Notes

- F01 acceptance is feature-level only. Phase 01 stays `in_progress` and no
  `OWNER_APPROVED.md` is created here; owner approval happens at the phase gate.
- Backlog entries opened: `B-01-01`, `B-01-02`, `B-01-03` in `docs/reports/backlog.md`.
