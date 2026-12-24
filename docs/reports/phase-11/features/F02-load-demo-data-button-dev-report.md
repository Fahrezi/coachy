# F02 — "Load demo data" button — dev report

**Status:** implemented; F02 production code and colocated tests green. Every required command is green
except `pnpm lint` and `pnpm format:check`, which fail **only** on QA-owned
`tests/phase-11/f02-load-demo-data/**` files (outside F02 Allowed Files; `tests/**` untouched). No
manifest, tsconfig, lockfile, schema, config, rule or dependency change. No git, no deploy, no secret.

## Files changed (F02 Allowed Files only)

- New `apps/web/src/demoData/loadDemoData.ts` — exports exactly `loadDemoData(services)` and
  `hasExistingData(services)`.
- New `apps/web/src/demoData/LoadDemoDataButton.tsx` — default export
  `LoadDemoDataButton(props: { services?: AppServices | null })`.
- New `apps/web/src/demoData/loadDemoData.test.ts` (16 tests) and
  `apps/web/src/demoData/LoadDemoDataButton.test.tsx` (13 tests).
- `apps/web/src/routes/SettingsPage.tsx` — exactly **one import line**
  (`import LoadDemoDataButton from '../demoData/LoadDemoDataButton';`) and **one JSX line**
  (`<LoadDemoDataButton services={resolved} />`, after the AI section, before the DEV-gated F06 stub).
- `apps/web/src/routes/SettingsPage.test.tsx` — +5 additive tests (Demo data section).
- `apps/web/src/ui/translation.ts` — 8 additive `settings.demoData*` keys (no new group, no existing
  key changed).
- `apps/web/src/ui/translation.test.ts` — +1 additive test.
- This dev report.

## Implementation notes / assumptions

- **Loader (REQ-F02-4).** `startDate` = the Monday of the local date of `services.now()` in
  `services.timeZone` (`toLocalDate` + `mondayOfWeek` from the `@coach/shared` barrel) minus 84 days,
  shifted with pure integer civil-date arithmetic (no `Date`, no clock, host-TZ independent).
  `generateDemoData({ seed: DEMO_SEED, startDate, weeks: 12 })`; every record is written through
  `services.adapter.write` only, in `COLLECTION_NAMES` order: `profile` (fitness profile **and** the
  goal — the app reads both from the `profile` collection), `plans`, `activities`, `laps`, `strength`,
  `settings`, `runReviews`, `strengthReviews`, `followUps`, `weeklyReviews`. 228 writes for the fixed
  dataset (2 + 1 + 20 + 62 + 36 + 1 + 22 + 36 + 36 + 12). Nothing to `advice`, `adjustments`, `drafts`
  or `syncQueue`; no `delete`/`import`/`export` call. Ids and record timestamps are the generator's, so
  a repeat load upserts the same ids (no duplicates).
- **Lap rows.** F01's `DemoData.laps` are `ActivityLap[]` with no record envelope
  (`{ index, distanceM, durationS, avgHr }`), while `StorageAdapter.write` requires a `SyncableRecord`
  envelope. The loader lifts each lap into `{ id: '<activityId>-lap-<index>', schemaVersion/createdAt/
  updatedAt from the parent activity, deletedAt: null, activityId, index, distanceM, durationS, avgHr }`
  — deterministic, clock-free, idempotent. QA's F02 acceptance was updated in parallel to accept this
  shape.
- **Guard (REQ-F02-5).** `hasExistingData` checks the **ten written collections only**
  (`adapter.list(collection, { limit: 1 })`), so an advice-only store loads directly. **Card note:** the
  card's "Required Test Coverage" bullet "a store with only `advice` → confirm path" contradicts
  REQ-F02-5 ("the collections it writes") and QA's `f02-loader`/`f02-button` acceptance; implemented per
  REQ-F02-5 + QA. PM may want to correct that bullet.
- **Component (REQ-F02-1/2/5/6/8/9).** `<section>` with `<h2>` "Demo data", the honest intro, and a
  native `<button type="button">` "Load demo data" (`min-h-11 w-full sm:w-auto`, `dark:` classes, no
  theme toggle). First click asks `hasExistingData`: empty store writes at once; non-empty store only
  reveals the confirmation (`role="alert"` message, "Load anyway" + "Cancel") and writes on the second
  click; nothing is ever deleted. `role="status"` reports progress (`Loading…` from the existing
  `states.loading` via `LoadingLine`) while busy and the counts after success
  (`demoDataStatus` template with `{weeks}`, `{activities}`, `{runReviews}`, `{strengthSessions}`); any
  read/write/generator failure shows the one fixed `demoDataError` line (`role="alert"`), no raw text,
  no console. Buttons disabled while busy; a second click while busy starts no second load; late
  results after unmount are ignored. No `import.meta.env` gate. Services come from the prop, else the
  provider, else `getBrowserAppServices()` in an effect (DR-110 A). The prop is widened to
  `AppServices | null` (the `IcsDownloadButton`/Settings pattern) so `SettingsPage` can mount it
  unconditionally on one JSX line while its own services resolve.
- **Translation (REQ-F02-9).** Exactly 8 additive keys in `settings`: `demoDataHeading` ("Demo data"),
  `demoDataIntro`, `demoDataButton` ("Load demo data"), `demoDataConfirm`, `demoDataConfirmButton`
  ("Load anyway"), `demoDataCancel` ("Cancel"), `demoDataStatus` (counts template), `demoDataError`
  ("Demo data was not loaded. Try again."). Settings keys 46 → 54; the 17 top-level groups unchanged.
- **Production bundle (REQ-F02-2).** `apps/web/dist/assets/index-*.js` contains "Load demo data" and the
  fixed error string, and no "Load demo profile" (F06 stub stays DEV-gated). PWA precache 8 entries /
  1325.06 KiB (1301.46 KiB at F01).

## Removal — 4 steps (REQ-F02-3)

1. Delete `apps/web/src/demoData/` (both production modules and both colocated tests).
2. Delete the import line `import LoadDemoDataButton from '../demoData/LoadDemoDataButton';` in
   `apps/web/src/routes/SettingsPage.tsx`.
3. Delete the JSX line `<LoadDemoDataButton services={resolved} />` in `SettingsPage.tsx`.
4. Delete the 8 `demoData*` keys from the `settings` group in `apps/web/src/ui/translation.ts` (and the
   two additive tests naming them: the demo-data test in `translation.test.ts` and the Demo data
   describe in `SettingsPage.test.tsx`).

No other production module references the directory (QA `f02-source-pins` AC-F02-3 green).

## Commands run

| Command | Result |
|---|---|
| `pnpm install --frozen-lockfile` | PASS — lockfile up to date, already up to date |
| `pnpm lint` | **FAIL** — 7 errors, all in QA-owned `tests/phase-11/f02-load-demo-data/**` (below). `eslint` on every F02 file: exit 0 |
| `pnpm typecheck` | PASS — **8 `Done`** (`apps/api`, `apps/web`, `packages/{agent,coach-engine,fitness,planner,shared,storage}`) |
| `pnpm test` (NODE_ENV unset) | PASS — **177 files / 3080 tests** (F01: 175 / 3045; +2 files, +35 tests) |
| `NODE_ENV=production pnpm test` | PASS — **177 files / 3080 tests** (two earlier attempts hit vitest-worker RPC timeouts under host load avg ≈ 25; all tests passed, clean retry) |
| `pnpm format:check` | **FAIL** — only 7 QA-owned `tests/phase-11/f02-load-demo-data/**` files; every F02 file passes `prettier --check` |
| `pnpm build` | PASS — web `✓ built in 2.54s`, PWA precache 8 entries / 1325.06 KiB, existing chunk-size warning only |

## QA-owned notes (not edited by F02)

- QA's F02 Vitest acceptance: **33/33 pass** (`f02-loader` 11, `f02-button` 15, `f02-settings-section`
  4, `f02-translation` 3) with `tests/phase-11/vitest.config.ts`.
- QA's F02 `node --test` pins: **10/12 pass**; 2 red assertions are QA-side defects:
  1. `tests/phase-11/f02-load-demo-data/f02-source-pins.test.mjs:376` — expects `\bLoadDemoDataButton\b`
     exactly 2× in `SettingsPage.tsx`. The contracted default import line itself holds the token twice
     (identifier + `'../demoData/LoadDemoDataButton'` specifier) plus the JSX line = 3; unsatisfiable
     together with the same pin's import-path contract
     (`^\.\./demoData\/LoadDemoDataButton(?:\.tsx)?$`). Count identifier occurrences or expect 3.
  2. `tests/phase-11/f02-load-demo-data/f02-translation-pins.test.mjs:154` — compares source-order
     `topLevelGroups()` (`nav, common, states, settings, calendar, …`) with the alphabetically sorted
     `EXISTING_GROUPS`; `translation.ts` group order is untouched by F02. Sort one side.
- QA lint errors (7): `f02-button.acceptance.test.tsx:431` unused `container`; `f02-fixtures.ts:353`
  unused `_blob`; `f02-translation-pins.test.mjs:115,121,123,130,141` `no-regex-spaces`.
- QA formatting: the 7 `tests/phase-11/f02-load-demo-data/**` files are not Prettier-formatted.
- Pre-authorized cross-phase pins that move (DR-133 C / DR-135; QA-only, exact/additive):
  - `tests/phase-05/f01-dexie-local-adapter/f01-source-scan.test.mjs`,
    `tests/phase-05/f02-review-tables-migrations-persist/f02-source-scan.test.mjs`,
    `tests/phase-05/f03-file-export-import/f03-source-scan.test.mjs`: `storageImporters` **20 → 23**
    (+ `apps/web/src/demoData/loadDemoData.ts`, `loadDemoData.test.ts`,
    `LoadDemoDataButton.test.tsx`); the `LocalAdapter|createLocalAdapter` allowlist unchanged.
  - `tests/phase-10/f02-ics-download-ui/f02-source-pins.test.mjs`: `TOP_LEVEL_DIRECTORIES`
    **+ `demoData`**.
  - `tests/phase-10/f02-ics-download-ui/f02-pages.acceptance.test.ts:197`: `/settings` h2 list
    **7 → 8**, `"Demo data"` appended after `"AI coach"`.
  - Green unedited: `tests/phase-09/f01-app-foundation/f01-source-pins.test.mjs` (12/12),
    `f01-ui-primitives`/`f01-settings`/`f01-routes-nav` (40/40),
    `tests/phase-10/f02-ics-download-ui/f02-wiring-pins.test.mjs` (7/7),
    `f02-a11y-offline`/`f02-button`/`f02-export`/`f02-download` (34/34).
- `tests/f06/**`, `tests/f03/**`, `tests/f04/**`, `tests/f07/**`, `tests/f02/**`, manifests and the
  lockfile untouched.
