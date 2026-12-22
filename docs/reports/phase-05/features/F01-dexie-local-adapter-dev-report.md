# F01 Developer Report

## Task
F01 — Dexie schema module + `LocalAdapter` over the nine base collections (`docs/reports/phase-05/features/F01-dexie-local-adapter.md`).

Delivered: `src/schema.ts` (`STORAGE_DB_NAME`, `STORAGE_SCHEMA_VERSION = 1`, `STORAGE_STORES_BY_VERSION`, `applySchema`), `src/migrations.ts` (frozen empty `STORAGE_MIGRATIONS`, no `applyMigrations` export), `src/local-adapter.ts` (`LocalAdapter` + `createLocalAdapter`, upsert/read/list/soft-delete/`onChange`, `export`/`import` placeholders throwing `STORAGE_FILE_EXPORT_PENDING`, `close()`/`deleteDatabase()`), three barrel lines, and the tested dependency/`lib` posture.

## Files Changed
- `packages/storage/package.json` — `dependencies: { dexie: ^4.4.7 }` (resolved 4.4.7), `devDependencies: { fake-indexeddb: ^6.2.9 }` (resolved 6.2.9); no other key touched.
- `packages/storage/tsconfig.json` — added exactly `"lib": ["ES2022", "DOM"]`; every other line byte-identical.
- `packages/storage/src/schema.ts` (new), `schema.test.ts` (new)
- `packages/storage/src/migrations.ts` (new), `migrations.test.ts` (new)
- `packages/storage/src/local-adapter.ts` (new), `local-adapter.test.ts` (new)
- `packages/storage/src/index.ts` — three extra `export *` lines (`./local-adapter`, `./migrations`, `./schema`); still zero imports.
- `packages/storage/src/index.test.ts` — runtime-surface pin 3 → 11 names + `StorageAdapter` type pins.
- `pnpm-lock.yaml` — one `dexie@4.4.7` and one `fake-indexeddb@6.2.9` entry.

`packages/storage/src` is exactly 14 files (8 existing + 6 new). Measured runtime barrel surface: exactly 11 names (`COLLECTION_NAMES`, `isTombstone`, `mergeRecords`, `STORAGE_DB_NAME`, `STORAGE_SCHEMA_VERSION`, `STORAGE_STORES_BY_VERSION`, `STORAGE_MIGRATIONS`, `applySchema`, `LocalAdapter`, `createLocalAdapter`, `STORAGE_FILE_EXPORT_PENDING`).

## How To Run
```sh
pnpm install --frozen-lockfile
pnpm vitest run --project packages/storage      # this feature's suites (113 tests)
pnpm lint && pnpm format:check && pnpm typecheck
env -u NODE_ENV pnpm test && NODE_ENV=production pnpm test
pnpm build
npx vitest run --config tests/phase-05/vitest.config.ts   # QA F01 acceptance suite (read-only)
```

## Tests Added
- `schema.test.ts` (8): name/version pins; v1 = exactly the nine `COLLECTION_NAMES` in order, each `'id, updatedAt, deletedAt'`; both levels frozen; `applySchema` registers v1 with primKey `id` + indexes `updatedAt`/`deletedAt`; idempotent (one version descriptor, working db); no upgrade chained at v1; `COLLECTION_NAMES` identity/order unchanged.
- `migrations.test.ts` (4): registry empty + frozen at v1, exact `Readonly<Record<number, (tx) => void | Promise<void>>>` type, `applyMigrations` **not** exported.
- `local-adapter.test.ts` (47): CRUD round-trip over all nine collections; `read` tombstones/`null`/`id`-sorted all-rows; unknown collection `RangeError` naming `collection` **and** the name; upsert (one row per id) + extra own fields verbatim (`<script>alert(1)</script>`, `\u0000`/`\u001f`, 5 000-char string, nested object); 12-case envelope matrix (each a value-free `RangeError`, DB unchanged, no event); second-precision/offset instants accepted; soft delete stamps `deletedAt === updatedAt === now()`, missing-id and repeat-delete no-ops with no event; `list` `ids` (incl. `[]`), `updatedSince` inclusive boundary across offsets, `includeDeleted` both ways, `limit` 0/1/10 000, `offset` = size and size+1, 500-row paging; 10-case invalid-query matrix naming `query.<field>`/`query.<unknown>`; `onChange` one event per commit, concurrent commit order, idempotent terminal unsubscribe, same-callback-twice delivers twice, throwing listener isolated (commit kept, other listener notified, `console.error/log/warn` never called); `export`/`import` throw the exact pending message and change nothing; two names isolated, same name shared, `close()`→reuse, `deleteDatabase()`→empty then writable. Every test uses a fresh `IDBFactory` (no `fake-indexeddb/auto`) and closes + deletes its database in `afterEach`.
- `index.test.ts` (6): barrel identity for all three relative module groups, exact 11-name surface, `LocalAdapter` assignable to `StorageAdapter`, `close`/`deleteDatabase` signatures, and a `@ts-expect-error` negative pin for a missing `write`.

## Commands Run
| Command | Result | Last output lines |
|---|---|---|
| `pnpm install` | PASS | `Packages: +2` … `Done in 2.4s using pnpm v10.18.0` |
| `pnpm install --frozen-lockfile` | PASS | `Lockfile is up to date, resolution step is skipped` / `Already up to date` / `Done in 497ms` |
| `pnpm lint` | PASS (0 problems) | `> eslint .` (no output) |
| `pnpm typecheck` | PASS | 8 × `… typecheck: Done` (agent, api, web, coach-engine, fitness, planner, shared, storage) |
| `env -u NODE_ENV pnpm test` | PASS | `Test Files  67 passed (67)` / `Tests  2013 passed (2013)` |
| `NODE_ENV=production pnpm test` | PASS | `Test Files  67 passed (67)` / `Tests  2013 passed (2013)` |
| `pnpm format:check` | PASS | `All matched files use Prettier code style!` |
| `pnpm build` | PASS (baseline unchanged) | `dist/assets/index-CT6Zp-1k.js   348.14 kB │ gzip: 108.18 kB` / `apps/web build: Done` |
| `pnpm test:e2e` | PASS (placeholder) | `test:e2e placeholder: … No tests were run and no results are reported.` |
| `pnpm vitest run --project packages/storage` | PASS | `Test Files  7 passed (7)` / `Tests  113 passed (113)` |
| `npx vitest run --config tests/phase-05/vitest.config.ts` (QA suite, read-only) | 164/169 | `Tests  5 failed / 164 passed (169)` — see Known Gaps 1–2 |
| `node --test tests/f01/workspace-contract.test.mjs` | 53/58 | `# pass 53` / `# fail 5` — expected, see Known Gaps 3 |
| `node --test tests/f04/dependency-contract.test.mjs` | 6/8 | `# pass 6` / `# fail 2` — expected, see Known Gaps 4 |
| `node --test tests/phase-02/f10-storage-adapter-and-merge/*.test.mjs` | 29/33 | `# pass 29` / `# fail 4` — expected, see Known Gaps 5 |

## Assumptions
- **Collection scans go through the object store, not Dexie's collection layer.** `LocalAdapterOptions` injects only an `IDBFactory`; Dexie's `WhereClause`/`Collection` constructor throws `MissingAPIError` unless `deps.IDBKeyRange` is also present (`dexie@4.4.7` `dist/modern/dexie.mjs`, `createWhereClauseConstructor`), and fake-indexeddb's `IDBKeyRange` is not reachable from an `IDBFactory`. `read(collection)` and `list()` therefore use one `objectStore(collection).getAll()` on `db.backendDB()` (`#open()` awaits `db.open()` first); writes, `get` and the schema stay on Dexie. No `IDBKeyRange` global is required, so the documented options object is sufficient in tests and browsers. Filtering/sorting/paging stay in JS, which also makes `updatedSince` an instant comparison rather than a string one.
- `applySchema` tracks registered versions per `Dexie` instance in a module-private `WeakMap`, so a second call (or a later `STORAGE_SCHEMA_VERSION`) registers only the missing versions — this is the "registers version 1 once" reading QA pins with a recording double.
- `onChange` keeps listeners in an array: registering the same callback twice delivers twice and each unsubscribe removes exactly its own registration (QA `f01-onchange` pin); `onChange` of the same adapter is still one event per committed mutation.
- Envelope/query `RangeError` messages carry only the field path (`record.id`, `query.limit`, …). The unknown-collection message additionally names the collection (a closed-set identifier, never record data) because AC-F01-5/QA read "naming `collection`" as naming the value.
- Instants are validated with the same ISO-8601 grammar `mergeRecords` parses (2-digit offset or `Z`, optional 1–9 fraction digits, calendar-valid), so nothing the adapter accepts can later make `mergeRecords` throw.
- `close()` uses `db.close({ disableAutoOpen: false })` and `deleteDatabase()` uses `db.delete({ disableAutoOpen: false })`: Dexie's default close disables autoOpen forever, which would break the required "close then reuse re-opens" behaviour.
- No `Date.now()`: the only clock is the injected `now`; the default is `() => new Date().toISOString()` per the card.

## Known Gaps
1. **QA suite `f01-schema.acceptance.test.ts`, 2 body failures (QA-owned harness):** their `afterEach` calls `Dexie.delete(name, { indexedDB: factory })`; the static `Dexie.delete` accepts only a database name (`dexie.ts:447`), so `_deps.indexedDB` is `undefined` and teardown throws `TypeError: Cannot read properties of undefined (reading 'deleteDatabase')` — reported against all 5 tests of that block. Inside that block `await db.table('activities').where('updatedAt').aboveOrEqual(…)` and `second.table('profile').count()` raise `MissingAPIError` for the same `IDBKeyRange` reason as above; those two tests need `IDBKeyRange` (already imported in `f01-fixtures.ts`) passed into their own `new Dexie(name, { indexedDB, IDBKeyRange })`. `applySchema` itself cannot supply it without reaching into Dexie internals. The remaining 164 assertions pass.
2. **`schema.test.ts` carries no source scan.** AC-F01-14's `src` source-scan arm would need `node:fs` (or Vite `?raw`) inside `src/`, which REQ-F01-10 and DR-69 keep forbidden for `packages/storage/src`; the posture is verified by QA's `f01-source-scan` (passing) and by the manual greps below. Not a claim of coverage — flagging the split.
   Manual posture check (production `src/*.ts` only): no `Date.now`, `console.`, `navigator`, `localStorage`, `fetch(`, `XMLHttpRequest`, `@coach/`, `node:`, `zod`; `dexie` imported only by `schema.ts`/`local-adapter.ts`; `fake-indexeddb` only by `*.test.ts`.
3. **`tests/f01/workspace-contract.test.mjs` (5 fails, DR-69 pre-authorized QA-only extension):** `packages/storage` *must stay dependency-free* (`pkg.dependencies`/`devDependencies`/`peerDependencies` `undefined`), `src` exact set 8 → 14, `no module in src imports … a Phase 2 dependency` (flags `dexie` in `local-adapter.ts`), `dexie not allowlisted for packages/storage`, lockfile allowlist. Needs exactly the DR-69 arms (dexie/fake-indexeddb allowlist + 14-file set).
4. **`tests/f04/dependency-contract.test.mjs` (2 fails):** `no query library, Dexie … was added anywhere` and `lockfile importers stay per-importer` — the DR-69 `packages/storage` importer arm must become exactly `{ dexie, fake-indexeddb }`.
5. **`tests/phase-02/f10-storage-adapter-and-merge` (4 fails):** `package.json declares no dependency of any kind`, `src imports nothing outside the package` (`dexie`), `no module uses I/O, network, a clock, randomness, logging or code execution` (`local-adapter.ts must not use indexedDB`), and **`no module uses a dynamic import`**, whose regex matches the contract-mandated member declaration `async import(blob: ExportBlob)` — that arm needs narrowing to real dynamic imports (`await import(`/`= import(`), not a method named `import`, otherwise no conforming `LocalAdapter` can pass. All four are the DR-69 "dependency-free arms retire by positive pinning" set.
6. F02/F03 work not started (per card): no review tables, no persist helper/banner, no `file-export.ts`; `export`/`import` stay placeholder throws and F03 must update the F01 pins in `local-adapter.test.ts`/`index.test.ts`.

## Safety-Critical Code To Review
- **Envelope validation (`assertEnvelope`)** — a hand-written fail-closed guard (no zod in this package per DR-65/E-05-01) over `id`, `schemaVersion`, `createdAt`, `updatedAt`, `deletedAt`; runs before any write; messages name the field path only. Adversarial matrix: empty/non-string id, `0`/`1.5`/`'1'` schemaVersion, `'SECRET-VALUE'`/calendar-invalid/naive instants, `undefined` `deletedAt`; each asserts DB unchanged and no event. Extra own fields (`<script>…`, control chars, 5 000-char string, nested objects) round-trip byte-identically as data; no HTML sink anywhere in `src`.
- **Query guard (`assertListQuery`)** — strict: unknown key ⇒ `RangeError` naming `query.<key>`; `limit` integer 0…10 000, `offset` integer ≥ 0, `ids` string array, `updatedSince` valid instant, `includeDeleted` boolean. Adversarial matrix: `-1`, `1.5`, `10 001`, `1.5` offset, garbage `updatedSince`, non-boolean, non-string ids, unknown key — all with a value-free message.
- **Soft delete** — tombstone bumps `deletedAt` and `updatedAt` to the *same* injected instant (so last-writer-wins in `mergeRecords` prefers it); missing id and repeat delete are silent no-ops (no row, no event, timestamps untouched); no hard-delete path exists.
- **`onChange` isolation** — a throwing listener cannot fail the mutation or suppress later listeners, and nothing is logged (asserted with `console.error/log/warn` spies).
- **Privacy boundary** — no network API, no `console`, no `navigator`/`localStorage` group, no cross-tab channel in `packages/storage/src`; error messages carry field paths, not values (unknown collection names are the one deliberate exception).
- **Lifecycle** — `close()`/`deleteDatabase()` deliberately re-enable Dexie autoOpen; covered by reopen-after-close, delete-then-write and two-adapter isolation/sharing tests.
