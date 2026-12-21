# F01 Test Report — Dexie schema and `LocalAdapter` over the nine base collections

## Scope

F01 — `packages/storage/src/{schema,migrations,local-adapter,index}{,.test}.ts`,
`packages/storage/{package.json,tsconfig.json}`, `pnpm-lock.yaml`
(`docs/reports/phase-05/features/F01-dexie-local-adapter.md`, AC-F01-1 … AC-F01-15).
Also in scope for this pass: the pre-authorized `DR-69 B` QA-only pin extensions in
`tests/f01/**`, `tests/f04/dependency-contract.test.mjs` and
`tests/phase-02/f10-storage-adapter-and-merge/**`, and the QA-owned F01 scan
`tests/phase-05/f01-dexie-local-adapter/f01-source-scan.test.mjs`.

## Environment

- clean clone: **no** — working tree on `phase-05-local-database` (HEAD `d3d6b90`, nothing
  committed by QA). The F01 clean-copy guard (`tests/f01/clean-clone.test.mjs`, which copies the
  tree and runs a fresh `--frozen-lockfile` install) passed **13/13** instead.
- `node v22.19.0`, `pnpm 10.18.0`, macOS; no network used by any suite (fake-indexeddb only),
  every QA suite injected a fresh `IDBFactory` and a fixed `now`.
- No production code, config, PM doc, secret or `.openidea/` path was touched; no `git`
  write, no deploy. QA edited only `tests/**` and this report.

## Acceptance Evidence

QA F01 acceptance suite: `npx vitest run --config tests/phase-05/vitest.config.ts`
→ **Test Files 9 passed (9), Tests 169 passed (169)**. Static scans:
`node --test tests/phase-05/f01-dexie-local-adapter/f01-source-scan.test.mjs` → **35/35**.

| Criterion | Test or command | Result | Evidence |
|---|---|---|---|
| AC-F01-1 `LocalAdapter` satisfies `StorageAdapter`, `typecheck` passes, a `tsc` probe rejects a missing member | `f01-barrel.acceptance.test.ts` (11-name surface, instance members, `createLocalAdapter`); `pnpm typecheck`; read-only tsc class probe (session scratchpad) | PASS | `f01-barrel` 8/8; typecheck **8 × Done** (agent, api, web, coach-engine, fitness, planner, shared, storage); probe: complete `class Stub implements StorageAdapter` → tsc exit 0, same class minus `write` → `TS2420`/`TS2741` "Property 'write' is missing", exit 2 |
| AC-F01-2 DB name/version/v1 store map | `f01-schema.acceptance.test.ts` (110–166) | PASS | `'coach-app'`, `1`, v1 = exactly the nine `COLLECTION_NAMES` in Phase-02 order, every store `'id, updatedAt, deletedAt'`, registry + map frozen |
| AC-F01-3 `applySchema` idempotent, registers v1 once, `COLLECTION_NAMES` identity/order | `f01-schema.acceptance.test.ts` (182–283) | PASS | registers ascending, v1 once on a second call, no upgrade at v1, `COLLECTION_NAMES` identity/order unchanged, real Dexie open creates exactly nine stores with `id` primKey + `updatedAt`/`deletedAt` indexes |
| AC-F01-4 CRUD round-trip, 9 collections, `read(collection)` id-sorted | `f01-crud.acceptance.test.ts` (34–105, 281–330) | PASS | 9 independent writes/reads; sorted by code unit; empty collection `[]`; 500-row read and paging |
| AC-F01-5 missing id `null`, tombstone readable, unknown collection `RangeError` | `f01-crud.acceptance.test.ts` (107–184) | PASS | `null` on miss; tombstone visible via `read(id)` and `read(collection)`; `RangeError` naming `collection` from `read`/`list`/`write`/`delete`, nothing written |
| AC-F01-6 write validation matrix, DB unchanged, no event | `f01-write-validation.acceptance.test.ts` (31 tests) | PASS | empty/non-string id, `schemaVersion` `0`/`1.5`/`'1'`, bad `createdAt`/`updatedAt` instants, `deletedAt` garbage → value-free `RangeError` naming `record.<field>`; DB unchanged and 0 events; second-precision/offset instants accepted |
| AC-F01-7 upsert replaces in place, extra own fields verbatim | `f01-crud.acceptance.test.ts` (185–279) | PASS | one row per id, other rows untouched, nested/array/number/bool/null, `<script>alert(1)</script>`, `\u0000`/`\u001f`, 5 000-char string round-trip byte-identically |
| AC-F01-8 soft delete stamps `deletedAt === updatedAt === now()`; missing/repeat delete no-ops | `f01-delete.acceptance.test.ts` (9) | PASS | same injected instant, every other field kept, never hard-deleted, one `{type:'delete'}` event, missing/repeat delete: no throw, no event, no row, timestamps unchanged |
| AC-F01-9 `list` filters/order/boundaries | `f01-list.acceptance.test.ts` (42) | PASS | `ids` incl. `[]`, `updatedSince` inclusive (equal instant in, −1 ms out, offset/second-precision forms), `includeDeleted` both ways, `limit` 0/1/10 000, `offset` = size and size+1, id-sorted then offset/limit, 500-row paging |
| AC-F01-10 invalid query → `RangeError` naming `query.<field>` | `f01-list.acceptance.test.ts` (309–380) | PASS | `-1`, `1.5`, `10 001`, negative/fractional `offset`, garbage `updatedSince`, non-boolean, non-string ids, unknown key → `RangeError` with field path only; collection unchanged |
| AC-F01-11 `onChange` semantics | `f01-onchange.acceptance.test.ts` (13) | PASS | one event per write/delete with the exact shape in all nine collections, upsert emits, no-ops/rejected writes emit none, commit order, all listeners, later subscriber sees only later events, idempotent terminal unsubscribe, throwing listener isolated (commit kept, other listener notified, `console.error/log/warn` never called) |
| AC-F01-12 `export`/`import` throw exact pending message, DB unchanged | `f01-export-pending.acceptance.test.ts` (6) | PASS | message exactly `FileExport is delivered in Phase 5 F03`, no partial blob, no write, no event |
| AC-F01-13 adapter isolation, `close()` reuse, `deleteDatabase()` | `f01-lifecycle-isolation.acceptance.test.ts` (13) | PASS | two names isolated, same name shared (one row per id), `close()` then read/write/delete still work, `deleteDatabase()` empties then write works, `createLocalAdapter` defaults to `STORAGE_DB_NAME` |
| AC-F01-14 dependency/import posture, no `Date.now()`, tsconfig lib | `f01-source-scan.test.mjs`; `tests/f01` (78), `tests/f04` (122), `tests/phase-02/f10…` (35+6) | PASS | manifest exactly `dexie` ^4.4.7 + `fake-indexeddb` ^6.2.9, no peer/optional, exact key set; `dexie` only in `schema`/`migrations`/`local-adapter`, `fake-indexeddb` only in colocated tests; no `@coach/*`/`node:*`/`zod`/`require()`; tsconfig `lib: ['ES2022','DOM']` + `extends` + `noEmit`; exactly one clock read (the contracted `now` default), no `Date.now()` |
| AC-F01-15 no review tables, no `file-export.ts`, no `navigator`/`localStorage`/`console`, no `apps/web` change | `f01-source-scan.test.mjs` (AC-F01-15 block) | PASS | no review collection name or `REVIEW_COLLECTION_NAMES` in any production module, `file-export.ts`/persist helper absent, `apps/web/src/**` references none of `@coach/storage`/`LocalAdapter`/`createLocalAdapter`/`dexie` |

## Extra Checks

- **security/XSS:** `<script>alert(1)</script>`, control characters (`\u0000`, `\u001f`) and a
  5 000-char free-text value round-trip byte-identically as data; no HTML sink, no `eval`/
  `new Function`, no inline script in `packages/storage/src` (scan); error messages carry the
  field path only (the unknown-collection message names the closed-set identifier, per the
  developer's documented reading of AC-F01-5 — no record data).
- **offline / 375 px:** no UI in this feature (no 375 px surface). Offline proven by construction:
  the whole suite runs on fake-indexeddb with no network and `packages/storage/src` contains no
  `fetch`/`XMLHttpRequest`/`WebSocket`/`sendBeacon`/`navigator`/`localStorage`/`sessionStorage`.
- **privacy invariants:** no `console`, no secret/origin/environment read, no host-global read
  outside the one injected `indexedDB` default; nothing leaves the device (no network API at all).
- **determinism:** injected `now` everywhere; suites pass with `NODE_ENV` unset **and**
  `production` (root suite 2013/2013 both times); no sleeps, no real clock, no unseeded randomness
  (the 10 000-case seeded merge property test lives in Phase-02 and stayed green).
- **regression (current + earlier phases):**
  `tests/phase-05` 169/169 · `tests/f01` 78/78 · `tests/f04` 122/122 ·
  `tests/phase-02/f10…` node 35/35 and isolated vitest runner **47 files / 2372 tests**, three
  consecutive green runs · `packages/storage` project 113/113 · root `pnpm test` 67 files /
  2013 tests under `NODE_ENV` unset and `production` · `pnpm test:e2e` placeholder (0 tests, exit 0)
  · `pnpm install --frozen-lockfile` "Lockfile is up to date" · `pnpm lint` 0 · `pnpm format:check`
  clean · `pnpm typecheck` 8 × Done · `pnpm build` baseline unchanged
  (`dist/assets/index-CT6Zp-1k.js 348.14 kB │ gzip: 108.18 kB`).
- **observation (not an F01 defect, PM decides):** under heavy CPU load (the F01 clean-clone guard
  running `pnpm install` twice in parallel) two Phase-02 QA tests transiently failed on the
  runner's default 5 s timeout (the 10 000-case seeded merge property test among them); with the
  machine idle, three consecutive isolated runs are 2372/2372. The phase-05 runner already raises
  `testTimeout` to 20 s for the same reason; the phase-02 runner does not. Not retried-until-green:
  the stable-state evidence is the three full runs, and the load-state failure is reported here.

## Adaptations (QA-only, per-assertion before → after)

Authority: `DR-69 B` (pre-authorized pin extensions; exact sets, nothing deleted/skipped/loosened,
bite controls kept) and `DR-69 E` (a QA defect against pre-existing QA-owned infrastructure is
fixed QA-only). Every row below was re-run after the edit; none lowers an assertion.

### 1. `tests/f01/workspace-contract.test.mjs` + `tests/f01/lib.mjs` (8 → 14 files, dexie allowlist, manifest/barrel/tsconfig arms)

Found **already edited in the working tree** at the start of this pass (the earlier QA run on this
branch), and **red on formatting** only: `npx prettier --check` warned `[warn] tests/f01/workspace-contract.test.mjs`,
which would have failed the `DR-69 C` gate. Re-verified every DR-69 B arm, then `prettier --write`
(no semantic change). Before = `HEAD`, after = working tree.

| Arm | Before | After | Result |
|---|---|---|---|
| manifest | `pkg.dependencies/devDependencies/peerDependencies === undefined` ("must stay dependency-free") | exact key set `[dependencies, devDependencies, name, private, scripts, type, version]`, `dependencies` exactly `['dexie']` matching `^\^?4\.\d+\.\d+$`, `devDependencies` exactly `['fake-indexeddb']` matching `^\^?6\.\d+\.\d+$`, `peerDependencies`/`optionalDependencies` `undefined` | pass (stricter: exact sets both ways) |
| `src` set | `assert.deepStrictEqual([...8 files])` | `assert.deepStrictEqual([...14 files])` incl. `schema{,.test}.ts`, `migrations{,.test}.ts`, `local-adapter{,.test}.ts` | pass |
| external imports | `from 'dexie' === false`, `@coach/`/`node:`/`zod` negative | exact per-file allowlist (`dexie` only in `local-adapter.ts`/`migrations.ts`/`schema.ts` + their tests; `fake-indexeddb` only in colocated tests), plus positive pins: exactly those three production modules import `dexie`, exactly `index.test.ts`/`local-adapter.test.ts`/`schema.test.ts` import `fake-indexeddb`; `@coach/`, `node:`, `zod`, `dexie-*`, `require()`, dynamic `import(` still forbidden | pass |
| barrel | `['types','adapter','merge']` | `['types','adapter','merge','schema','migrations','local-adapter']`; `PACKAGE_NAME` absence and the `toBe(false)` test pin kept | pass |
| tsconfig | `extends` + `noEmit` only | whole-file `deepStrictEqual` `{extends, compilerOptions:{lib:['ES2022','DOM'], noEmit:true}, include:['src']}` | pass |
| lockfile | allowlist membership only | plus exactly one resolved `dexie@4.4.7` and one `fake-indexeddb@6.2.9` | pass |
| `lib.mjs` | `DR14_PACKAGE_DEPS` had no storage entry | `storage: ['dexie','fake-indexeddb']` + new `DR69_PACKAGE_IMPORTER_SHAPE['packages/storage'] = {dependencies:['dexie'], devDependencies:['fake-indexeddb']}` used for exact per-section lockfile checks | pass |

Result: `node --test tests/f01/*.test.mjs` **78 tests, 78 pass, 0 fail** (0 `not ok` lines).

### 2. `tests/f04/dependency-contract.test.mjs` (2 red → green)

| Arm | Before | After | Result |
|---|---|---|---|
| "no query library, Dexie, HTTP client or Playwright was added anywhere" | every declared dependency of every manifest must be outside `FORBIDDEN` → failed on `packages/storage` `dexie` | `FORBIDDEN` pinned **byte-identical** by `assert.deepEqual` (10 names, `dexie` included); `packages/storage` manifest pinned exactly (`dependencies` exactly `['dexie']` 4.x, `devDependencies` exactly `['fake-indexeddb']` 6.x, no peer/optional); every other manifest keeps the untouched `FORBIDDEN` + TanStack arms | pass |
| "lockfile importers stay per-importer and inside the allowlist" | `packages/storage: {}` required (importer must be empty) | `packages/storage` importer pinned per section: exactly `dependencies: ['dexie']`, exactly `devDependencies: ['fake-indexeddb']`, no `optionalDependencies`; all other importers and both `apps/*` arms byte-identical | pass |
| (new) resolved versions | — | exactly one `dexie@4.4.7` and one `fake-indexeddb@6.2.9` in the resolved section | pass |

Result: file **9/9** (was 8 tests, 6 pass / 2 fail); whole directory `node --test tests/f04/*.test.mjs`
→ **122 tests, 122 pass, 0 fail**.

### 3. `tests/phase-02/f10-storage-adapter-and-merge/f10-source-scan.test.mjs` (4 red → green)

| Arm | Before | After | Result |
|---|---|---|---|
| module arrays | 4 modules / 4 colocated tests | + exactly `schema.ts`, `migrations.ts`, `local-adapter.ts` and their 3 tests (DR-69 B: "the arrays grow by exactly the new names this phase adds") | pass |
| "package.json declares no dependency of any kind" | `dependencies/devDependencies/peerDependencies/optionalDependencies === undefined` | "declares exactly dexie + fake-indexeddb and no peer/optional dependency": exact section arrays, 4.x/6.x ranges, exact key set | pass |
| "src imports nothing outside the package (… no dexie …)" | every specifier must be relative; `from 'dexie'` forbidden | "imports only relative modules plus dexie in the three approved modules": `dexie` allowed only for `schema.ts`/`migrations.ts`/`local-adapter.ts`, each positively required to import it; `zod`, `@coach/`, `node:`, `dexie-*`, `require()` still forbidden | pass |
| purity arm "no module uses I/O, network, a clock, randomness, logging or code execution" | `FORBIDDEN` absolute, incl. `/\bindexedDB\b/`, `/\bdexie\b/i`, `/\bnew\s+Date\s*\(\s*\)/` | `FORBIDDEN` list byte-identical; **three** exemptions keyed to exact module names (`dexie` in the three modules, `indexedDB` + bare `new Date()` in `local-adapter.ts`) plus a new positive pin: "Dexie and indexedDB are used only by the modules positively pinned to them" (usage must match the allowlist exactly; bare `new Date()` count exactly 1 and it must be `options.now ?? (() => new Date().toISOString())`) | pass |
| "no module uses a dynamic import" | per-line `/^import\(\s*\w+\s*:/` skip did not match the class member `async import(blob: ExportBlob)` → **no conforming `LocalAdapter` could ever pass** | typed member declarations are neutralised, then `import(`, `await import(`, `= import(`, `return import(`, `import('…')` are forbidden | pass |
| barrel | three modules | + new arm requiring `export * from './schema'|'./migrations'|'./local-adapter'` | pass |

Result: **35 tests, 35 pass, 0 fail** (was 33: 29 pass / 4 fail).

### 4. `tests/phase-02/f10-storage-adapter-and-merge/f10-barrel.acceptance.test.ts` (1 red → green)

The **fifth** f10 red: the developer only ran the `node --test` half of this directory, so the
isolated vitest half was never executed. Found by running
`npx vitest run --config tests/phase-02/vitest.config.ts` (DR-69 C).

| Arm | Before | After | Result |
|---|---|---|---|
| `RUNTIME_EXPORTS` | `['COLLECTION_NAMES','isTombstone','mergeRecords']` (exactly 3) | same three **plus** exactly the eight F01 names (`STORAGE_DB_NAME`, `STORAGE_SCHEMA_VERSION`, `STORAGE_STORES_BY_VERSION`, `STORAGE_MIGRATIONS`, `applySchema`, `LocalAdapter`, `createLocalAdapter`, `STORAGE_FILE_EXPORT_PENDING`) = 11, still a full sorted `toEqual` | pass |
| identity | 3 identities | + new arm: the 8 F01 names are identity-equal to their `schema.ts`/`migrations.ts`/`local-adapter.ts` exports (re-export, never re-implement); every existing arm (`PACKAGE_NAME` retired, 8 erased type names, merge API) kept | pass |

Result: file **6/6**; isolated phase-02 runner **47 files / 2372 tests, 3 consecutive green runs**.

### 5. `tests/phase-05/f01-dexie-local-adapter/f01-source-scan.test.mjs` (QA-owned, 5 red → green)

Five arms of QA's own scan were over-broad against the card itself (each made a *contract-mandated*
implementation shape fail). Fixed QA-only under `DR-69 E`, each replaced by a stricter exact pin —
no assertion deleted, and the `FORBIDDEN` list is byte-identical.

| Arm | Before | After | Result |
|---|---|---|---|
| clock | `/\bnew\s+Date\s*\(\s*\)/` forbidden everywhere → failed on REQ-F01-1's own default `() => new Date().toISOString()` | the default snippet is pinned **exactly once**, in `local-adapter.ts` only, and neutralised before the `FORBIDDEN` sweep; new test "reads the host clock only as the single contracted injected-now default" (a second bare `new Date()` anywhere still fails, `Date.now` still forbidden) | pass |
| `indexedDB` | `/globalThis\.indexedDB/g` — never matched the cast spelling `(globalThis as { indexedDB?: IDBFactory }).indexedDB` | exactly one `globalThis` read in `local-adapter.ts`, and it must be the `.indexedDB` default; no other production module may read `globalThis` or `.indexedDB` | pass |
| suppression | `@ts-ignore|@ts-expect-error|@ts-nocheck` forbidden in every file → failed on AC-F01-1's contracted `index.test.ts` type pin | production modules: unchanged (all three forbidden); colocated tests: `@ts-ignore`/`@ts-nocheck` forbidden, `@ts-expect-error` pinned to exactly `index.test.ts`, exactly **one** occurrence, and pinned to the statement it guards (an unused directive is a tsc error, so green `typecheck` keeps it live) | pass |
| dynamic import | same false positive as §3.3 on `async import(blob: ExportBlob)` | same narrowing + the four dynamic-import bite controls | pass |
| review names | `['runReviews', …]` forbidden in **every** `src` file, incl. colocated tests → failed on the pre-existing Phase-02 DR-03 absence pin in `types.test.ts` | production modules: unchanged (strict); colocated tests: the names may appear in exactly `types.test.ts`, exactly once each, and the file must contain `expect(COLLECTION_NAMES).not.toContain(reviewCollection)` | pass |

Result: **35 tests, 35 pass, 0 fail** (was 32: 27 pass / 5 fail).

## Defects

| Id | Severity | Spec ref | Repro | Expected vs actual |
|---|---|---|---|---|
| D-05-F01-01 | minor | AC-F01-1 ("a `tsc` probe rejects a missing member"); dev report §Tests Added line for `index.test.ts` | read `packages/storage/src/index.test.ts:78-99`; run a read-only tsc probe (scratchpad, no repo mutation) that asserts `typeof complete extends StorageAdapter` and `typeof {...complete, write} extends StorageAdapter` | **Expected:** the `@ts-expect-error` at line 95 is satisfied *because* `write` is missing, so the pin catches a contract change on `write`. **Actual:** the guarded literal is also non-assignable for an unrelated reason — its `read` is `() => Promise<SyncableRecord[]>`, which does not satisfy the `read(collection, id): Promise<SyncableRecord \| null>` overload. The probe shows **both** the developer's literal *and* the same literal with `write` added are non-assignable (tsc exit 0 with both asserted), so the directive would stay satisfied even if `write` regressed out of the contract. AC-F01-1's substance is still proven independently: a correct `class … implements StorageAdapter` compiles with 0 diagnostics, the same class minus `write` fails with `TS2420`/`TS2741` "Property 'write' is missing", `LocalAdapter implements StorageAdapter` type-checks, and QA's runtime surface pins pass. Impact: a vacuous guard, not wrong behaviour → minor, backlog candidate. |

No blocker or major defect. Notes (accepted, no defect): the developer's documented assumption that
`read(collection)`/`list()` read through `db.backendDB()` + a raw `getAll()` (Dexie's collection layer
needs `IDBKeyRange`, which an injected `IDBFactory` cannot supply) — all behavioural ACs pass and
`IDBKeyRange` is never required of callers; residual risk is the Dexie-internal `backendDB()` seam for
F03/F02, worth a review note at the gate, not a criterion violation.

## Verdict

**PASS WITH NOTES** — all 15 acceptance criteria proven by automated tests or direct commands;
1 minor defect (`D-05-F01-01`, vacuous developer type pin) and 1 observation (Phase-02 runner default
5 s timeout under heavy parallel load). No blocker, no major, no test weakened or skipped; every
former red is green with stricter, exact pins.
