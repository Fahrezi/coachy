# F02 — "Load demo data" button — QA test report

**Verdict: PASS for F02** — 0 production defects. All F02 acceptance tests, F02 node guards, the
pre-authorized pins, affected cross-phase suites and root gates are green. One older cross-phase
`node --test` assertion (`tests/f06/component.test.mjs`, heading count 3 → 4) is red from the new
Demo data `<h2>` and is **outside** the DR-133 C / DR-135 pre-authorization (`tests/f06/**` is never
pre-authorized): QA did **not** edit it and reports it for PM ruling (see Findings). One known
pre-existing `SettingsPage` timing flake (`B-09-13`) appeared once on the first production-mode
root run and did not reproduce.

QA touched only QA-owned tests and this report: no production file, config, manifest, lockfile or
PM doc; no `.openidea`/taste edit; no git/deploy/secret write.

## QA-owned changes made

### 1. Dev-flagged QA guard defects (QA-owned, fixed)

| File / assertion | Before → after | Why |
|---|---|---|
| `tests/phase-11/f02-load-demo-data/f02-source-pins.test.mjs` (`LoadDemoDataButton` token count in `SettingsPage.tsx`) | expected **2 → 3**; message now names the import identifier, the import path and JSX | The contracted import line holds the token twice (`import LoadDemoDataButton from '../demoData/LoadDemoDataButton'`) + one JSX occurrence = 3; the exact import-path and one-JSX-line assertions are unchanged and still enforced |
| `tests/phase-11/f02-load-demo-data/f02-translation-pins.test.mjs` (top-level group pin) | `assert.deepEqual([...groups].sort(), EXISTING_GROUPS)` → `assert.deepEqual([...groups].sort(), [...EXISTING_GROUPS].sort())` **plus** `groups.length === 17` | Sorts both sides explicitly (source order is `nav, common, states, settings, …`; `EXISTING_GROUPS` is alphabetical); the group list still must be exactly the same 17 and no `demoData` group |

### 2. QA lint + formatting (QA-owned)

- `f02-button.acceptance.test.tsx:431`: removed the unused `container` destructure
  (`const { container } = renderDemoButton(...)` → `renderDemoButton(...)`).
- `f02-fixtures.ts:353`: unused `_blob` parameter removed (`async import(_blob)` → `async import()`).
- `f02-translation-pins.test.mjs`: five `no-regex-spaces` errors fixed — regex literal runs of
  spaces changed to counted quantifiers (`/^  …/` → `/^ {2}…/`, `/^    …/` → `/^ {4}…/`, including
  the `valueSlice` key/next-key patterns). No pattern meaning changed.
- `prettier --write` applied to `tests/phase-11/f02-load-demo-data/**` (7 files reformatted; all 8
  files in the directory pass `prettier --check`).
- Guard-bite controls unchanged and still green.

### 3. Pre-authorized cross-phase pins (DR-133 C / DR-135; QA-only, exact/additive)

| File | Assertion | Before → after |
|---|---|---|
| `tests/phase-05/f01-dexie-local-adapter/f01-source-scan.test.mjs` | exact `storageImporters` array | **20 → 23**: adds `apps/web/src/demoData/LoadDemoDataButton.test.tsx`, `apps/web/src/demoData/loadDemoData.test.ts`, `apps/web/src/demoData/loadDemoData.ts` (sorted after `dashboard/records.ts`, before `import/activityStore.test.ts`); `LocalAdapter|createLocalAdapter` allowlist unchanged |
| `tests/phase-05/f02-review-tables-migrations-persist/f02-source-scan.test.mjs` | exact `storageImporters` array | **20 → 23**, same three entries, same position; stub allowlist unchanged |
| `tests/phase-05/f03-file-export-import/f03-source-scan.test.mjs` | exact `storageImporters` array | **20 → 23**, same three entries, same position; FileExport tokens stay forbidden |
| `tests/phase-10/f02-ics-download-ui/f02-source-pins.test.mjs` | `TOP_LEVEL_DIRECTORIES` array | **16 → 17**: adds `'demoData'` between `'dashboard'` and `'dev'`; test title now "adds calendar and demoData as the only top-level source directories"; `deepEqual(directories, [...TOP_LEVEL_DIRECTORIES].sort())` unchanged |
| `tests/phase-10/f02-ics-download-ui/f02-pages.acceptance.test.ts:206` | `/settings` `<h2>` list | **7 → 8**: appends `SETTINGS_TEXT.demoDataHeading` ("Demo data") after `SETTINGS_TEXT.aiHeading`; all other heading/control assertions unchanged |

Pin diff excerpt (all three phase-05 scans identical):

```diff
       'apps/web/src/dashboard/fixtures.ts',
       'apps/web/src/dashboard/records.ts',
+      'apps/web/src/demoData/LoadDemoDataButton.test.tsx',
+      'apps/web/src/demoData/loadDemoData.test.ts',
+      'apps/web/src/demoData/loadDemoData.ts',
       'apps/web/src/import/activityStore.test.ts',
```

```diff
   'dashboard',
+  'demoData',
   'dev',
```

```diff
       SETTINGS_TEXT.timezoneHeading,
       SETTINGS_TEXT.aiHeading,
+      SETTINGS_TEXT.demoDataHeading,
     ]);
```

## Commands and evidence

| Command | Result |
|---|---|
| `pnpm exec eslint tests/phase-11/f02-load-demo-data/` | PASS — 0 errors |
| `pnpm exec prettier --check "tests/phase-11/f02-load-demo-data/**"` | PASS — all matched files use Prettier style |
| F02 Vitest ×2 (`pnpm vitest run --config tests/phase-11/vitest.config.ts tests/phase-11/f02-load-demo-data`) | PASS both runs — **4 files / 33 tests passed (33)** each (`f02-loader` 11, `f02-button` 15, `f02-settings-section` 4, `f02-translation` 3); cap 50 |
| F02 `node --test --test-concurrency=1 tests/phase-11/f02-load-demo-data/*.test.mjs` ×2 | PASS both runs — **12 tests / 9 suites, 12 pass, 0 fail** each (2 files: `f02-source-pins` 7, `f02-translation-pins` 5); cap 15 files |
| `node --test --test-concurrency=1` phase-05 `f01`/`f02`/`f03` source scans | before **111/114** (3 fails) → after **114 tests, 114 pass** |
| `node --test --test-concurrency=1 tests/phase-10/f02-ics-download-ui/f02-source-pins.test.mjs` | before **10/11** (1 fail) → after **11 tests, 11 pass** |
| `pnpm vitest run --config tests/phase-10/vitest.config.ts tests/phase-10/f02-ics-download-ui/f02-pages.acceptance.test.ts` | PASS — **8 tests, 8 pass** |
| Affected cross-phase node guards (41 files scanning `apps/web/src` via grep; excludes F02 own) | **614 tests, 613 pass, 1 fail** — only `tests/f06/component.test.mjs` heading count (see Findings) |
| `node --test tests/f06/build.test.mjs` / `tests/f03/build.test.mjs` | PASS — **5/5** and **9/9** |
| `pnpm install --frozen-lockfile` | PASS — "Lockfile is up to date … Already up to date" |
| `pnpm lint` | PASS — exit 0 |
| `pnpm typecheck` | PASS — **8 Done**: `apps/api`, `apps/web`, `packages/{agent,coach-engine,fitness,planner,shared,storage}` |
| `env -u NODE_ENV pnpm test` | PASS — **177 files / 3080 tests** |
| `NODE_ENV=production pnpm test` | first attempt **176 files / 3079 pass, 1 fail** (known `B-09-13` flake, below); retry PASS — **177 files / 3080 tests**; `apps/web/src/routes/SettingsPage.test.tsx` standalone under `NODE_ENV=production` 3/3 pass |
| `pnpm format:check` | PASS — "All matched files use Prettier code style!" |
| `pnpm build` | PASS — `apps/web ✓ built in 3.05s`, PWA `precache 8 entries (1325.06 KiB)`, existing chunk-size warning only |
| Production bundle check (`apps/web/dist/assets/index-*.js`) | contains `Load demo data` ×1 and `Demo data was not loaded. Try again.` ×1; **no** `Load demo profile` / `LoadDemoProfileStub` |

Phase rules: **no mutation suite, no TZ matrix, no per-feature fresh clone**.

## Findings

### Production defects

**None.** Every F02 requirement/AC is exercised green through QA acceptance (33 tests: loader
contract/ten collections/start-date derivation/idempotence/no writes to `advice`/`adjustments`/
`drafts`/`syncQueue`/guard over the ten collections/failure modes/button states/confirmation/
error line/44 px/dark/375 px/no network or storage shortcuts) and the static guards (12 tests:
contracted modules and exports, purity table, import allowlist, no DEV gate, one import + one JSX
line, removal surface, heading/native button/target/dark pins, translation 17 groups + 46 → 54
keys, guard-bite controls).

### Open red cross-phase QA pin — outside F02 pre-authorization (not edited; PM ruling needed)

| File / assertion | Failure | Cause |
|---|---|---|
| `tests/f06/component.test.mjs:442` — `Settings keeps exactly one h1 "Settings" and the seven-link nav/active state` | `facts.headingCount`: expected **3**, actual **4** ("initial: h1 + Storage + AI section headings") | The new F02 `<h2>` "Demo data" adds a fourth heading on `/settings`; the guard is a point-in-time heading count written pre-F02 |

`tests/f06/**` is explicitly **never pre-authorized** (DR-133 C, DR-135 C; F02 card says
"Not pre-authorized: `tests/f06/**` … Anything else red: QA stops and reports"). QA did not modify
it. The other F06/F03/F04/F07 guards are green unedited (`tests/f06/build` 5/5, `tests/f03/build`
9/9, all remaining affected node guards green). Recommended PM ruling: authorize a QA-only
exact/additive re-pin of the heading count **3 → 4** in the phase-end pass (or a scoped F06
exception); the stub/label/nav assertions in the same test are unchanged and pass.

### Known pre-existing flake (not a defect)

- First `NODE_ENV=production pnpm test` run: `apps/web/src/routes/SettingsPage.test.tsx >
  creates a settings record when none exists, with the schema AI default (disabled)` failed once,
  `expected 'metric' to be 'imperial'` (host load avg ≈ 60). This is the already-ruled
  pre-existing `B-09-13` `SettingsPage` write/status timing flake (same test, same message;
  PM ruling DR-117: ACCEPT AS PRE-EXISTING, non-blocking). It passed standalone under
  `NODE_ENV=production` 3/3 times, and the full production rerun was 177 files / 3080 tests green;
  `NODE_ENV` unset was green on the first run. No test was edited, skipped or tuned.

### Card note (assumption, no production defect)

- The card's Required Test Coverage bullet "a store with only `advice` → confirm path" conflicts
  with REQ-F02-5 ("the collections it writes") and AC-F02-11 (`advice` untouched). QA acceptance
  (`f02-loader`, `f02-button` `AC-F02-5`) asserts the non-destructive guard over the ten written
  collections only, so a store holding only `advice` loads directly. Dev flagged the same wording;
  PM may correct the card bullet. No production change.

## Scope / assumptions

- QA edited only `tests/phase-11/f02-load-demo-data/**`, the five pre-authorized pin files listed
  above, and this report. The F06 pin was left untouched.
- No production code, config, manifest, lockfile, PM doc (`time-log.md`, `state.md`, decisions,
  backlog), `.openidea` or `.commandcode/taste` edit; no git, deploy or secret operation.
