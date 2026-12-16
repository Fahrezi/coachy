# F06 Gate

- Result: **ACCEPT**
- Rework loop: **1** (of max 3) — accepted after rework 1
- Evidence checked: dev report (`features/F06-web-demo-profile-stub-dev-report.md`, round 0 +
  `## Rework Round 1 (D-01-F06-1)`), QA test report
  (`features/F06-web-demo-profile-stub-test-report.md`, re-verified for rework round 1, verdict
  **PASS**), QA command results, diff audit and four-environment matrix cited there
- Open defects: **none** (`D-01-F06-1` major **closed**, 0 blocker, 0 minor)
- Next: **F07 — `test:e2e` placeholder + README setup commands**

## Gate History

| Round | QA verdict | Defects | Gate result | Rework loop |
|---|---|---|---|---|
| 0 | **FAIL** | 1 major `D-01-F06-1`, 0 blocker, 0 minor | **SEND BACK** | 1 |
| 1 (rework 1) | **PASS** | 0 open (1 major closed, 0 blocker, 0 minor) | **ACCEPT** | 1 |

## Gate Basis (rework loop 1)

Per `docs/workflow/WORKFLOW.md` §2d, a QA verdict of `PASS` with no blocker/major is accepted.
QA round 1 reports **PASS**, `D-01-F06-1` **closed** and independently verified, **0 open
defects** (0 blocker, 0 major, 0 minor). PM re-read the dev report's rework-1 section and the
QA report's re-verification section (diff audit, non-vacuity proof, mtime audit); the evidence
is command- and diff-backed, so F06 is accepted at rework loop **1** (not incremented again).

No acceptance criterion, threshold, tolerance, guardrail, or test was weakened anywhere in the
feature, and the fix itself **strengthened** the guard it touched (buttons assertion made
DEV-aware and run in two branches; 5 → 10 cases; test count 197 → 202).

| Criterion | Round 1 result | Evidence |
|---|---|---|
| AC-F06-1 dev-only mount, exact label | PASS | `tests/f06/component.test.mjs` probe (esbuild `DEV=true`) + colocated `SettingsPage.test.tsx` / `pages.test.tsx`; 1 button, exact label, no confirmation before click |
| AC-F06-2 marker write + exact confirmation | PASS | probe: keys `['coach.dev.demoProfileStub']` = `'1'`, `setItem` only, confirmation text exact and once |
| AC-F06-3 double click idempotent | PASS | probe: key stays `'1'`, one confirmation, button still rendered once |
| AC-F06-4 DEV false renders nothing | PASS | probe `DEV=false` + `SettingsPage.test.tsx` + `pages.test.tsx` (DEV=false): 0 buttons, no label/confirmation, storage untouched |
| AC-F06-5 production build elimination | PASS | `pnpm build` exit 0 + grep over all 9 `dist` files (exit 1, no matches for `Load demo profile` / `coach.dev.demoProfileStub` / `LoadDemoProfileStub` / `Demo profile stub loaded`) + `tests/f06/build.test.mjs` 5/5 |
| AC-F06-6 no `console.*`, no `fetch` | PASS | console/fetch/XHR spies empty across direct, Settings, preloaded-marker, throwing-`setItem` and other-route scenarios |
| AC-F06-7 Settings `h1` / nav unchanged | PASS | probe initial/after-1/after-2 + `pages.test.tsx` both DEV branches; stub inside `<main>`, after the placeholder |
| AC-F06-8 root commands | **PASS** (was FAIL at round 0) | `pnpm lint` 0, `pnpm typecheck` 0 with **8** `Done` (`B-01-01`), `pnpm test` 0 in **all four** `NODE_ENV` environments, `pnpm format:check` 0, `pnpm build` 0 |
| AC-F06-9 reference confinement | PASS | QA independent production scan: refs = `apps/web/src/dev/LoadDemoProfileStub.tsx` + `apps/web/src/routes/SettingsPage.tsx` only |
| AC-F06-10 (added at rework 1) | PASS | `env -u NODE_ENV pnpm test`, `NODE_ENV=development pnpm test`, `NODE_ENV=test pnpm test`, `NODE_ENV=production pnpm test` → exit 0, `Test Files 21 passed (21)`, `Tests 202 passed (202)` (×2 runs each), zero skipped/todo/only |
| AC-F06-10b (added at rework 1) | PASS | `git diff apps/web/src/routes/pages.test.tsx` audit: 5 pages × 2 DEV branches = 10 cases, zero-button assertion kept for the 4 non-Settings pages in both branches and Settings `DEV=false`, Settings `DEV=true` pins exactly 1 button with textContent/accessible name `Load demo profile` |
| REQ-F06-5 privacy / no network / no fake data | PASS | single `setItem` marker, no reads/removes/clear/key/`JSON.parse`, no health/API/training fields |
| REQ-F06-6 375 px / below placeholder | PASS | `tests/f06/viewport.test.mjs` + probe: no fixed width > 320 px, fluid button, DOM order below placeholder |
| REQ-F06-7 removability | PASS (note 1) | production refs confined to the stub file + the two guarded Settings lines |
| REQ-F06-8 no new dependency / no API or config change | PASS | `package.json`, lockfile, workspace file, `apps/web/package.json`, `apps/api`, `packages`, `db`, configs, `index.html` byte-identical to the F05 clone |
| REQ-F06-9 env-independent page contract, no product change | PASS | `vi.stubEnv('DEV', …)` + `vi.unstubAllEnvs()`; mtime + diff audit shows no product/config file changed in round 1 |
| DR-10 source-scan scope | PASS | diff of `apps/web/src/source-scan.test.ts` is scoping-only (+53/−3) with stricter pins; 13/13; nothing deleted, skipped or lowered |

## Defect Closure — `D-01-F06-1` (major) → CLOSED

Round-0 detail (kept for the record): `pnpm test` from the root failed **1 failed / 196 passed
(197)**, deterministic 3/3, with `env -u NODE_ENV pnpm test` and
`NODE_ENV=development pnpm test` — `FAIL |apps/web| src/routes/pages.test.tsx > route pages >
'SettingsPage' renders exactly one <h1> and honest placeholder content`
(`expect(screen.queryAllByRole('button')).toHaveLength(0)` received 1 element). Cause: Vitest
resolves `import.meta.env.DEV` from the **ambient shell `NODE_ENV` at Vite config-resolution
time** (the root `test.env: { NODE_ENV: 'test' }` is applied after), so F06's correct dev-only
Settings button made the F03 point-in-time "no buttons" guard env-dependent. Root cause was a
**PM card omission** (`apps/web/src/routes/pages.test.tsx` was not in the round-0 Allowed
Files). Accepted as a real defect, not waived: `AC-F06-8` names `pnpm test` from the root and a
normal developer/QA shell has no `NODE_ENV`.

Closure verified independently by QA (and re-read by PM):

- `apps/web/src/routes/pages.test.tsx` now stubs `DEV` per case (`vi.stubEnv('DEV', dev)` first
  statement of every case, `vi.unstubAllEnvs()` in `afterEach`), so it no longer depends on the
  ambient environment; the case matrix is `PAGES × [true, false]` = **10 cases** (was 5).
- The F03 contract is retained for all five pages in **both** DEV branches: one `<h1>` with the
  page heading, one paragraph matching `/later phase/`, zero links, zero images, zero tables.
- Buttons guard **kept and made DEV-aware, not dropped**: `0` on `HomePage`/`PlanPage`/
  `ReviewsPage`/`NotFoundPage` with `DEV` true and false; `0` on Settings with `DEV` false;
  **exactly 1** button on Settings with `DEV` true, textContent and accessible name exactly
  `Load demo profile`.
- Non-vacuity proven both ways: under `NODE_ENV=production` the `DEV=true` Settings case passes
  with 1 button (a no-op stub would see 0 and fail); under `env -u NODE_ENV` the `DEV=false`
  case passes with 0 buttons (a no-op stub would render it and fail, as at round 0).
- **No product, config or dependency change in round 1**: mtime + diff audit confirms
  `SettingsPage.tsx`, `apps/web/src/dev/**`, `apps/web/src/source-scan.test.ts`,
  `vitest.config.ts`, `package.json`, `pnpm-lock.yaml` and `tests/**` unchanged in the round;
  only `apps/web/src/routes/pages.test.tsx` and the dev report changed. `SettingsPage.test.tsx`
  needed no extra cases.
- Nothing was deleted, skipped, focused, `todo`-ed or loosened (grep for
  `.only`/`.skip`/`todo`/`eslint-disable`/`@ts-ignore`/`@ts-expect-error`/`any` finds nothing
  in `pages.test.tsx`); test count grew 197 → 202.

## Regression — all suites green, root suite green in all four environments

- Root `pnpm test`: **21 files / 202 tests** with `NODE_ENV` unset, `development`, `test` **and**
  `production` (202 ≥ round-0 figure 197), zero skipped/focused/todo.
- `pnpm lint` 0, `pnpm typecheck` 0 with **8** `Done` lines (`B-01-01` standing check),
  `pnpm format:check` 0, `pnpm build` 0 (`dist/assets/index-*.css` 7.22 kB,
  `dist/assets/index-*.js` 348.14 kB, precache 7 entries / 347.71 KiB, PWA artifacts present).
- QA suites: `tests/f01` **71/71**, `tests/f02` **38/38**, `tests/f03` **76/76**,
  `tests/f04` **120/120**, `tests/f05` **89/89**, `tests/f06` **56/56** (×3 runs, deterministic).
- **New QA guard accepted**: `tests/f06/node-env-invariance.test.mjs` (+4 tests, `tests/f06`
  52 → 56) runs `vitest run --reporter=verbose apps/web/src/routes/pages.test.tsx` under all
  four `NODE_ENV` values and pins exit 0 / 10 passed / both SettingsPage DEV branches present.
  QA proved it fails against the round-0 file (9/10 under `unset`/`development`), so it is
  non-vacuous. This is why the F06 QA suite figure is **56/56**, not the 52/52 quoted in the
  rework instruction's regression row — same suite plus the new guard, no existing assertion
  changed or removed.

## QA Carryover Adaptations — PM confirmation (DR-10, written; recorded at round 0, unchanged)

PM confirms the three QA-owned F03/F04 carryover adaptations listed in the F06 test report as
**scoping-only, no weakening** (same class as the F02 adaptation, `B-01-07` and `B-01-08`):

1. `tests/f03/package-contract.test.mjs` — "`apps/web/src/dev` must not exist" became "`src/dev`
   and `LoadDemoProfileStub.tsx` must exist", plus the directory-content scope regex
   `^LoadDemoProfileStub(?:\.test)?\.tsx$`. Unexpected files in `src/dev` still fail.
2. `tests/f03/source-guards.test.mjs` — the `localStorage` ban skips **only**
   `apps/web/src/dev/LoadDemoProfileStub.tsx`; a new DR-10 pinning test asserts one call site in
   that file, `setItem` only, exact key/value, no bracket access; the
   `sessionStorage`/`indexedDB`/`document.cookie` bans stay in force everywhere including the
   stub file.
3. `tests/f04/source-guards.test.mjs` — the same one-file exemption plus the same DR-10 pin
   test.

No assertion was deleted, skipped, focused or loosened; each adaptation added a stricter pin
(`tests/f03` 75 → **76/76**, `tests/f04` 119 → **120/120**), `tests/f05` stayed 89/89, and
`tests/f03/build.test.mjs` needed no change (the F06 strings remain forbidden in `dist`, which
is exactly `REQ-F06-3` / `AC-F06-5`). Recorded as **DR-12 A** in `docs/reports/decisions.md`.

## Backlog `B-01-12` — CLOSED (round 0)

QA ran a fresh `git clone` at committed HEAD `25db9e9` (F05) and matched every expected number:
`pnpm install --frozen-lockfile` 0, `pnpm lint` 0, `pnpm typecheck` 0 with **8** `Done`,
`pnpm test` **19 files / 177 tests** (and `env -u NODE_ENV pnpm test` also 19/177, proving
`D-01-F06-1` is introduced by F06's DEV-true Settings button), `pnpm format:check` 0,
`pnpm build` 0 with `dist/manifest.webmanifest` + `dist/sw.js` + `dist/registerSW.js` +
`dist/icons/icon-{192,512}.png`, `tests/f01` 71/71, `tests/f02` 38/38, `tests/f03` 75/75,
`tests/f04` 119/119, `tests/f05` 89/89. HEAD was unchanged in rework 1, so the closure stands.
**F05 does not reopen.**

## Records at This Gate

- **`B-01-16`** (F06 uncommitted) stays **open** until the orchestrator commits F06. The commit
  is now **authorized** (`phase-01: dev-only demo profile stub [F06]`); expected fresh-clone
  numbers after the commit are updated to the rework-1 figures: `pnpm test` **21 files / 202
  tests** with `NODE_ENV` unset **and** `NODE_ENV=production`, `tests/f06` **56/56**. Must be
  closed before the phase-01 gate.
- **`B-01-15`** (Vitest `DEV` follows the ambient `NODE_ENV`) stays open as an observation and a
  **standing gate check**, now widened to the four-environment matrix (`NODE_ENV` unset,
  `development`, `test`, `production`) — the fix landed in rework 1 and the guard
  `tests/f06/node-env-invariance.test.mjs` pins it.
- **`B-01-10`** updated with the F06 build figures (CSS 7.22 kB, JS 348.14 kB, precache
  347.71 KiB) — observation only, no F06 action.
- **DR-12** unchanged in substance; rule 5 (gate check) noted as the four-environment matrix.
- No new defect, no escalation, no change to any requirement or acceptance criterion other than
  the already-recorded `REQ-F06-9` / `AC-F06-10` added at rework 1.

## Notes / Accepted Assumptions (from QA, accepted)

1. **REQ-F06-7 removability vs test references** — production references are confined to the
   stub file and the two guarded `SettingsPage.tsx` lines; colocated/QA test references are
   expressly in scope. Removing the production feature stays two edits.
2. **Static import + `import.meta.env.DEV` guard accepted** — REQ-F06-4's dynamic-import
   fallback was conditional on leakage into `dist`; build + grep show none.
3. **F06 evidence is working-tree evidence** until the orchestrator commits (`B-01-16`); the
   fresh-clone re-check after the commit is the remaining verification step, not a reopening of
   this gate.
4. No `OWNER_APPROVED.md` exists for Phase 01. Phase 01 stays `in_progress` until the owner
   approves at the phase gate.
5. F06 is accepted at rework loop **1 of 3**; no further rework is required. F07 must not start
   before this gate — it may now be delegated.
