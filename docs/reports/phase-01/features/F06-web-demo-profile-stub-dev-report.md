# F06 Developer Report

## Task
F06 — Dev-only "Load demo profile" stub (DR-01; REQ-F06-1 … REQ-F06-8, AC-F06-1 … AC-F06-9).

## Files Changed
All inside the F06 card's Allowed Files. Nothing else in the repo was touched.

New:
- `apps/web/src/dev/LoadDemoProfileStub.tsx` — default-exports
  `LoadDemoProfileStub(): ReactElement`. Renders one `<button type="button">` with the exact label
  `Load demo profile`; on click writes `localStorage.setItem('coach.dev.demoProfileStub', '1')`
  and, after a successful write, renders the exact text
  `Demo profile stub loaded — placeholder only, no training data` once (`role="status"`).
  Repeated clicks are idempotent (state boolean, same key/value, one text node). A throwing
  `localStorage.setItem` is caught: no crash, no raw error text, no confirmation shown. No
  `fetch`/XHR, no `console.*`, no storage read/remove/clear/parse, no dynamic HTML, no user
  input, fluid Tailwind classes only (no fixed width, no inline style).
- `apps/web/src/dev/LoadDemoProfileStub.test.tsx` — 10 colocated unit tests.
- `apps/web/src/routes/SettingsPage.test.tsx` — 7 colocated tests (mount, DEV true/false,
  click, nav/h1 regression, order below placeholder, no console/fetch).
- `docs/reports/phase-01/features/F06-web-demo-profile-stub-dev-report.md` — this report.

Modified:
- `apps/web/src/routes/SettingsPage.tsx` — added the static import and the guarded mount
  `{import.meta.env.DEV ? <LoadDemoProfileStub /> : null}` below the Settings placeholder
  paragraph. `<h1>Settings</h1>` and placeholder text unchanged. Production build eliminates
  the component and its strings (verified on `dist/**`, so REQ-F06-4's dynamic-import fallback
  was not needed).
- `apps/web/src/source-scan.test.ts` — DR-10 scoping only (PM pre-authorized in the card):
  - Scans now require `./dev/LoadDemoProfileStub.tsx` in the tree.
  - The browser-storage test now applies the full ban to every non-test file except
    `./dev/LoadDemoProfileStub.tsx`; the exempt file is still checked against
    `sessionStorage|indexedDB|document.cookie`.
  - Added pinning assertions: the stub is the only `localStorage` call site in `apps/web/src`,
    there is exactly one `localStorage` reference and one `.setItem(` call, the call matches
    `localStorage.setItem('coach.dev.demoProfileStub', '1')`, there are no other keys/reads/
    `getItem`/`removeItem`/`clear`, and only the stub module and `SettingsPage.tsx` reference
    `LoadDemoProfileStub` (AC-F06-9).
  - No existing assertion was deleted, skipped, focused or loosened (`git diff`: +53 / -3,
    the 3 removed lines are the replaced storage-test body).

Not touched: `apps/web/src/routes/pages.test.tsx` (not in Allowed Files — see Known Gaps 1),
`apps/web/src/App.tsx`, `apps/web/src/components/**`, `apps/web/src/api/**`,
`apps/web/src/pwa/**`, `apps/web/package.json`, `pnpm-lock.yaml`, root scripts/config,
`tests/**`, PM docs, memory-bank, `.openidea/`, `.commandcode/`, specs, `.env`.
`git status` also shows `.commandcode/taste/taste.md` modified and `.openidea/` untracked —
both were already in that state before F06 started; I did not touch them. Read-only git
commands only (`status`, `diff`); no commit, push, rebase, deploy or secret command was run.

## How To Run
```sh
pnpm install
pnpm lint
pnpm typecheck
pnpm test
pnpm format:check
pnpm build
# optional artifact check (AC-F06-5):
grep -r -a -n -E 'Load demo profile|coach\.dev\.demoProfileStub' apps/web/dist || echo 'NO MATCHES'
# optional dev check: pnpm dev:web → open /settings (button visible only in dev server)
# owner-only deploy, never run by agents: pnpm deploy:web
```

## Tests Added
Total: 21 test files / 197 tests pass (F05 baseline: 19 files / 177 tests). New in F06:
2 files / 17 tests, plus 3 added assertions in `source-scan.test.ts` (10 → 13 tests).

- `apps/web/src/dev/LoadDemoProfileStub.test.tsx` (10)
  - happy path: exactly one button with exact label, no confirmation/marker before click;
    click writes exact key/value `coach.dev.demoProfileStub` = `'1'`, only one key exists,
    exact confirmation text appears once; button is `type="button"`.
  - boundaries: double click keeps `'1'` and one confirmation; pre-existing `'1'` behaves the
    same (no confirmation until click, then idempotent); component never calls
    `getItem`/`removeItem`/`clear` or `JSON.parse`.
  - failure mode: `Storage.prototype.setItem` throwing `QuotaExceededError` does not throw
    from click, leaves the page/button rendered, and shows no raw error/quota/secret text.
  - security/privacy/375 px: no `fetch` and no `console.*` on render + repeated clicks; no
    script/link/img/table/`dangerouslySetInnerHTML`; no inline style and no `w-[Npx]` class
    above 320 px; only the single marker key is written.
- `apps/web/src/routes/SettingsPage.test.tsx` (7)
  - AC-F06-1: with `vi.stubEnv('DEV', true)`, `/settings` renders the stub button and no
    confirmation text before click. (Note: the ambient shell for these runs has
    `NODE_ENV=production`, so `import.meta.env.DEV` is `false` by default in Vitest here;
    tests explicitly stub `DEV`.)
  - AC-F06-2/3: click twice in Settings writes `'1'` once and shows one confirmation.
  - AC-F06-4: with `DEV` false no button, no confirmation text, no marker, no stub text in DOM.
  - AC-F06-7: both `DEV=true` and `DEV=false` keep exactly one `<h1>Settings</h1>`, the four
    nav links, `Settings` as the only `aria-current="page"` link, and `<main>`.
  - REQ-F06-6: stub button is positioned after the Settings placeholder text.
  - AC-F06-6: rendering `/settings` in dev and clicking produces no `fetch` and no `console.*`.
- `apps/web/src/source-scan.test.ts` (+3, 13 total): DR-10 storage scoping/pinning and
  AC-F06-9 reference-confinement assertions described above.

## Commands Run
Environment: Node v22.19.0, pnpm 10.18.0, macOS, branch `phase-01-scaffold` (HEAD
`25db9e9 phase-01: PWA manifest, icons, service worker, offline shell [F05]`), all commands
from the repo root. Ambient shell has `NODE_ENV=production` (relevant to Known Gaps 1).

| Command | Result | Last output lines |
|---|---|---|
| `pnpm install` | PASS (exit 0) | `Lockfile is up to date, resolution step is skipped` / `Already up to date` / `Ignored build scripts: workerd.` / `Done in 480ms using pnpm v10.18.0` (unchanged warnings; no lockfile diff, no new dependency) |
| `pnpm lint` | PASS (exit 0) | `> eslint .` — no findings |
| `pnpm typecheck` | PASS (exit 0), 8 `Done` lines | `packages/shared typecheck: Done` / `apps/web typecheck: Done` / `packages/storage typecheck: Done` (`grep -c "typecheck: Done"` → `8`) |
| `pnpm test` | PASS (exit 0) | `✓ \|apps/web\| src/dev/LoadDemoProfileStub.test.tsx (10 tests)` / `✓ \|apps/web\| src/routes/SettingsPage.test.tsx (7 tests)` / `✓ \|apps/web\| src/source-scan.test.ts (13 tests)` / `Test Files  21 passed (21)` / `Tests  197 passed (197)` / `Duration  2.74s` |
| `pnpm format:check` | PASS (exit 0) | `Checking formatting...` / `All matched files use Prettier code style!` |
| `pnpm build` | PASS (exit 0) | `dist/assets/index-By-q5NCC.css    7.22 kB │ gzip:   2.29 kB` / `dist/assets/index-CT6Zp-1k.js   348.14 kB │ gzip: 108.18 kB` / `✓ built in 1.24s` / `PWA v2.0.0` / `precache  7 entries (347.71 KiB)` / `dist/sw.js` / `dist/workbox-abeb32eb.js` / `Done` (same non-fatal `zod/v4/core` `@__PURE__` Rollup notices as F04/F05) |
| `grep -r -a -n -E 'Load demo profile\|coach\.dev\.demoProfileStub' apps/web/dist` | no matches (exit 1) | `NO MATCHES (exit 1)` — verified over all 9 dist files (HTML, JS, CSS, SW, Workbox, manifest, registerSW, icons) |
| `grep -r -a -n 'Demo profile stub loaded' apps/web/dist` | no matches (exit 1) | `NO MATCHES (exit 1)` |
| `grep -r -a -l 'LoadDemoProfileStub' apps/web/dist` | no matches (exit 1) | `no LoadDemoProfileStub symbol in dist` |
| `env -u NODE_ENV pnpm test` | 1 failure (196/197) | `FAIL \|apps/web\| src/routes/pages.test.tsx > route pages > 'SettingsPage' renders exactly one <h1> and honest placeholder content` / `expected [ Array(1) ] to have a length of +0 but got 1` (F03 `queryAllByRole('button')` guard; see Known Gaps 1) |

### Build artifact inspection (AC-F06-5)
`find apps/web/dist -type f | sort` →
`assets/index-By-q5NCC.css`, `assets/index-CT6Zp-1k.js`, `icons/icon-192.png`,
`icons/icon-512.png`, `index.html`, `manifest.webmanifest`, `registerSW.js`, `sw.js`,
`workbox-abeb32eb.js`.

- Static import + `import.meta.env.DEV` guard is fully eliminated by the production build:
  neither `Load demo profile` nor `coach.dev.demoProfileStub` nor the confirmation text nor
  the `LoadDemoProfileStub` symbol appears anywhere in `dist/**`. REQ-F06-4's guarded dynamic
  import fallback was therefore not needed.
- CSS grew 6.94 kB → 7.22 kB (new Tailwind classes for the button/status line); JS is
  348.13 kB → 348.14 kB (no stub code). Precache is 7 entries / 347.71 KiB (was 347.43 KiB).
- Native `localStorage` in production bundle: no stub access code reached the bundle; the
  only source file with a marker write is `src/dev/LoadDemoProfileStub.tsx`.

### QA suites after F06 (read-only runs, for QA triage)
- `node --test --test-concurrency=1 tests/f03/*.test.mjs` → **73/75**; failures are the two
  F03 point-in-time scope guards that F06 legitimately invalidates (details in Known Gaps 2).
- `node --test --test-concurrency=1 tests/f04/*.test.mjs` → **118/119**; failure is the F04
  source guard banning `localStorage` in all production source (Known Gaps 2).
- `node --test --test-concurrency=1 tests/f05/*.test.mjs` → **89/89**.
- `tests/f03` build guard (`built assets must not contain "Load demo profile" /
  "coach.dev.demoProfileStub"`) passes and now validates the F06 production-elimination half.

### Acceptance criteria status (self-check; QA owns verification)
| Id | Criterion | Status | Evidence |
|---|---|---|---|
| AC-F06-1 | DEV true: Settings renders button `Load demo profile`, no confirmation before click | PASS | `SettingsPage.test.tsx` with `vi.stubEnv('DEV', true)`; `LoadDemoProfileStub.test.tsx` |
| AC-F06-2 | Click sets `localStorage['coach.dev.demoProfileStub'] = '1'` and shows exact text | PASS | both colocated test files |
| AC-F06-3 | Double click keeps `'1'` and confirmation shown once | PASS | both colocated test files |
| AC-F06-4 | DEV false: no button, no marker, no confirmation text | PASS | `SettingsPage.test.tsx` (`vi.stubEnv('DEV', false)`) |
| AC-F06-5 | Production dist has neither forbidden string | PASS | `pnpm build` + grep over all `dist/**` (no matches) |
| AC-F06-6 | Render + click: no `console.*`, no `fetch` | PASS | console/fetch spies in both colocated tests |
| AC-F06-7 | Settings keeps `<h1>Settings</h1>`, one h1, nav/active state unchanged | PASS | `SettingsPage.test.tsx` (DEV true/false) |
| AC-F06-8 | `pnpm lint`, `typecheck`, `test`, `build` pass from root | PASS (see Known Gaps 1 env note) | Commands Run |
| AC-F06-9 | Only stub module + guarded Settings reference the stub | PASS | `source-scan.test.ts` AC-F06-9 assertion; `SettingsPage.tsx` diff |
| REQ-F06-1..8 | contract, dev-only mount, no network/console/fake data, 375 px, removable, no deps | PASS | Files Changed + Tests Added + Commands Run |

## Assumptions
1. **Failure behaviour on `localStorage.setItem` throwing.** The card requires catching the
   error and showing no raw error text, but does not name an error string. The component only
   shows the confirmation text after a successful write; on failure it catches silently (no
   crash, no misleading "loaded" text, no raw error). Storage access itself is inside the try
   block, so a throwing `localStorage` getter is also caught.
2. **Static import suffices.** REQ-F06-4 only requires the guarded dynamic import if the
   static form leaks strings into `dist`. Vite/Rollup eliminate the unused module here, so
   the simple static import + `{import.meta.env.DEV ? <LoadDemoProfileStub /> : null}` guard
   is used; QA's synchronous DEV-true render tests work without Suspense/lazy.
3. **Only localStorage is exempted in the source scan (DR-10).** `sessionStorage`,
   `indexedDB`, `document.cookie`, `console.*`, network APIs, HTML-injection sinks, external
   origins and >320 px fixed widths remain banned everywhere, including the stub file.
4. **`SettingsPage.tsx` references the stub on two lines** (static `import` plus the guarded
   JSX mount) because a guarded static import is two lines. Removability is still two edits:
   delete the component file and the import+guarded-mount lines; no other file references it.
5. **No new dependency / config / lockfile change** — the feature is plain React +
   `localStorage`, no zod/input parsing needed (no external input).

## Known Gaps
1. **`apps/web/src/routes/pages.test.tsx` (F03 colocated test, not in Allowed Files) fails
   when Vitest sees `DEV === true`.** Its F03 scope guard asserts
   `queryAllByRole('button')` has length 0 for every page, including `SettingsPage`. With an
   ambient `NODE_ENV=production` (this session's shell), Vite resolves
   `import.meta.env.DEV = false` in Vitest and the suite is **197/197** (`pnpm test` above).
   With `NODE_ENV` unset (a normal developer/QA shell), `import.meta.env.DEV = true` in
   Vitest and that single F03 assertion fails (`expected [ Array(1) ] to have a length of +0
   but got 1`) — `env -u NODE_ENV pnpm test` → 196/197. This is a point-in-time test-scope
   issue (same class as the F04/F05 test adaptations), not a behaviour defect: F06 requires
   the button to render when `DEV` is true, and `pages.test.tsx` is not in the F06 Allowed
   Files, so I did not edit it. PM/QA action: adapt that one F03 assertion for
   `SettingsPage` (e.g. DEV-false scoping or excluding the dev stub button) or pin the test
   env so `DEV` is deterministic; this must be closed before the Phase 1 gate.
2. **`tests/f03` 73/75 and `tests/f04` 118/119 are red by design in the F06 working tree**
   (QA-owned; I cannot edit them), same class as the F05 adaptations:
   - `tests/f03/package-contract.test.mjs`: `apps/web/src/dev` must not exist (the F03 scope
     guard F06 supersedes).
   - `tests/f03/source-guards.test.mjs`: `localStorage` banned in every production source
     file; needs the same one-file scoping DR-10 authorized for the colocated scan.
   - `tests/f04/source-guards.test.mjs`: `localStorage` banned in every production source
     file; needs the same one-file scoping.
   - `tests/f05` stays 89/89; `tests/f03` build guard already asserts the F06 strings are
     absent from `dist` and passes.
3. **CSS size +0.28 kB** from new Tailwind utility classes in the stub (button/status layout,
   still fluid/no fixed width); JS size essentially unchanged. Note related to backlog
   `B-01-10`; no action in F06.
4. **Ambient `NODE_ENV=production` in this session**: `pnpm test` and `NODE_ENV=production
   pnpm test` are effectively the same run (DEV false by default, DEV true stubs exercise
   the stub). QA should also run the suite with `NODE_ENV` unset once Known Gaps 1 is
   resolved.
5. **F06 is uncommitted at report time** — all evidence above is working-tree evidence (same
   class as `B-01-02`/`B-01-11`/`B-01-12`). Expected fresh-clone numbers after orchestrator
   commit: `pnpm install --frozen-lockfile` 0, `pnpm lint` 0, `pnpm typecheck` 8 `Done`,
   `pnpm test` 21 files / 197 tests (with the Known Gaps 1 env caveat), `pnpm format:check`
   0, `pnpm build` 0.

## Safety-Critical Code To Review
- **Dev-only storage boundary (flagged for QA).** `apps/web/src/dev/LoadDemoProfileStub.tsx`
  contains the only `localStorage` reference in `apps/web/src`: one
  `localStorage.setItem('coach.dev.demoProfileStub', '1')` inside a `try/catch`, no
  `getItem`/`removeItem`/`clear`/`key`, no other key, no `JSON.parse`, no profile/training/
  health/plan records. `SettingsPage.tsx` renders it only under `import.meta.env.DEV`.
  Adversarial checks for QA: (a) production `dist/**` contains neither `Load demo profile`
  nor `coach.dev.demoProfileStub` (already verified by grep over all 9 dist files and by the
  existing F03 build guard); (b) `DEV=false` render leaves storage untouched; (c) throwing
  `setItem` does not crash or leak error text; (d) help/static analysis confirms
  `sessionStorage`/`indexedDB`/`document.cookie` still appear nowhere in `apps/web/src`.
- **AC-F06-9 reference confinement.** `source-scan.test.ts` pins that only
  `./dev/LoadDemoProfileStub.tsx` and `./routes/SettingsPage.tsx` reference
  `LoadDemoProfileStub`; removal is deleting the component file and the guarded Settings
  lines.
- **DR-10 scan diff review.** `apps/web/src/source-scan.test.ts` diff is scoping-only
  (+53/-3): the only removed assertion body is the tree-wide storage scan replaced by a
  one-file exception; added pinning assertions are stricter (single `localStorage` reference,
  single `.setItem` call with exact key/value, no reads/removals, non-localStorage APIs still
  banned, no other file may reference the stub). No assertion was deleted, skipped, focused or
  loosened; QA should verify the diff at the F06 gate.
- **No network, no console, no HTML injection, no secrets, no new dependency.** The stub
  imports only React `useState`/types; the production build carries no stub code; there is no
  fetch/XHR/console/external origin/`dangerouslySetInnerHTML`; no API/server/config change.

## Rework Round 1 (D-01-F06-1)

Authorized files touched in this round:
- `apps/web/src/routes/pages.test.tsx` — the only product-adjacent file changed (test only).
- `apps/web/src/routes/SettingsPage.test.tsx` — **not changed** (its existing DEV-matrix cases
  already passed under all four `NODE_ENV` environments; no extra cases needed).
- `docs/reports/phase-01/features/F06-web-demo-profile-stub-dev-report.md` — this appended
  section (round-0 content above untouched).

`git diff --stat -- apps/web/src/routes/pages.test.tsx`:
```
 apps/web/src/routes/pages.test.tsx | 25 ++++++++++++++++++++-----
 1 file changed, 20 insertions(+), 5 deletions(-)
```

### What changed in `pages.test.tsx` (assertion by assertion)
1. **Import**: added `vi` to the `vitest` imports (for `vi.stubEnv` / `vi.unstubAllEnvs`).
2. **Case matrix**: added `const DEV_BRANCHES = [true, false] as const;` and expanded the
   `it.each(PAGES)` table to `PAGES.flatMap((page) => DEV_BRANCHES.map((dev) => ({ ...page, dev })))`
   — every page runs once with `DEV=true` and once with `DEV=false` (5 → 10 cases).
   Test title kept recognisable: `'$name renders exactly one <h1> and honest placeholder content (DEV=$dev)'`.
3. **Per-case env stub**: first line of each case is `vi.stubEnv('DEV', dev);`, and the
   `afterEach` now calls `vi.unstubAllEnvs()` after `cleanup()` — so the test no longer depends
   on the ambient `NODE_ENV`-derived `import.meta.env.DEV` (rework instruction items 1).
4. **Unchanged contract assertions, now run in both DEV branches**:
   - exactly one `<h1>` with the page's heading text (`toStrictEqual([heading])`);
   - exactly one `role="paragraph"` whose text matches `/later phase/`;
   - zero links, zero images, zero tables.
5. **Buttons guard made DEV-aware, not dropped** (rework instruction item 3):
   - `HomePage`, `PlanPage`, `ReviewsPage`, `NotFoundPage`: `queryAllByRole('button')` length 0
     with `DEV=true` **and** `DEV=false`.
   - `SettingsPage` with `DEV=false`: `queryAllByRole('button')` length 0.
   - `SettingsPage` with `DEV=true`: `getAllByRole('button')` length **exactly 1**, the button's
     `textContent` is exactly `Load demo profile`, and `getByRole('button', { name: 'Load demo profile' })`
     resolves to that same single button (accessible name pinned).
   - The same `expect(screen.queryAllByRole('button')).toHaveLength(0)` assertion remains in the
     `else` branch (all four non-Settings pages in both branches + Settings with DEV false).

No assertion was deleted, skipped, focused, marked `todo`, or loosened; no `eslint-disable`,
`@ts-ignore` or `any` was introduced. Test count grew 197 → 202 (5 `it.each` cases → 10), so
nothing was lost.

### No product change confirmed
No product file was modified in this round. `git status --short` / `git diff --stat` for the
expected-unchanged paths:
```
$ git status --short apps/web/src/dev apps/web/src/routes/SettingsPage.tsx apps/web/src/source-scan.test.ts vitest.config.ts apps/web/src/routes/SettingsPage.test.tsx
 M apps/web/src/routes/SettingsPage.tsx      # pre-existing F06 round-0 change, untouched in round 1
 M apps/web/src/source-scan.test.ts          # pre-existing F06 round-0 change, untouched in round 1
?? apps/web/src/dev/                         # pre-existing F06 round-0 files, untouched in round 1
?? apps/web/src/routes/SettingsPage.test.tsx # pre-existing F06 round-0 file, untouched in round 1
```
`vitest.config.ts`, `package.json`, `pnpm-lock.yaml`, `tests/**`, `e2e/**` show no round-1
change (`git diff --stat` for those paths is empty); their only differences vs HEAD are the
accepted round-0 / QA changes from the F06 gate. `SettingsPage.tsx` diff stays at +3 (round-0
guarded import + mount), `source-scan.test.ts` stays at +53/-3 (round-0 DR-10 scoping).

### Commands run (round 1, all from repo root)
| Command | Result | Last output lines |
|---|---|---|
| `env -u NODE_ENV pnpm test` | PASS (exit 0) | `Test Files  21 passed (21)` / `Tests  202 passed (202)` / `Duration  3.40s` |
| `NODE_ENV=development pnpm test` | PASS (exit 0) | `Test Files  21 passed (21)` / `Tests  202 passed (202)` / `Duration  3.09s` |
| `NODE_ENV=test pnpm test` | PASS (exit 0) | `Test Files  21 passed (21)` / `Tests  202 passed (202)` / `Duration  2.89s` |
| `NODE_ENV=production pnpm test` | PASS (exit 0) | `Test Files  21 passed (21)` / `Tests  202 passed (202)` / `Duration  2.98s` |
| `pnpm lint` | PASS (exit 0) | `> eslint .` — no findings |
| `pnpm typecheck` | PASS (exit 0), 8 `Done` lines | `apps/web typecheck: Done` / `packages/storage typecheck: Done`; `grep -c 'typecheck: Done'` → `8` |
| `pnpm format:check` | PASS (exit 0) | `Checking formatting...` / `All matched files use Prettier code style!` |
| `pnpm build` | PASS (exit 0) | `apps/web build: ✓ built in 1.00s` / `precache  7 entries (347.71 KiB)` / `dist/sw.js` / `dist/workbox-abeb32eb.js` / `apps/web build: Done` |

All four `NODE_ENV` runs report `202 passed (202)` with no skipped/focused/todo tests, i.e. the
count did not shrink below the round-0 figure of 197. `D-01-F06-1` repro commands
(`env -u NODE_ENV pnpm test`, `NODE_ENV=development pnpm test`) now exit 0.

### Gap status
- Known Gap 1 (`pages.test.tsx` DEV-dependent failure): **closed** in the working tree — the
  file is now DEV-stubbed and env-independent per `REQ-F06-9` / `AC-F06-10`.
- Known Gaps 2–5 unchanged (QA-owned `tests/f03`/`tests/f04` adaptations, CSS note, ambient-env
  note now moot for the suite, uncommitted working tree).
- No product behaviour change, no new dependency, no config change, no `tests/**`/`e2e/**` edit.
