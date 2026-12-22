# F03 Developer Report

## Task
F03 — FileExport: export all fourteen collections (`schemaVersion` + `sha256:` checksum), validated
import with dry-run summary, all-or-nothing apply, corrupt/checksum-mismatch rejection with no data
change, export → empty → import equality. Plus `REQ-F03-8` placeholder removal and `B-05-01`.

## Files Changed
- `packages/storage/src/file-export.ts` (new) — `ImportValidationError`, `canonicalExportJson`,
  `checksumOf`, `ImportOptions`, `exportAll`, `importAll`.
- `packages/storage/src/file-export.test.ts` (new) — 27 colocated tests.
- `packages/storage/src/local-adapter.ts` — `STORAGE_FILE_EXPORT_PENDING` removed; `export()` →
  `exportAll(this.#db, this.#now())`, `import(blob)` → `importAll(this.#db, blob)` (never dry-run).
- `packages/storage/src/local-adapter.test.ts` — placeholder block replaced by four delegation tests.
- `packages/storage/src/index.ts` — one added re-export line `./file-export`.
- `packages/storage/src/index.test.ts` — barrel pins 12 → 16 names; `B-05-01` fixed.
- `README.md` — two false claims corrected (see Assumptions/Deviation 2).
- `docs/reports/phase-05/features/F03-file-export-import-dev-report.md` (this file).

Not touched: `tests/**`, `apps/**`, root config/scripts, `package.json`, `pnpm-lock.yaml`.

## How To Run
```sh
pnpm install --frozen-lockfile
pnpm lint && pnpm format:check && pnpm typecheck
pnpm test                       # NODE_ENV unset, then NODE_ENV=production
pnpm build
npx vitest run --project packages/storage
npx vitest run --config tests/phase-05/vitest.config.ts     # QA-owned, isolated
node --test tests/f01/*.test.mjs tests/f04/*.test.mjs tests/f07/*.test.mjs
```

## Tests Added (`packages/storage/src/file-export.test.ts`, 27 tests)
- Export: fourteen keys incl. empty arrays, `schemaVersion === 2`, `exportedAt === now`, checksum
  shape, tombstones + extra own fields verbatim, `id` code-unit sort.
- Canonical/checksum: exact hand-written canonical string (recursively key-sorted, no structural
  whitespace), independent SHA-256 of `canonicalExportJson` computed in the test, permutation
  invariance (record order, object key order), change on any field/`schemaVersion`, `exportedAt`
  and `checksum` excluded, `sha256:` + 64 lowercase hex shape.
- Counters: full add/update/delete/skip matrix (later/earlier/equal `updatedAt`, tombstone over
  live, live over tombstone, tombstone for a missing id), empty-DB import, one record in each of
  the fourteen collections, totals = record count.
- Dry run: same counters as the real import, no write, `verno`/table count unchanged, export
  checksum identical before/after.
- Validation matrix (52-equivalent arms): non-object/`null`/array/truncated JSON text,
  missing/non-integer/0/3 `schemaVersion`, v1-shaped blob rejected by the five missing collection
  keys, malformed + mismatched + uppercase-hex checksum, invalid `exportedAt`, missing/extra/
  non-array collection, non-object record, every F01 envelope violation by field path, duplicate
  id — each asserting **field paths only** and that a sentinel payload never appears in `.issues`
  or the message, and that existing data is byte-identical afterwards (export equality).
- Atomicity: injected `put` failure on the **second** record → original error re-thrown by identity,
  no partial rows in any collection, export unchanged; plus a non-cloneable payload case.
- Round trip: export → `deleteDatabase()` → import → export: same checksum, deep-equal collections,
  tombstones, XSS/control-character/5 000-char payloads; empty DB round trip; volume 500 records
  × 14 collections (7 000) export + dry-run + import.
- `local-adapter.test.ts`: `export()` envelope/all-collections/verbatim/sorted; `import()` counters;
  adapter round trip with `deleteDatabase()`; checksum-mismatch rejection leaves `export()` equal.

## Commands Run
| Command | Result | Evidence (last lines) |
|---|---|---|
| `pnpm install --frozen-lockfile` | PASS | `Lockfile is up to date, resolution step is skipped` / `Already up to date` / `Done in 617ms` |
| `pnpm lint` | PASS | `eslint .` → no output, exit 0 (first run flagged QA-owned `tests/phase-05/f03…/f03-import-counters.acceptance.test.ts`; re-run clean) |
| `pnpm format:check` | PASS | `All matched files use Prettier code style!` (first run flagged 5 QA-owned f03 files; re-run clean) |
| `pnpm typecheck` | PASS | **8** `Done` (agent, api, coach-engine, fitness, planner, shared, storage, web) |
| `pnpm test` (`NODE_ENV` unset) | PASS | `Test Files 69 passed (69)` / `Tests 2094 passed (2094)` |
| `NODE_ENV=production pnpm test` | PASS | `Test Files 69 passed (69)` / `Tests 2094 passed (2094)` |
| `pnpm build` | PASS (baseline) | `dist/assets/index-ByYKfX4s.js 348.71 kB │ gzip: 108.40 kB`, `precache 7 entries (348.36 KiB)` = `DR-71` pinned baseline, unchanged |
| `npx vitest run --project packages/storage` | PASS | 8 files / **168** tests (incl. `file-export.test.ts` 27) |
| `npx vitest run --config tests/phase-02/vitest.config.ts` | PASS | 47 files / **2372** tests |
| `npx vitest run --config tests/phase-05/vitest.config.ts` | 551/553 | 29 files, 2 failed — **both QA fixture bugs, see Known Gaps 1** |
| `node --test tests/f04/*.test.mjs` | PASS | 122/122, `# fail 0` |
| `node --test tests/f07/*.test.mjs` | PASS | 56/56 (`# fail 0`) |
| `node --test tests/f01/workspace-contract.test.mjs` | PASS | 58/58 |
| `node --test tests/f01/scope-boundary.test.mjs` | PASS | 7/7 |
| phase-02 node suites (`node --test --test-concurrency=1`, per file) | 266 pass / 3 fail | only `f11-readme-phase2.test.mjs` red (16/19): its two stale-claim arms, see Known Gaps 2; `f01…f10` suites all `# fail 0` |
| `node --test tests/f01/clean-clone.test.mjs` | PASS | 13/13 (`# fail 0`) — `tests/f01` total **78/78** |
| `node --test tests/phase-05/f03…/f03-source-scan.test.mjs` | PASS | 29/29 |
| `node --test tests/phase-05/f03…/f03-readme.test.mjs` | PASS | 10/10 |
| `node --test tests/phase-02/f11-readme-phase2-refresh/f11-readme-phase2.test.mjs` | **FAIL 3** | see Assumption 8 / Known Gaps 2 (QA adaptation required) |
| Bite proof `B-05-01`: guarded literal + `write` restored, directive removed → `tsc --noEmit` | exit **0** | directive kept + `write` restored → `TS2578 Unused '@ts-expect-error' directive` (proves `write` is the only cause) |

## Assumptions
1. **Canonical form.** "Object keys sorted recursively" is applied to the **top-level** object too, so
   the canonical JSON starts `{"collections":…,"schemaVersion":2}`. This matches the QA fixtures'
   independent `independentCanonicalJson` (node `createHash`) byte for byte — the cross-implementation
   arms pass. `exportedAt`/`checksum` excluded.
2. **Checksum runtime.** `globalThis.crypto.subtle` (browser + Node 20+, the repo's `engines` floor);
   no `node:crypto` in `src`. If `subtle` is missing the module **throws** instead of writing an
   unverifiable file.
3. **Instant grammar duplicated.** `file-export.ts` carries the same private `parseInstantMs` as
   `local-adapter.ts`. Exporting it (or adding a shared module) would change the QA-pinned exact
   `src` file set (16) / runtime surface (16), so the guard is duplicated verbatim instead. A future
   refactor can consolidate once the pins allow it.
4. **Read path.** `exportAll` reads through `db.open()` + `backendDB()` + a raw single-store
   `getAll()` (the accepted `B-05-04` seam) because an injected `IDBFactory` cannot carry
   `IDBKeyRange`; `importAll` uses `get`/`put` only. `local-adapter.test.ts` proves the whole
   delegation path with an injected factory and **no** `IDBKeyRange`.
5. **No events on import.** `importAll` has no listener handle, so a real import emits no `onChange`
   (the card only forbids events for dry-run/rejected/rolled-back imports; nothing requires them).
6. **Skipped rows are not re-written** (the stored bytes stay untouched) and imported records are
   stored verbatim, extra own fields included.
7. **`importAll` options** are internal: `dryRun !== true` (including `undefined`) is a real import.
8. **Deviation 1 — `README.md` (REQ-F03-10):** two claims were false, not one: (a) "Exists now" said
   "No database adapter implementation yet"; (b) "Does not exist yet" listed "local database and
   export/import" as future work. Both were corrected (one bullet each). QA's own `f03-readme.test.mjs`
   requires exactly these two corrections, so the card's "at most one bullet" is read as one bullet
   per block; PM should confirm at the gate.
9. **Test-only `IDBKeyRange`.** `file-export.test.ts` passes `fake-indexeddb`'s `IDBKeyRange` to its
   harness so assertions can use `toArray()`/`count()`; no production module imports it.
10. The volume test carries an explicit 30 s timeout (7 000 writes through `fake-indexeddb` under the
    full parallel root run): a duration boundary, not a lowered assertion.

## Known Gaps
1. **QA-owned F03 fixture bugs (2 reds in the phase-05 isolated runner).** Root cause is one omission
   in `tests/phase-05/f03-file-export-import/f03-fixtures.ts`: `makeRecordFor(collection, id)` takes
   **no** `overrides` parameter, so the third argument silently does nothing.
   - `f03-atomicity…` › "applies neither an update nor a tombstone from the rolled-back import":
     `makeRecordFor(name, id, { updatedAt: STORED_AT })` is ignored → the seeded rows carry the
     default `09:30` instant, the assertion expects `09:00`. Rollback is **not** at fault (the same
     file's bite-control arm proves the rolled-back rows are absent: `added: 14`).
   - `f03-checksum…` › "is JSON with no whitespace at all": the fixture payload is `'a b\tc'`, so the
     **data** contains a space and `not.toMatch(/\s/)` cannot pass; "no whitespace" is about
     structural whitespace (`JSON.stringify(JSON.parse(x)) === x` is the right form).
   - Suggested QA fix (one line + one assertion): add `overrides: Partial<TestRecord> = {}` to
     `makeRecordFor` and forward it to `makeReviewRecord`/`makeRecord`.
   Also noted (not fixed, QA-owned): `f03-fixtures.ts` imports `node:crypto` — fine for a QA suite,
   but the storage `src` scan is what pins the production posture.
2. **`tests/phase-02/f11-readme-phase2-refresh/**` needs its pre-authorized adaptation (`DR-69 B`).**
   Two arms now conflict with the corrected README:
   - `checkWhatExists` requires the "Does not exist yet" training bullet to contain `local database`
     (line ~677, `training bullet lost local database`) — the opposite of QA's
     `f03-readme.test.mjs` arm 3;
   - the negative control at ~1065 uses the old training bullet as its mutation anchor
     (`mutation anchor missing in README`).
   Both are point-in-time Phase-2 facts that Phase 5 falsifies; QA's `f03-readme` copy is the current
   authority. Nothing is weakened by removing the two stale expectations (bite control retained by
   keeping the `schemas/units/storage contracts` negation arm).
3. **`B-05-04`** (`backendDB()` + raw `getAll()`) is now also on the export path; exercised over all
   fourteen collections by the round-trip and volume tests.
4. `B-05-01` is closed: the guarded literal is non-assignable **only** because `write` is missing
   (bite proof above), and the file keeps exactly one `@ts-expect-error` at that statement, as the
   `DR-69 B` scan arm requires.

## Safety-Critical Code To Review
- **`importAll` validation is the only external-input path** (a JSON file the owner may have tampered
  with or corrupted): fail-closed, field paths only, `schemaVersion` range with **no** forward
  migration, all fourteen collection keys required, checksum recomputed before any write.
- **Atomicity/rollback** (one `rw` transaction over all fourteen stores; the injected-failure test
  proves no partial rows and the original error is re-thrown by identity).
- **Privacy/XSS**: no network, no `console`, no filesystem/`node:` in `src`; hostile payloads
  (`<script>`, `</script>`, control characters, 5 000-char strings) round-trip as inert data and
  never appear in `.issues` or error messages.
- **Property-angle suggestions for QA**: any mutation of `collections`/`schemaVersion` must change the
  checksum; any rejected blob must leave `export()` byte-identical; a dry run followed by a real
  import must report identical counters.
