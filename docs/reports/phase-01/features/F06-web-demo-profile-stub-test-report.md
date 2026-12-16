# F06 Test Report

## Scope
F06 — Dev-only "Load demo profile" stub (DR-01; REQ-F06-1..REQ-F06-9, AC-F06-1..AC-F06-10).
This report was **re-verified for rework round 1** (`D-01-F06-1`, the NODE_ENV-dependent F03
colocated page contract). Round-0 evidence is kept below and the re-verification result is in
`## Rework Round 1 Re-Verification`, `## Acceptance Evidence`, `## Commands Run` and
`## Verdict`.

## Environment
- clean clone: yes for the committed HEAD (fresh `git clone` at `25db9e9`, F05) — recorded at
  round 0 as the `B-01-12` closure; HEAD is **unchanged** (`git log --oneline -1` →
  `25db9e9 phase-01: PWA manifest, icons, service worker, offline shell [F05]`), so that
  closure stands. F06 itself (round 0 + rework 1) is uncommitted, so all F06 evidence is
  working-tree evidence.
- branch/commit: `phase-01-scaffold`, HEAD `25db9e9` + uncommitted F06 working tree.
- runtime: Node v22.19.0, pnpm 10.18.0, macOS (Wed Dec 16 2026); ambient shell
  `NODE_ENV=production`; the root suite was run with `NODE_ENV` **unset**, `development`,
  `test` and `production` (rework-1 requirement `AC-F06-10`).
- QA-owned tests: `tests/f06/{helpers.mjs,probe/entry.mjs,probe/scenarios.tsx,component.test.mjs,source-guards.test.mjs,viewport.test.mjs,build.test.mjs,root-commands.test.mjs,node-env-invariance.test.mjs}`
  — **56 tests**, deterministic 3/3 runs (round 0: 52 tests; **+4 in rework round 1** for
  `AC-F06-10`, see `## Rework Round 1 Re-Verification`).
- Independence note (unchanged from round 0): all `tests/f06` files were written from the
  feature card and ACs before reading the dev report or the implementation; the rework-1
  guard was written from `REQ-F06-9` / `AC-F06-10` before re-reading the diff's effect.

## Rework Round 1 Re-Verification (D-01-F06-1)

### 1. Independent diff audit — `apps/web/src/routes/pages.test.tsx`
`git diff --stat -- apps/web/src/routes/pages.test.tsx`:
`1 file changed, 20 insertions(+), 5 deletions(-)` (matches the developer's report). The full
`git diff` was read line by line:

| Area | Committed (F03) file | Rework-1 file | Verdict |
|---|---|---|---|
| imports | `afterEach, describe, expect, it` | adds `vi` (for `stubEnv`/`unstubAllEnvs`) | OK |
| case matrix | `it.each(PAGES)` → 5 cases | `it.each(PAGES.flatMap((page) => DEV_BRANCHES.map((dev) => ({ ...page, dev }))))` with `DEV_BRANCHES = [true, false]`; title gains `(DEV=$dev)` → **10 cases** | expanded, not reduced |
| env determinism | relied on ambient `import.meta.env.DEV` | `vi.stubEnv('DEV', dev)` is the first statement of every case; `afterEach` adds `vi.unstubAllEnvs()` after `cleanup()` | genuine (behaviourally proven, §2) |
| one-`h1` contract | `getAllByRole('heading', { level: 1 })` `toStrictEqual([heading])` | **unchanged** | retained |
| paragraph contract | `getAllByRole('paragraph')` length 1 + `toMatch(/later phase/)` | **unchanged** | retained |
| no link / img / table | 3 assertions | **unchanged** | retained |
| buttons guard | `expect(screen.queryAllByRole('button')).toHaveLength(0)` | the **same assertion kept verbatim** in the `else` branch (all four non-Settings pages in *both* DEV branches + `SettingsPage` with `DEV=false`); new `SettingsPage && dev` branch asserts `getAllByRole('button')` length `1`, `buttons[0].textContent === 'Load demo profile'`, and `getByRole('button', { name: 'Load demo profile' })` is that same node | strengthened, not dropped |

No assertion was deleted, skipped, focused, marked `todo`, or loosened. `grep` over
`apps/web/src` for `\.only\(|\.skip\(|\btodo\s*\(|eslint-disable|@ts-ignore|@ts-expect-error|\bany\b`
returns only unrelated hits (`purpose: 'any'` in the PWA manifest config/tests and an F04
test title "on any outcome") — nothing in `pages.test.tsx`. Test count rose 197 → **202**
(10 cases in `pages.test.tsx`, previously 5).

### 2. Genuineness / non-vacuity proof (bidirectional)
The assertions are live and actually controlled by `DEV`, not by the ambient environment:

- `NODE_ENV=production` (ambient `import.meta.env.DEV === false`, the round-0 green state):
  the `SettingsPage` **DEV=true** case passes with **exactly one** button whose text is
  exactly `Load demo profile` and whose accessible name resolves uniquely. If
  `vi.stubEnv('DEV', true)` were a no-op, that case would see 0 buttons and fail.
- `env -u NODE_ENV` (ambient `import.meta.env.DEV === true` — this is exactly the round-0
  196/197 failure mode, deterministic 3/3): the `SettingsPage` **DEV=false** case passes
  with **zero** buttons. If `vi.stubEnv('DEV', false)` were a no-op, the stub would render
  and that case would fail (as it did at round 0).
- All four environments produce the identical 202/202 result, so both directions are proven
  (§4 evidence). Verbose run lists both `'SettingsPage' … (DEV=true)` and
  `'SettingsPage' … (DEV=false)` as passing.
- Independent of Vitest's `vi.stubEnv`, the QA probe (`tests/f06/probe`, esbuild
  `import.meta.env` define) renders the real `SettingsPage` with `DEV=true` (button present)
  and `DEV=false` (no button) — `component.test.mjs`, 52/52 → 56/56 pass.

### 3. No product / config / QA-test change in round 1
Round-1 window = files modified after 02:40 (rework ran ~02:42). `find … -newermt '2026-12-16 02:40'`
outside `node_modules`/`dist`/`.wrangler`:
`apps/web/src/routes/pages.test.tsx`, `docs/reports/phase-01/features/F06-web-demo-profile-stub-dev-report.md`,
`…-stub.md` (PM card: `REQ-F06-9`, `AC-F06-10`, Allowed Files), `docs/reports/status.md`,
`memory-bank/{activeContext,progress}.md`. **No product file changed.**

| Path | mtime | Diff vs HEAD | Round-1 change? |
|---|---|---|---|
| `apps/web/src/routes/pages.test.tsx` | 02:42:13 | +20 / −5 | yes (the authorized fix) |
| `apps/web/src/routes/SettingsPage.tsx` | 02:08:10 | +3 (round 0) | no |
| `apps/web/src/dev/LoadDemoProfileStub.tsx` | 02:08:10 | untracked (round 0) | no |
| `apps/web/src/source-scan.test.ts` | 02:09:18 | +53 / −3 (round 0) | no |
| `apps/web/src/routes/SettingsPage.test.tsx` | 02:07:31 | untracked (round 0) | no |
| `vitest.config.ts` | Dec 15 23:37:25 | clean | **no** (global `DEV` pin was forbidden) |
| `package.json`, `pnpm-lock.yaml`, `apps/web/package.json` | 18:57 / 01:13 | clean | no (no new dependency) |
| `tests/f03/*`, `tests/f04/*` | 02:26 | round-0 DR-12 adaptations | no |

The developer's claim "only `pages.test.tsx` (plus the dev report) was edited in round 1" is
confirmed by mtimes and by `git diff --stat`.

### 4. New QA guard added in this re-verification
`tests/f06/node-env-invariance.test.mjs` — **+4 tests** (`tests/f06` 52 → **56**), ~6 s. It
runs `pnpm exec vitest run --reporter=verbose apps/web/src/routes/pages.test.tsx` with
`NODE_ENV` unset / `development` / `test` / `production` and asserts, per environment:
exit 0 · `Test Files 1 passed (1)` · `Tests 10 passed (10)` · exactly 10 `✓` markers · no
`↓`/`skipped`/`todo`/`×` · both `'SettingsPage' … (DEV=true)` and `(DEV=false)` cases are
present. Sensitivity: against the round-0 file this guard fails for the `unset` and
`development` environments, because that file deterministically reported 9/10 there (round-0
evidence, 3/3). It is cheap, deterministic, offline, and does not write to the repo.

## Acceptance Evidence (final, after rework round 1)
| Criterion | Test or command | Result | Evidence |
|---|---|---|---|
| AC-F06-1 — DEV true renders button `Load demo profile`, no confirmation before click | `node --test tests/f06/*.test.mjs` (`component.test.mjs`, direct + `MemoryRouter` `/settings` with esbuild-stubbed `DEV=true`); `pnpm test` `SettingsPage.test.tsx` + `pages.test.tsx` (DEV=true) | PASS | 1 button, exact label; normalized initial component text is exactly the label; no confirmation in Settings before click; zero storage/network/console; `pages.test.tsx` DEV=true Settings asserts exactly 1 button named `Load demo profile` |
| AC-F06-2 — click sets `localStorage['coach.dev.demoProfileStub'] = '1'` and shows exact text | `component.test.mjs` click assertions (direct + Settings) | PASS | snapshot keys `['coach.dev.demoProfileStub']`, value `'1'`, length 1; storage calls exactly `localStorage.setItem:coach.dev.demoProfileStub`; confirmation text exact and occurs once |
| AC-F06-3 — second click keeps `'1'` and one confirmation | `component.test.mjs` double-click (direct + Settings) | PASS | one key still `'1'`; confirmation occurrence count stays 1; button still rendered once |
| AC-F06-4 — DEV false renders no button, no marker, no confirmation | `component.test.mjs` `prodProbe` (esbuild `DEV=false`); `pnpm test` `SettingsPage.test.tsx` DEV=false; `pages.test.tsx` Settings DEV=false | PASS | 0 buttons, no label/confirmation in DOM, snapshot keys `[]`, zero storage/network/console; Settings h1/nav intact |
| AC-F06-5 — production build contains neither `Load demo profile` nor `coach.dev.demoProfileStub` | `pnpm build` (dist removed first) + grep over all 9 `dist` files + `tests/f06/build.test.mjs` | PASS | build exit 0; `grep -r -a -n -E 'Load demo profile\|coach\.dev\.demoProfileStub\|LoadDemoProfileStub\|Demo profile stub loaded' apps/web/dist` → exit 1 (no matches); build.test 5/5 |
| AC-F06-6 — render + click produce no `console.*`, no `fetch` | `component.test.mjs` console/fetch/XHR spies across direct/Settings/preloaded/failure/routes | PASS | every `consoleCalls`, `networkCalls`, `problems` array empty |
| AC-F06-7 — Settings keeps `<h1>Settings</h1>`, one `h1`, nav/active unchanged | `component.test.mjs` initial/after-first/after-second; other routes; `pages.test.tsx` both DEV branches | PASS | `h1 === ['Settings']`, `headingCount === 1`, one `<main>`, 4 nav links `Home/Plan/Reviews/Settings`, only `Settings` `aria-current="page"`, nav outside `<main>`; stub inside `<main>` after placeholder (`/later phase/i`); `/plan`,`/reviews`,`/nope` render no stub |
| AC-F06-8 — `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` pass from root | root commands (see `## Commands Run`) | **PASS** (was FAIL at round 0) | lint exit 0; typecheck exit 0 with **8** `Done` lines; `pnpm test` exit 0 in **all four** `NODE_ENV` environments (21 files / **202** tests each); `format:check` exit 0; `build` exit 0 |
| AC-F06-9 — only stub + guarded import reference stub | `source-guards.test.mjs` independent production scan + `pnpm test` `source-scan.test.ts` (13/13) | PASS | production non-test refs to `LoadDemoProfileStub` = `[apps/web/src/dev/LoadDemoProfileStub.tsx, apps/web/src/routes/SettingsPage.tsx]`; stub strings only in the stub file; no refs in `App`, other pages, `api`, `pwa`, `apps/api`, `packages`, `db` |
| AC-F06-10 — `pnpm test` exits 0 with `NODE_ENV` unset / development / test / production, count ≥ 197, nothing skipped/focused/todo | `env -u NODE_ENV pnpm test`, `NODE_ENV=development pnpm test`, `NODE_ENV=test pnpm test`, `NODE_ENV=production pnpm test`; guard `tests/f06/node-env-invariance.test.mjs` | **PASS** | four runs: exit 0, `Test Files 21 passed (21)`, `Tests 202 passed (202)`, no skipped/todo/only markers (grep hits 0). 202 ≥ 197 (round-0 figure) and 202 = 197 + 5 new `pages.test.tsx` DEV-branch cases |
| AC-F06-10b — `pages.test.tsx` keeps the F03 contract for all five pages in both DEV branches and pins buttons DEV-aware | `git diff apps/web/src/routes/pages.test.tsx` audit (§1) + verbose run showing 10 passing cases | **PASS** | 5 pages × 2 DEV branches = 10 cases; zero-button assertion kept for the 4 non-Settings pages in both branches and Settings DEV=false; Settings DEV=true asserts exactly 1 button, textContent `Load demo profile`, accessible name resolves to the same node |
| REQ-F06-9 — env-independent page contract, no product change | diff audit (§1, §3), four env runs, mtime/diff evidence | **PASS** | `vi.stubEnv('DEV', …)` + `vi.unstubAllEnvs()`; `SettingsPage.tsx`, `apps/web/src/dev/**`, `vitest.config.ts` untouched in round 1 |
| REQ-F06-5 privacy/no network/fake data | probe spies + static guards | PASS | only `setItem` with a single key; no reads/removes/clear/key/`JSON.parse`; no health/API/training fields; no `/api/`/`health`/`fetch` in the component; no dangerous elements/handlers |
| REQ-F06-6 375 px / below placeholder | `viewport.test.mjs` + `component.test.mjs` | PASS | no fixed width > 320 px in stub/Settings/all web source; rendered stub button fluid, no inline width; DOM order below placeholder |
| REQ-F06-7 removability | `source-guards.test.mjs` + scope diff | PASS (note 1) | production refs confined to the stub file + the two guarded Settings lines; test references are colocated tests / QA suite / source scan |
| REQ-F06-8 no new dependency / no server or API change | `source-guards.test.mjs` + diff vs F05 clone | PASS | `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `apps/web/package.json`, `apps/api`, `packages`, `db`, configs, `index.html` byte-identical to the F05 clone; apps/web runtime deps still `react/react-dom/react-router-dom/zod`; apps/api deps still `hono` |
| DR-10 source-scan scope | independent scan + `source-scan.test.ts` diff vs F05 clone + `pnpm test` | PASS | `localStorage` only in the stub; `setItem` only, exact key/value `'1'`; `sessionStorage`/`indexedDB`/`document.cookie` absent everywhere (including the stub); diff is scoping-only with added pins; `source-scan.test.ts` 13/13 |

## Extra Checks
- **security/XSS:** no `dangerouslySetInnerHTML`, `innerHTML`, `outerHTML`, `document.write`, `insertAdjacentHTML`, `eval`, `new Function`, explicit `any`, `@ts-ignore`/`eslint-disable` in F06 production files (re-checked via `grep` this round); probe found zero `script/iframe/object/embed/img` elements and zero inline handler attributes across direct, Settings DEV true/false and other routes. The stub accepts no user-controlled input; all rendered strings are static.
- **failure modes:** a throwing `localStorage.setItem` (quota/privacy mode) is caught: no dispatch error, no unhandled rejection/window error, no console, no raw sentinel/quota/error text in the DOM, button/page remains rendered; the test asserts the failing `setItem` was actually attempted. Pre-existing marker `'1'` renders no confirmation before click, never reads storage, and click stays idempotent.
- **boundaries / invalid input:** repeated clicks idempotent; marker key/value exact; storage never read or parsed (probe method spies + static pinning). No input fields, so invalid/oversized input is N/A.
- **offline / 375 px:** zero network calls in all F06 scenarios; no fixed widths above 320 px in source or the rendered button; F03 viewport regression passes inside `tests/f03` 76/76.
- **privacy invariants:** single marker key/value only; no profile/training/health/plan records; no health API import; no server/API change; production bundle residue-free.
- **regression (final, after the new QA guard):** `tests/f01` **71/71**, `tests/f02` **38/38**, `tests/f03` **76/76**, `tests/f04` **120/120**, `tests/f05` **89/89**, `tests/f06` **56/56**; root lint/typecheck/format/build pass.
- **determinism:** `node --test tests/f06/*.test.mjs` → 56/56 on 3/3 runs (~11 s each). Four-env `pnpm test` matrix run twice (pre- and post-guard): 202/202 both times, identical output. No flaky or retried tests; no `sleep`.
- **no weakened guard:** re-read `tests/f06/*.mjs` assertions relevant to `AC-F06-1`..`AC-F06-10b`; nothing changed except the new file.

## Commands Run (rework round 1 re-verification, all from repo root)
| Command | Result | Last output lines |
|---|---|---|
| `env -u NODE_ENV pnpm test` (×2) | **PASS**, exit 0 | `Test Files  21 passed (21)` / `Tests  202 passed (202)` / `Duration  3.19s` |
| `NODE_ENV=development pnpm test` (×2) | **PASS**, exit 0 | `Test Files  21 passed (21)` / `Tests  202 passed (202)` / `Duration  2.88s` |
| `NODE_ENV=test pnpm test` (×2) | **PASS**, exit 0 | `Test Files  21 passed (21)` / `Tests  202 passed (202)` / `Duration  2.97s` |
| `NODE_ENV=production pnpm test` (×2) | **PASS**, exit 0 | `Test Files  21 passed (21)` / `Tests  202 passed (202)` / `Duration  2.89s` |
| `pnpm exec vitest run --reporter=verbose apps/web/src/routes/pages.test.tsx` (`env -u NODE_ENV` and `NODE_ENV=production`) | PASS, exit 0 | 10 `✓` lines: each page `(DEV=true)` and `(DEV=false)`; `Test Files  1 passed (1)` / `Tests  10 passed (10)` |
| `node --test tests/f06/*.test.mjs` (×3, exact command) | PASS 3/3 | `# tests 56 # pass 56 # fail 0 # skipped 0` (~11 s per run) |
| `pnpm lint` | PASS (exit 0) | `> eslint .` — no findings |
| `pnpm typecheck` | PASS (exit 0), 8 `Done` lines | `packages/coach-engine typecheck: Done` … `packages/storage typecheck: Done`; `grep -c 'typecheck: Done'` → `8` |
| `pnpm format:check` | PASS (exit 0) | `All matched files use Prettier code style!` |
| `pnpm build` (`dist` removed first) | PASS (exit 0) | `dist/assets/index-By-q5NCC.css 7.22 kB` / `dist/assets/index-CT6Zp-1k.js 348.14 kB` / `✓ built in 1.02s` / `precache  7 entries (347.71 KiB)` / `Done` |
| `grep -r -a -n -E 'Load demo profile\|coach\.dev\.demoProfileStub\|LoadDemoProfileStub\|Demo profile stub loaded' apps/web/dist` | PASS (no matches) | `grep_exit=1`; 9 dist files scanned (HTML, JS, CSS, SW, Workbox, manifest, registerSW, 2 icons) |
| `node --test --test-concurrency=1 tests/fXX/*.test.mjs` (f01..f06) | PASS | f01 71/71, f02 38/38, f03 76/76, f04 120/120, f05 89/89, f06 56/56 |
| `git diff --stat`, `git diff -- apps/web/src/routes/pages.test.tsx`, `stat -f '%Sm %N' …` | audit evidence | see `## Rework Round 1 Re-Verification` |

Round-0 logs retained for the defect record: `f06-nodeenv-unset-run{1,2,3}.log` (196/197),
`f06-test-dev.log` (196/197), `f06-test-prod.log` (197/197); rework-1 logs:
`f06-r1-test-nodeenv-{unset,development,test,production}.log`, `f06-r1-pages-verbose-{unset,prod}.log`,
`f06-r1-suite-full-run{1,2,3}.log`, `f06-r1-final-reg-f0{1..6}.log`, `f06-r1-build.log`,
`f06-r1-lint.log`, `f06-r1-typecheck.log`, `f06-r1-format.log`.

## Defects
| Id | Severity | Status | Spec ref | Closure evidence |
|---|---|---|---|---|
| D-01-F06-1 | major | **CLOSED** (rework 1) | AC-F06-8 / AC-F06-10 / REQ-F06-9; F03 colocated page contract | **Was:** `pnpm test` from the root failed 1/197 with `NODE_ENV` unset or `development` (`env -u NODE_ENV pnpm test` 3/3 deterministic), because `apps/web/src/routes/pages.test.tsx` asserted zero buttons on `SettingsPage` while F06 correctly renders the dev-only stub when `import.meta.env.DEV === true`. **Fix verified independently:** the file now stubs `DEV` per case (`vi.stubEnv('DEV', dev)` + `vi.unstubAllEnvs()`), runs 5 pages × 2 DEV branches = 10 cases, keeps every F03 contract assertion, and keeps the zero-button guard for the four non-Settings pages in both branches and for Settings with `DEV=false` while pinning exactly one `Load demo profile` button for Settings with `DEV=true`. **Re-run results:** `env -u NODE_ENV pnpm test`, `NODE_ENV=development pnpm test`, `NODE_ENV=test pnpm test`, `NODE_ENV=production pnpm test` → all exit 0, 21 files / **202** tests (≥ 197), zero skipped/focused/todo; verbose run shows both SettingsPage DEV branches passing; new QA guard `tests/f06/node-env-invariance.test.mjs` 4/4. No product/config change in round 1 (mtime + diff audit). |

Defect counts after rework round 1: **0 open** (1 major closed, 0 blocker, 0 minor).

## Notes / Accepted Assumptions (not defects)
1. **REQ-F06-7 removability vs test references.** Production references are confined to the stub file and `SettingsPage.tsx` (static import line + guarded mount line, two lines in one file). Colocated `LoadDemoProfileStub.test.tsx`, `SettingsPage.test.tsx`, `source-scan.test.ts` and QA `tests/f06` also mention the stub/its path, but they are test files expressly in the card's Scope In / Allowed Files or QA scope; removing the production feature remains deleting the component file plus the guarded Settings lines. Accepted as the intended reading of "no other file references it".
2. **Static import + `import.meta.env.DEV` guard accepted.** REQ-F06-4's dynamic-import fallback is conditional on leakage into `dist`; Vite/Rollup eliminated the module completely (build test + grep), so the guarded static mount is fine and dev-mode inclusion is proven by the `DEV=true` jsdom probe.
3. **DR-10 diff reviewed (round 0, re-confirmed unchanged in round 1).** Diff of `apps/web/src/source-scan.test.ts` vs the F05 clone is scoping-only (+53/−3): one path-existence line added; the single tree-wide storage assertion replaced by a one-file exemption plus stricter pinning (single `localStorage` reference, single `.setItem` with exact key/value, no read/remove/clear, non-localStorage bans retained, AC-F06-9 reference confinement). No assertion deleted, skipped, focused or loosened; 13/13 passes.
4. **F06 uncommitted.** All F06 evidence (round 0 and rework 1) is working-tree evidence; the fresh clone validates committed HEAD (F05) and `B-01-12` only. Orchestrator commit of F06 is still required before the Phase 1 gate.
5. **CSS +0.28 kB** from the stub's Tailwind classes (still fluid); JS unchanged at 348.14 kB; related to backlog `B-01-10`, no F06 action.
6. **`tests/f06` count is now 56 (was 52 at round 0).** The +4 tests are the QA-added `node-env-invariance.test.mjs` guard for `AC-F06-10`; no existing QA assertion was changed or removed. The rework instruction's regression row cites 52/52 — the 56/56 result is the same suite plus the new guard.
7. **`B-01-15` observation stands.** `import.meta.env.DEV` in Vitest resolves from the ambient shell `NODE_ENV` at Vite config-resolution time, so dev-only UI makes colocated tests env-dependent. The four-environment `pnpm test` matrix (and the new guard) is the standing check from F06 on.

## Fresh Clone at Committed HEAD (F05) — B-01-12 Closure (recorded at round 0)
- Clone: read-only local `git clone` to scratch (no commit/push/rebase/deploy/secret command); clone HEAD verified `25db9e9 phase-01: PWA manifest, icons, service worker, offline shell [F05]`. HEAD has not moved since (`git log --oneline -1` re-checked in rework 1), so this section is unchanged; it was not re-run in rework 1.
- Clone verified pre-F06: `apps/web/src/dev`, `tests/f06`, the F06 dev report absent; `apps/web/src/routes/SettingsPage.tsx` has no stub; committed F03 guard `existsSync(src/dev) === false` present.
- Results inside the clone: `pnpm install --frozen-lockfile` exit 0; `pnpm lint` exit 0; `pnpm typecheck` exit 0 with **8** `Done`; `pnpm test` **19 files / 177 tests** (and `env -u NODE_ENV pnpm test` also 19/177, proving `D-01-F06-1` was introduced by F06's DEV-true Settings button); `pnpm format:check` exit 0; `pnpm build` exit 0 with `manifest.webmanifest`, `sw.js`, `registerSW.js`, `workbox-abeb32eb.js`, `icons/icon-{192,512}.png`; `tests/f01` 71/71, `tests/f02` 38/38, `tests/f03` 75/75, `tests/f04` 119/119, `tests/f05` 89/89.
- Every number matched the `B-01-12` expected gate numbers. **B-01-12 CLOSED.**

## Verdict
**PASS** — `D-01-F06-1` (major) is **closed** and independently verified: `pages.test.tsx` is
now genuinely DEV-stubbed and env-independent, the F03 page contract is retained for all five
pages in both DEV branches (buttons guard made DEV-aware, not dropped), no assertion was
weakened, and no product/config file changed in round 1. `pnpm test` exits 0 from the root in
all four environments (`NODE_ENV` unset, `development`, `test`, `production`) with 21 files /
202 tests (≥ 197), zero skipped/focused/todo; `pnpm lint`, `pnpm typecheck` (8 `Done`),
`pnpm format:check` and `pnpm build` exit 0; production `dist/**` contains none of the stub
strings; `tests/f01..f06` regression is green (71/38/76/120/89/56). Open defects: **0**
(1 major closed, 0 blocker, 0 minor). QA added 4 guard tests (`tests/f06` 52 → 56) pinning the
four-environment page-contract invariance.
