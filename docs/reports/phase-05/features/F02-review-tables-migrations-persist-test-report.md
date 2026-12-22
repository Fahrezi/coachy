# F02 Test Report — Review tables, v1→v2 migrations, persist helper and banner

## Scope
F02 — five review tables, ordered v1→v2 migration registry, `requestPersistentStorage` helper and
the minimal Settings banner (`docs/reports/phase-05/features/F02-review-tables-migrations-persist.md`,
AC-F02-1 … AC-F02-12, REQ-F02-1 … REQ-F02-9, DR-65/66/67/69/70).

This round covers: (1) the three QA source-scan arms the dev flagged (Known Gap 3), (2) the
`DR-69 B` pre-authorized pin updates for F01 / phase-02 / f03 / f06 / `apps/web` scans, (3) a full
independent re-run of the F02 suite plus the regression set. No production, config or PM file was
touched. No mutation testing.

## Environment
- clean clone: no (feature branch working tree, F02 changes uncommitted + QA test edits)
- branch/commit: `phase-05-local-database`, no commit (orchestrator owns commits)
- node 22.19.0, pnpm 10.18.0, macOS, no network during tests, synthetic data only

## Acceptance Evidence
| Criterion | Test or command | Result | Evidence |
|---|---|---|---|
| AC-F02-1 | QA `f02-collections` (15) + `packages/storage/src/types.test.ts` | PASS | 14 names, Phase-4 head byte-identical, `REVIEW_COLLECTION_NAMES` frozen/disjoint |
| AC-F02-2 | QA `f02-schema-v2` (15) + `schema.test.ts` | PASS | `STORAGE_SCHEMA_VERSION === 2`; v2 = 14 stores, all `'id, updatedAt, deletedAt'`; v1 unchanged (9) |
| AC-F02-3 | QA `f02-migrations-registry` (12) + `f02-migrations-guard` (4) + `f02-source-scan` | PASS | registry = exactly `['2']`; `applySchema` chains 1→2; `RangeError` naming the key for `3`, `2.5`, `1` with 0 descriptors registered. Missing-store-map branch unreachable through the public surface (`N-1`) |
| AC-F02-4 | QA `f02-upgrade` (7) | PASS | genuine raw-Dexie v1 DB (9 stores, rows in all nine + tombstones) → v2, 14 tables, all v1 rows deep-equal, five new tables empty |
| AC-F02-5 | QA `f02-upgrade-count` (4) | PASS | upgrade runs once; second open migrates nothing; fresh DB opens at v2 with 0 upgrade calls; v2 rows survive reopen |
| AC-F02-6 | QA `f02-review-crud` (73) + `f02-review-list` (43) | PASS | write/read/list/delete/onChange in all five; F01 filters, ordering, tombstone + event rules identical |
| AC-F02-7 | QA `f02-review-round-trip` (38) | PASS | nested payloads, `pain[]`, `exercises[].sets[]`, 5 000-char note, `<script>`/control chars deep-equal via `write → read` and `list`; stored as data, no sink |
| AC-F02-8 | QA `f02-persist-helper` (19) | PASS | `true`→granted; `false`/`undefined`→denied; non-boolean never granted; missing manager/`persist`/throw/rejection→unavailable; never throws, never logs, no fetch/XHR, `this` bound |
| AC-F02-9 | QA `f02-persist-banner` (24, node probe over the real page + route tree) | PASS | denied (false **and** undefined) → exactly one `role="status"` `<p>` with the byte-exact text inside `<main>` on `/settings`; granted/unavailable/no-storage/throw/reject/non-function/unknown → nothing; 1 call on mount, still 1 after two re-renders with an unstable manager identity; no console/network/storage/user data |
| AC-F02-10 | QA banner route scenarios + `apps/web` `source-scan.test.ts` (16) + `tests/f03` (76) + `tests/f06` (56) | PASS | one h1, header/nav/main, four nav links with `aria-current`, placeholder copy, no new button/form/input/anchor/testid; `/plan` never asks for persistence |
| AC-F02-11 | QA `f02-source-scan` (47 ×2) + `tests/f01` (58) + `tests/f04` (9) | PASS | `packages/storage/src` = 14 files (unchanged); imports relative + `dexie` in exactly 3 modules + `fake-indexeddb` only in tests; no `@coach/*`/`node:`/`zod`/`require`; `navigator.storage` only in `storage/persist.ts`; no checksum/file-export/exportAll/importAll; no new dependency |
| AC-F02-12 | `env -u NODE_ENV` / `development` / `test` / `production` `pnpm test` + QA `f02-upgrade*` teardown | PASS | 68 files / **2063** tests green under all four values; every upgrade suite closes and deletes its database in `afterEach` |

Runtime surface / file count measured, not predicted: barrel **12** names, `packages/storage/src`
**14** files (pinned by `f01`/`f02` scans).

## Blocking checks reproduced independently
| Command | Result | Evidence |
|---|---|---|
| `pnpm install --frozen-lockfile` | PASS | `Lockfile is up to date, resolution step is skipped` / `Already up to date` / `Done in 515ms` |
| `pnpm lint` | PASS | `eslint .` → 0 problems |
| `pnpm typecheck` | PASS | 8 × `typecheck: Done` (agent, api, coach-engine, fitness, planner, shared, storage, web) |
| `env -u NODE_ENV pnpm test` | PASS | `Test Files 68 passed (68)` / `Tests 2063 passed (2063)` |
| `NODE_ENV=development pnpm test` | PASS | `2063 passed` (closes `B-05-02` for development) |
| `NODE_ENV=test pnpm test` | PASS | `2063 passed` (closes `B-05-02` for test) |
| `NODE_ENV=production pnpm test` | PASS | `2063 passed` |
| `pnpm format:check` | PASS | `All matched files use Prettier code style!` (after formatting 2 QA files I edited) |
| `pnpm build` | PASS | `dist/assets/index-ByYKfX4s.js   348.71 kB │ gzip: 108.40 kB` / `precache 7 entries (348.36 KiB)` — F01 baseline 348.14 kB / 108.18 kB ⇒ **+0.57 kB, +0.22 kB gzip (measured, `N-2`)** |
| `pnpm test:e2e` | PASS (placeholder) | `No tests were run and no results are reported.` |
| `npx vitest run --config tests/phase-05/vitest.config.ts` ×2 | PASS | 19 files / **399** tests; f02-only: 10 files / **230** tests |
| `node --test …/f02-source-scan.test.mjs` ×2 | PASS | `# tests 47` / `# pass 47` / `# fail 0` (both runs) |
| `node --test …/f02-persist-banner.test.mjs` | PASS | `# tests 24` / `# pass 24` / `# fail 0` |
| `node --test tests/f01/workspace-contract.test.mjs` | PASS | `# tests 58` / `# pass 58` |
| `node --test tests/f04/dependency-contract.test.mjs` | PASS | `# tests 9` / `# pass 9` |
| `node --test --test-concurrency=1 tests/phase-02/f0*/*.test.mjs tests/phase-02/f1*/*.test.mjs` | PASS | `# tests 268` / `# pass 268` / `# fail 0` |
| `npx vitest run --config tests/phase-02/vitest.config.ts` (isolated) | PASS | `Test Files 47 passed (47)` / `Tests 2372 passed (2372)` |
| `node --test --test-concurrency=1 tests/f03/*.test.mjs` | PASS | `# tests 76` / `# pass 76` |
| `node --test --test-concurrency=1 tests/f06/*.test.mjs` | PASS | `# tests 56` / `# pass 56` |

## QA-owned repairs (no production change)
### Dev-flagged source-scan arms (dev Known Gap 3) — fixed without weakening
`tests/phase-05/f02-review-tables-migrations-persist/f02-source-scan.test.mjs` (44/47 → 47/47):
1. **`;` in the version pin.** `(\S+)` → `([^\s;]+)`; still `deepStrictEqual` on exactly
   `['STORAGE_SCHEMA_VERSION = 2']`, so a `1`/`3` value or a second assignment still fails.
2. **Checksum false positive.** Global `\bchecksum\b` ban → per-file exact shape: in `types.ts` the
   only surviving match must be the literal `checksum: string` (the untouched Phase-02 `ExportBlob`
   field), plus `checksum = …` and hashing (`sha256`/`createHash`/`subtle.digest`) still banned; every
   other production module keeps the blanket ban.
3. **Persist-helper referrer.** Expected set `['routes/SettingsPage.tsx']` → `['routes/SettingsPage.tsx',
   'storage/persist.ts']` (definition + exactly one consumer). A second consumer still fails.
Bite controls (`node $SCRATCHPAD/f02-scan-bite.mjs`): `bite controls: all 3 repaired arms still
discriminate (ok)` — wrong version value, a computed checksum, and a third referrer all fail the
repaired predicates.

### `f02-persist-banner.test.mjs` was unrunnable — 6 QA-infra defects fixed
The whole AC-F02-9/10 probe suite died before any assertion (`Error: Build failed … Could not resolve
"../../../apps/web/src/App"`), so the banner criterion had **zero** executable evidence. Fixed,
`19/24` intermediate → **24/24**:
1. `probe/scenarios.tsx` import depth: `'../../../apps/web/...'` → `'../../../../apps/web/...'` (the
   probe sits one level deeper than the F06 one it was copied from).
2. `setStorageManager` threw `Invalid property descriptor` for the accessor (unstable-identity) case —
   `writable` now only for data descriptors.
3. `esbuild.buildSync` rejects plugins (`Cannot use plugins in synchronous API calls`) → async
   `esbuild.build`; `runF02Probe` returns a cached promise and the test file awaits it at module scope.
4. A stale `probeCache.set(cacheKey, …)` left inside the extracted builder (`ReferenceError`).
5. `inMain`/`mainCount` were asserted for the direct `<SettingsPage />` mounts (no AppShell). Now a
   parameter: direct mounts pin `false`/`0`, route mounts pin `true`/`1` — both directions pinned.
6. `prod.noStorage.h1` → `.facts.h1`; the stubbed helper's bundle-wide counter is now compared as a
   delta (`stubUnknown.stubCalls - stubCallsBefore === 1`).

### `DR-69 B` pre-authorized pin updates (before → after, per assertion)
`tests/phase-05/f01-dexie-local-adapter/f01-barrel.acceptance.test.ts`
| Assertion | Before | After |
|---|---|---|
| runtime surface | 11 names, `toHaveLength(11)` | 12 names (+`REVIEW_COLLECTION_NAMES`), `toHaveLength(12)` |
| Phase-02 surface | `COLLECTION_NAMES` length 9 | length 14 **and** `REVIEW_COLLECTION_NAMES` length 5 |
| F01 kinds | `STORAGE_SCHEMA_VERSION` = 1 | = 2 |

`f01-schema.acceptance.test.ts`
| Assertion | Before | After |
|---|---|---|
| schema version | `=== 1` | `=== 2` |
| version list | `[1]` | `[1, 2]` |
| v1 map | `toEqual(COLLECTION_NAMES)` + length 9 | `COLLECTION_NAMES.slice(0, 9) === EXPECTED_COLLECTIONS` (9) — v1 must now **differ** from the 14-name list |
| registry keys | `[]` | `['2']` |
| `applySchema` versions | `[1]` | `[1, 2]` + `calls[1].stores === STORES[2]` (new) |
| double apply | `[1]` | `[1, 2]` |
| upgrade chaining | `upgradeVersions []`, all `upgradeCount 0` | `[2]`, counts `[0, 1]` |
| `COLLECTION_NAMES` | equals 9 expected | equals 14 (`ALL_COLLECTIONS`) |
| real Dexie open | 9 tables, indexes over 9 | 14 tables (= `ALL_COLLECTIONS`), indexes over **14** |

`f01-fixtures.ts`: `EXPECTED_COLLECTIONS` stays the nine Phase-4 names (v1 map + Phase-4 CRUD);
added `EXPECTED_REVIEW_COLLECTIONS` (5) and `ALL_COLLECTIONS` (14).

`tests/f01/workspace-contract.test.mjs`
| Assertion | Before | After |
|---|---|---|
| per-file import allowlist | `migrations.test.ts: ['dexie','vitest']` | `['dexie','fake-indexeddb','vitest']` (exact) |
| dynamic imports | blanket `/\bimport\s*\(\s*['"]/ === false` | exact allowlist `{migrations.test.ts:['./schema'], schema.test.ts:['./schema']}` on the unique specifier set; every other dynamic import still fails |
| `fake-indexeddb` importers | 3 files | 4 (+`migrations.test.ts`), still test-only |

`tests/phase-02/f10-storage-adapter-and-merge/**` (node guards 31/35 → 35/35, isolated vitest 2365/2372 → 2372/2372)
| Assertion | Before | After |
|---|---|---|
| `COLLECTION_ORDER` | 9 names | 14 names (five appended, head byte-identical) |
| `types.ts` runtime values | `['COLLECTION_NAMES']` | `['COLLECTION_NAMES','REVIEW_COLLECTION_NAMES']` |
| review-name arm | "exports none of the five" (inverted by DR-03) | positive: all five declared, `REVIEW_COLLECTION_NAMES` frozen `readonly CollectionName[]`, tail exact |
| `f10-adapter-stub.typecheck.ts` | 9-key `collections` (TS2322) | 14 keys |
| f10 vitest `COLLECTION_NAMES` | 9 names | 14 + Phase-4 head `slice(0,9)` |
| f10 vitest review arm | "contains none" | "declares the five in DR-67 order" (`slice(9)` exact) |
| f10 vitest runtime values | `['COLLECTION_NAMES']` | `['COLLECTION_NAMES','REVIEW_COLLECTION_NAMES']` + frozen/exact review array |
| f10 vitest stability | indices 0/8 | + indices 9 (`runReviews`) and 13 (`drafts`) |
| f10 vitest stub export | 9 keys / length 9 | 14 keys / length 14 |
| f10 barrel surface | 11 names (no length pin) | 12 names + `toHaveLength(12)` + `REVIEW_COLLECTION_NAMES` identity |

`apps/web/src/source-scan.test.ts` (13 → **16** tests, additive: the `DR-10` form for `navigator.storage`)
| New arm | Pin |
|---|---|
| navigator.storage call sites | exactly `./storage/persist.ts` (comments stripped, so prose cannot satisfy it) |
| persist helper posture | one `navigator.storage` read, no `estimate`/`getDirectory`/`persisted`/`getItem`/`setItem`/`indexedDB` |
| banner text | appears in exactly `./routes/SettingsPage.tsx` |

`tests/f06/source-guards.test.mjs`: added `/\bnavigator\b/` to the "SettingsPage must not touch storage
APIs" ban list (exact, additive; comments are already stripped there). `tests/f03` needed no change
(it pins Settings only by file presence) — 76/76.

Out-of-list but same `DR-65`/`DR-69 E` class, flagged for PM: `tests/phase-02/f01-record-envelope-and-ulid/f01-workspace-manifest.test.mjs`
(2 stale arms — `DEPENDENCY_FREE_PACKAGES` drops `storage`, `packageAllow` gains
`storage: ['dexie','fake-indexeddb']`; the empty-lockfile-importer arm becomes "other three" plus a new
exact `packages/storage` importer pin `dexie` `^4.4.7` / `fake-indexeddb` `^6.2.9`). Node guards
267/2 fail → 268/0 fail.

## Extra Checks
- **security/XSS**: hostile review text (`<script>`, `\u0000`/`\u001f`/`\u007f`, 5 000 chars) round-trips
  verbatim as data (`f02-review-round-trip`); no HTML sink or inline `<script>` in `packages/storage/src`
  or the banner; the banner has 0 child elements, no event-handler attributes, no script/iframe/img.
- **offline / 375 px**: the whole F02 suite needs no network (fetch/XHR/WebSocket spies stay empty; the
  banner adds no tap target, no fixed width; `apps/web` scan still bans any px width > 320).
- **privacy invariants**: `persist.ts` reads no data and calls only `persist()`; nothing new leaves the
  device; no `console.*` in `packages/storage/src`, `persist.ts` or `SettingsPage`; banner text is a fixed
  string carrying no user data.
- **failure modes**: registry `> version`, non-integer key, key `1`, missing `navigator`/`storage`/`persist`,
  sync throw, rejection, unknown result, unstable manager identity, second open after upgrade, corrupt
  envelope (`RangeError`, value-free).
- **regression**: `tests/phase-05` 399 ×2, `tests/f01` 58, `tests/f04` 9, phase-02 node 268, phase-02
  vitest 2372, `tests/f03` 76, `tests/f06` 56, root 68/2063 ×4 `NODE_ENV` values, typecheck 8, lint 0,
  format 0, build 348.71 kB, e2e placeholder.

## Defects
| Id | Severity | Spec ref | Repro | Expected vs actual |
|---|---|---|---|---|
| D-05-F02-01 | minor | DR-67 ("requests persistence at most once per mount"), REQ-F02-6 | Render the real page inside `StrictMode` (exactly what `apps/web/src/main.tsx` uses) in a development build: `node $SCRATCHPAD/strict/run.mjs` | Expected 1 `persist()` call per mount; actual **2** (`[{"strict":false,"persistCalls":1,…},{"strict":true,"persistCalls":2,…}]`, banner still rendered once). Production build runs the effect once. No privacy/data/UX impact (advisory, idempotent API); a `useRef` guard closes it. Not pinned as required behaviour by any test (the probe harness defines `NODE_ENV=test` for both bundles, so a StrictMode scenario could not distinguish dev from prod React) |

QA-infra defects found and fixed this round (not counted against the developer, `DR-69 E`): the three
over-broad scan arms (dev Known Gap 3), the six `f02-persist-banner` harness bugs, the 7 stale f10
vitest pins, the 2 stale phase-02 F01 manifest arms. Nothing was deleted, skipped or loosened.

## Notes for the gate
- **N-1** AC-F02-3's "a version in `2..STORAGE_SCHEMA_VERSION` has no store map → `RangeError`" branch is
  not reachable through the public surface (`STORAGE_STORES_BY_VERSION` is a frozen module constant, the
  only injectable seam is the migration registry). `f02-migrations-guard` covers the reachable arms
  behaviourally and `f02-source-scan` pins the map lookup in source. Behavioural pinning would need a
  contract amendment (injectable store map) — dev Known Gap 6, same conclusion.
- **N-2** `pnpm build` is 348.71 kB / 108.40 kB gzip vs the F01 baseline 348.14 / 108.18 ⇒ +0.57 kB
  (+0.52 %). No test pins a numeric baseline; `DR-69 C`'s "build = pinned baseline" needs a PM re-pin
  decision (dev Known Gap 8, unchanged).
- **N-3** Dev report Known Gap 2 says the F01 fixtures' `EXPECTED_COLLECTIONS` was "already re-pinned to
  14" — it was still 9. QA re-pinned the two sides explicitly (`EXPECTED_COLLECTIONS` 9 for v1,
  `ALL_COLLECTIONS` 14 for `COLLECTION_NAMES`/v2). No feature impact.
- **N-4** Dev report Known Gap 4 understated the `tests/f01` work: the per-file allowlist, the
  dynamic-import arm **and** the `fake-indexeddb` importer list all needed the update (1 → 3 arms).
- **N-5** Dev report did not run `f02-persist-banner.test.mjs`; that suite was 100 % unrunnable (see
  above). Banner evidence in this report is the first executable run, 24/24.
- **N-6** `B-05-02` (root `pnpm test` in only 2 of 4 `NODE_ENV` values at F01) is now measured in all
  four: 2063/2063 each.

## Verdict
PASS WITH NOTES — 0 blocker / 0 major / 1 minor (`D-05-F02-01`); AC-F02-1 … AC-F02-12 all PASS.
