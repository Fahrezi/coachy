# F06 Rework Instruction 1

- Feature: F06 — dev-only "Load demo profile" stub (DR-01)
- Card: `features/F06-web-demo-profile-stub.md`
- Rework loop: **1 of 3** (max 3 per `AGENTS.md` / `docs/workflow/WORKFLOW.md` §2d)
- Trigger: QA verdict **FAIL** (`features/F06-web-demo-profile-stub-test-report.md`) —
  1 major, 0 blocker, 0 minor
- Defect in scope: **`D-01-F06-1` only**
- Owner of the fix: **developer**

Everything else in F06 is already green and must **not** be reworked: `AC-F06-1` … `AC-F06-7`,
`AC-F06-9`, the production-build elimination (`AC-F06-5`), the DR-10 source-scan scoping, the
three QA carryover adaptations (`tests/f03` 76/76, `tests/f04` 120/120) and the fresh-clone
`B-01-12` check all PASS and are accepted.

## Defect D-01-F06-1 (major) — env-dependent F03 colocated page test

- **Spec ref:** `AC-F06-8` (`pnpm test` passes from the root); new `AC-F06-10` in the card;
  F03 colocated page contract `apps/web/src/routes/pages.test.tsx`; developer Known Gaps 1.
- **Repro** (from the repo root, deterministic 3/3 per QA):
  `env -u NODE_ENV pnpm test` and `NODE_ENV=development pnpm test`.
- **Expected:** `pnpm test` exits 0 from the repo root in every normal environment
  (`NODE_ENV` unset, `development`, `test`, `production`), and the F03 page contract keeps
  holding for all five route pages.
- **Actual:** exit 1, `Test Files 1 failed | 20 passed (21)` /
  `Tests 1 failed | 196 passed (197)`:
  `FAIL |apps/web| src/routes/pages.test.tsx > route pages > 'SettingsPage' renders exactly one <h1> and honest placeholder content`
  — `expect(screen.queryAllByRole('button')).toHaveLength(0)` received 1 element.
- **Cause (test-scope, not product):** Vitest resolves `import.meta.env.DEV` from the
  **ambient shell `NODE_ENV` at Vite config-resolution time** (the root
  `test.env: { NODE_ENV: 'test' }` is applied after that). `DEV` is therefore `true` when the
  shell has no `NODE_ENV` (or `development`) and `false` under `NODE_ENV=production`. F06
  correctly renders the dev-only stub button on Settings when `DEV === true` (`REQ-F06-3`,
  `AC-F06-1`), so the F03 assertion "no page renders a button" is a point-in-time scope guard
  that F06 legitimately invalidates — the same class as the F04/F05 test adaptations already
  handled under `DR-10`. `SettingsPage.tsx` and `LoadDemoProfileStub.tsx` are **correct and
  must not change**.

## Required fix — deterministic, env-independent, no weakening

1. **Make `apps/web/src/routes/pages.test.tsx` independent of the ambient `NODE_ENV`.** Stub
   `DEV` explicitly per case with `vi.stubEnv('DEV', true|false)` and restore with
   `vi.unstubAllEnvs()` in `afterEach` — the pattern the F06 colocated
   `apps/web/src/routes/SettingsPage.test.tsx` already uses and that QA proved env-independent
   (it passes under `NODE_ENV` unset, `development` and `production`).
2. **Keep the whole F03 contract for all five pages in both DEV branches:** exactly one `<h1>`
   with the page's heading text, exactly one paragraph matching `/later phase/`, zero links,
   zero images, zero tables.
3. **Buttons stay pinned — do not drop the guard, make it DEV-aware:**
   - `HomePage`, `PlanPage`, `ReviewsPage`, `NotFoundPage`: **zero** buttons with `DEV` true
     **and** with `DEV` false.
   - `SettingsPage`: **zero** buttons when `DEV` is false; **exactly one** button when `DEV`
     is true, whose accessible name is exactly `Load demo profile`.
   Rationale: a stray second button on Settings, or any button on any other page, must still
   fail. The existing assertion text/intent stays recognisable in the diff.
4. **Hard prohibitions** (each would be a weakened or misplaced fix and will be rejected):
   - Do not assert only `DEV === false` for Settings (the `DEV === true` branch must still
     assert exactly one button with the exact label).
   - Do not delete, skip, focus, `todo`, or loosen any existing assertion, and do not add
     `eslint-disable` / `@ts-ignore` / `any`.
   - Do not change `apps/web/src/routes/SettingsPage.tsx` or `apps/web/src/dev/**` — no
     product behaviour change is needed or wanted. If you believe one is needed, **stop and
     report to PM** (same discipline as DR-10 rule 4).
   - Do not edit the root `vitest.config.ts` (not in Allowed Files) and do not pin `DEV`
     globally — that would delete dev-mode coverage of `REQ-F06-3`.
   - No new dependency, no `source-scan.test.ts` change (no further scoping is needed; DR-10
     rule 1 still applies), no `tests/**` or `e2e/**` edit (QA-owned).
5. Optional, if you judge it useful: also assert the Settings contract once through the
   ambient value, in addition to (not instead of) the explicit-stub cases.

## Authorized files for this rework (card Allowed Files updated)

- `apps/web/src/routes/pages.test.tsx` — **newly authorized for rework 1** (the F03 colocated
  page contract; the file was the PM card omission that produced `D-01-F06-1`)
- `apps/web/src/routes/SettingsPage.test.tsx` — already allowed; only if extra DEV-matrix
  cases help
- `docs/reports/phase-01/features/F06-web-demo-profile-stub-dev-report.md` — append a rework
  round 1 section (do not rewrite the round-0 evidence)

Expected **unchanged**: `apps/web/src/routes/SettingsPage.tsx`,
`apps/web/src/dev/LoadDemoProfileStub.tsx`, `apps/web/src/dev/LoadDemoProfileStub.test.tsx`,
`apps/web/src/source-scan.test.ts`, root `vitest.config.ts`, `package.json` /
`pnpm-lock.yaml`, `tests/**`, `e2e/**`.

## Acceptance for this rework

| Id | Criterion | Verification |
|---|---|---|
| AC-F06-10 | `pnpm test` from the repo root exits 0 with `env -u NODE_ENV pnpm test`, `NODE_ENV=development pnpm test`, `NODE_ENV=test pnpm test` **and** `NODE_ENV=production pnpm test`; total test count does not drop below the F06 round-0 figure (**197**), with zero skipped/focused/todo | developer runs all four; QA re-runs all four |
| AC-F06-10b | `apps/web/src/routes/pages.test.tsx` keeps the one-`h1` / one-paragraph `/later phase/` / no-link / no-image / no-table contract for all five pages in **both** DEV branches, and pins buttons as: 0 on `HomePage`/`PlanPage`/`ReviewsPage`/`NotFoundPage` (DEV true and false), 0 on `SettingsPage` with DEV false, exactly 1 named `Load demo profile` on `SettingsPage` with DEV true | QA diff review (`git diff apps/web/src/routes/pages.test.tsx`) |
| AC-F06-8 (re-opened) | `pnpm lint` 0, `pnpm typecheck` 0 with **8** `Done` lines (`B-01-01` standing check), `pnpm test` 0, `pnpm format:check` 0, `pnpm build` 0 from the repo root | developer commands table; QA re-runs |
| Regression | QA suites stay green: `tests/f01` 71/71, `tests/f02` 38/38, `tests/f03` 76/76, `tests/f04` 120/120, `tests/f05` 89/89, `tests/f06` 52/52 | QA |

No product requirement is changed, relaxed, or added beyond the determinism requirement
`AC-F06-10`; `REQ-F06-1..REQ-F06-8` and `AC-F06-1..AC-F06-9` stay exactly as written in the
card.

## Developer report requirements for round 1

- Append a `## Rework Round 1 (D-01-F06-1)` section: what changed in `pages.test.tsx`
  (assertion by assertion), the `git diff --stat` of that file, and the four `NODE_ENV`
  command rows with the last output lines (test file/test counts and exit codes).
- State explicitly that no product file changed (`git status` / `git diff --stat` for
  `apps/web/src/dev/**`, `apps/web/src/routes/SettingsPage.tsx`,
  `apps/web/src/source-scan.test.ts`, root `vitest.config.ts` — expected empty).
- Confirm no assertion was deleted, skipped, focused, or loosened and that the test count did
  not shrink.

## Next after rework

QA re-verifies F06 (`D-01-F06-1` closure + full regression + fresh suite runs in all four
`NODE_ENV` environments) and re-writes the F06 test report for round 1; PM then writes the
F06 gate. Rework loop stays at **1** unless the fix fails, in which case loop 2 starts (max 3,
then blocked + owner escalation).
