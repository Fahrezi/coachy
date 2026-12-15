# Phase 01 State

- Phase: 01
- Title: scaffold
- Status: in_progress
- Current feature: F02
- Feature order: F01, F02, F03, F04, F05, F06, F07
- Rework loop: 0
- Blocked: no
- Next: PM plan feature F02 (confirm the existing F02 card against the F01 gate notes, then
  orchestrator delegates F02 to developer)

## Feature Tracking
| Feature | Slug | Card | Dev report | Test report | Gate | Status |
|---|---|---|---|---|---|---|
| F01 | workspace-root-tooling | `features/F01-workspace-root-tooling.md` | `features/F01-workspace-root-tooling-dev-report.md` | `features/F01-workspace-root-tooling-test-report.md` | `features/F01-workspace-root-tooling-gate.md` | accepted (ACCEPT, rework loop 0) |
| F02 | api-worker-health | `features/F02-api-worker-health.md` | pending | pending | pending | planned (current) |
| F03 | web-app-shell | `features/F03-web-app-shell.md` | pending | pending | pending | planned |
| F04 | web-health-integration | `features/F04-web-health-integration.md` | pending | pending | pending | planned |
| F05 | web-pwa | `features/F05-web-pwa.md` | pending | pending | pending | planned |
| F06 | web-demo-profile-stub | `features/F06-web-demo-profile-stub.md` | pending | pending | pending | planned |
| F07 | readme-e2e-placeholder | `features/F07-readme-e2e-placeholder.md` | pending | pending | pending | planned |

## Gate Outcomes
- **F01** — ACCEPT (QA: PASS WITH NOTES, 0 blocker, 0 major, 2 minor). Evidence: 9/9 AC pass;
  `pnpm lint` / `pnpm typecheck` / `pnpm test` (6 files, 6 tests) / `pnpm format:check` exit 0
  at repo root and in a clean copy; QA suite 71/71 pass. `pnpm build` exit 0 is NOT build
  evidence (no `build` script exists yet).
  - D-01-F01-1 (minor) -> `B-01-01`: `pnpm typecheck` silently skips a package without a
    `typecheck` script; needs a PM script-contract change in a later card. Not waived.
  - D-01-F01-2 (minor) -> `B-01-02`: F01 uncommitted, clean-copy check not a real `git clone`.
  - D-01-F01-3-class observation -> `B-01-03`: pnpm "Ignored build scripts: esbuild".

## Orchestrator Actions Outstanding
- Commit F01: `phase-01: workspace and root tooling [F01]` (plus the gate/backlog/state
  updates). Commit is not blocked by `B-01-02`.
- After the commit: QA runs the real `git clone` recheck for AC-F01-1 and the `.gitignore`
  `git check-ignore` check, then closes `B-01-02`; PM records the result before the phase 01
  gate.
- Delegate F02 (developer) after PM confirms the F02 card.

## Escalations
- none (no behavior-changing spec contradiction found; see plan.md "Owner Decisions Needed"
  for non-blocking defaults)

## Notes
- Branch: `phase-01-scaffold` (created from `integration` by the orchestrator).
- F01 accepted: root workspace (`package.json`, `pnpm-workspace.yaml`, `tsconfig.base.json`,
  `eslint.config.js`, prettier configs, `vitest.config.ts`, `.gitignore`, `pnpm-lock.yaml`),
  six placeholder packages (`packages/{shared,fitness,planner,coach-engine,agent,storage}`),
  and `db/migrations/README.md` exist in the working tree. No `apps/` or `scripts/` yet.
- Approved dependencies and Phase 1 defaults are recorded in `docs/reports/decisions.md`
  as DR-06 and DR-07. Any dependency outside that allowlist needs a PM record first.
- `wrangler deploy --dry-run` is the only wrangler subcommand agents may run; the guard hook
  denies a real deploy, `wrangler secret`, and remote D1 commands.
- Standing check from F01 (`B-01-01`): at each feature gate QA confirms `pnpm typecheck`
  prints one `Done` line per workspace package that defines `typecheck` (7 after F02,
  8 after F03).
