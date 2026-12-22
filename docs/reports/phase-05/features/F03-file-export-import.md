# F03 — FileExport: export all collections, validated import, dry-run, round-trip

## Goal
Deliver the build plan's FileExport: `export()` writes every collection into one JSON blob carrying
`schemaVersion` and a checksum; `import()` validates the file, supports a dry-run summary
("will add 12, update 3"), applies all-or-nothing, and rejects a corrupt or checksum-mismatched file
with **no** change to existing data. Export → empty database → import must reproduce the data exactly.

## Spec References
- `COACH_APP_BUILD_PLAN_V2.md` Phase 4 prompt sentence 2 and acceptance ("export/import round-trip
  test passes"); `COACH_APP_REVIEW_SPEC.md` §8 ("Export/import keeps all review data, and nothing
  leaves the device").
- `DR-16` (storage structural typing), `DR-65` (no `zod`/no shared link in `packages/storage`),
  `DR-66`/`DR-67` (F01/F02 defaults, unchanged here), `DR-68` (**E-05-01** validation mechanism),
  `DR-69` (pre-authorized pins).

## Requirements
- **REQ-F03-1 — export.** `LocalAdapter.export()` returns an `ExportBlob` with
  `schemaVersion === STORAGE_SCHEMA_VERSION` (2), `exportedAt === now()`, `checksum` per REQ-F03-2, and
  `collections` containing **all fourteen** `COLLECTION_NAMES` keys (empty arrays included), every
  record verbatim (tombstones included, extra own fields kept), records sorted by `id` code-unit.
- **REQ-F03-2 — checksum.** `checksumOf(blob)` = `'sha256:' + 64 lowercase hex` of the UTF-8 SHA-256 of
  `canonicalExportJson(blob)`, where the canonical form is `JSON.stringify` of
  `{ schemaVersion, collections }` with **object keys sorted recursively**, arrays kept in stored order
  and no whitespace. `exportedAt` and `checksum` are excluded. The value is identical for equal data
  regardless of insertion order, object key order, or platform, and changes if any record, field or
  `schemaVersion` changes.
- **REQ-F03-3 — import semantics.** `importAll(db, blob, { dryRun })` → `ImportResult`
  `{ added, updated, deleted, skipped }` with these exact rules per record, after validation:
  no existing row with that id → `added`; existing row and incoming `updatedAt` **later** than the
  stored one → `deleted` when the incoming record is a tombstone, otherwise `updated`; existing row and
  incoming `updatedAt` earlier or equal → `skipped`. `added + updated + deleted + skipped` equals the
  number of records in the blob.
- **REQ-F03-4 — dry-run.** `{ dryRun: true }` returns the same counts with **no** write, no schema
  change, no `onChange` event; `export()` before and after is identical (same checksum).
- **REQ-F03-5 — validation, fail-closed.** Rejects with `ImportValidationError`
  (`.name = 'ImportValidationError'`, `.issues: readonly string[]` of **field paths only**, never
  record values, never data): non-object input; missing or non-integer `schemaVersion`; `schemaVersion`
  `< 1` or `> STORAGE_SCHEMA_VERSION` (no forward migration); missing/malformed `checksum`
  (not `sha256:` + 64 hex) or a mismatch against the recomputed value; `exportedAt` not a valid instant;
  `collections` not an object, missing/extra collection key, a collection value that is not an array;
  a record that is not an object; an envelope field that violates the F01 rules (REQ-F01-4); the same
  `id` twice in one collection. Validation completes **before any write**.
- **REQ-F03-6 — atomicity and corrupt-file safety.** All writes happen in one Dexie transaction over the
  written tables; any error during the write phase rolls the whole import back, re-throws, and leaves
  **existing data byte-identical** (proven by export equality) with no change events. A corrupt or
  checksum-mismatched blob therefore never mutates data — the only intentional corruption in this phase
  is a fixture copy outside the repo/DB.
- **REQ-F03-7 — round-trip equality.** `export()` → `deleteDatabase()` → `importAll(…, { dryRun: false })`
  → `export()` yields the same `checksum` as the first export and deep-equal `collections`
  (fourteen collections, tombstones and review payloads included).
- **REQ-F03-8 — placeholder removal.** `LocalAdapter.export`/`import` delegate to the new module;
  `STORAGE_FILE_EXPORT_PENDING` is removed with its F01 pins updated in `local-adapter.test.ts` inside
  this feature.
- **REQ-F03-9 — posture.** No new dependency, no `@coach/shared` link, no `zod`; `file-export.ts` keeps
  hand-written fail-closed guards per `DR-68`/**E-05-01** (an owner override to `zod` changes internals
  only, never this card's behaviour); no network API, no `console`, no filesystem access, nothing
  leaves the device.
- **REQ-F03-10 — README (conditional).** `README.md` is edited **only if** an existing claim becomes
  false; the permitted change is at most one bullet in the "what exists" section, and the
  `tests/phase-02/f11-*` / `tests/f07` README guards stay green (adaptation pre-authorized, `DR-69`).

## Scope In
`packages/storage/src/file-export.ts` + `file-export.test.ts`, edits to
`packages/storage/src/{local-adapter,index}{,.test}.ts`, and `README.md` only under REQ-F03-10.

## Scope Out
UI/import screens, drag-and-drop, Drive upload, encryption or password-protected exports, streaming for
huge files, compression, CSV import (JSON only), forward migrations of a future `schemaVersion`, any
dependency, root config/scripts, `@coach/shared` link.

## Interface Contract
```ts
// packages/storage/src/file-export.ts
export class ImportValidationError extends Error {
  readonly name: 'ImportValidationError';
  readonly issues: readonly string[]; // field paths only
}
export function canonicalExportJson(blob: Pick<ExportBlob, 'schemaVersion' | 'collections'>): string;
export function checksumOf(blob: Pick<ExportBlob, 'schemaVersion' | 'collections'>): Promise<string>; // 'sha256:<64 hex>'
export interface ImportOptions { dryRun?: boolean }
export function exportAll(db: Dexie, now: string): Promise<ExportBlob>;
export function importAll(db: Dexie, blob: unknown, options?: ImportOptions): Promise<ImportResult>;

// LocalAdapter (REQ-F03-8)
export(): Promise<ExportBlob>;              // exportAll(this.db, this.now())
import(blob: ExportBlob): Promise<ImportResult>; // importAll(this.db, blob) — never dry-run here
```
`src/index.ts` adds one relative re-export line (`./file-export`) and drops
`STORAGE_FILE_EXPORT_PENDING`. Predicted runtime surface **12 → 16** names
(−`STORAGE_FILE_EXPORT_PENDING`, +`ImportValidationError`, `canonicalExportJson`, `checksumOf`,
`exportAll`, `importAll`); `packages/storage/src` grows **14 → 16** files. QA reports both **as
measured**.

## Allowed Files
- `packages/storage/src/file-export.ts`, `packages/storage/src/file-export.test.ts`
- `packages/storage/src/local-adapter.ts`, `packages/storage/src/local-adapter.test.ts`
- `packages/storage/src/index.ts`, `packages/storage/src/index.test.ts`
- `README.md` (only under REQ-F03-10)
- QA-owned (never edited by the developer): `tests/f01/workspace-contract.test.mjs`,
  `tests/phase-02/f10-storage-adapter-and-merge/**`,
  `tests/phase-02/f01-record-envelope-and-ulid/f01-workspace-manifest.test.mjs` (**added at the F02
  gate**, `DR-71` — the `G-05-02-01` card omission; the storage lockfile-importer and
  `DEPENDENCY_FREE_PACKAGES` arms live there), `tests/phase-02/f11-readme-phase2-refresh/**`
  (only if REQ-F03-10 applies), `tests/f07/**` (only if REQ-F03-10 applies),
  `apps/web/src/source-scan.test.ts`, `tests/phase-05/vitest.config.ts`,
  `tests/phase-05/f03-file-export-import/**` — pre-authorized by `DR-69`; report per-assertion diffs.
  **Gate directive (`DR-71`):** QA also runs the **whole** `tests/f04` suite (expected **122/122**,
  the F01-gate number), not only `dependency-contract.test.mjs` (9).

## Acceptance Criteria
| Id | Criterion | Planned test |
|---|---|---|
| AC-F03-1 | `export()` covers all fourteen collections (empty arrays included), tombstones and extra fields verbatim, `id`-sorted, `schemaVersion === 2`, `exportedAt === now()` | `file-export.test.ts` + QA `f03-export` |
| AC-F03-2 | `checksumOf` matches an independently computed SHA-256 of the canonical JSON; canonical form is permutation-invariant (record order, object key order) and changes on any data/`schemaVersion` change; `exportedAt`/`checksum` excluded | `file-export.test.ts` + QA `f03-checksum` |
| AC-F03-3 | `importAll` counters follow REQ-F03-3 exactly for add/update/delete/skipped, including later/earlier/equal `updatedAt` on both sides and tombstone↔live transitions; totals equal the record count | `file-export.test.ts` + QA `f03-import-counters` |
| AC-F03-4 | Dry-run returns the same counts as the real import, writes nothing, emits no events, and leaves the export checksum unchanged | `file-export.test.ts` + QA `f03-dry-run` |
| AC-F03-5 | Validation matrix (non-object, bad/missing/too-new `schemaVersion`, malformed/mismatched `checksum`, bad `exportedAt`, missing/extra collection key, non-array collection, non-object record, invalid envelope, duplicate id) → `ImportValidationError` with field paths only; **no** record value or user data in `.issues`/message | `file-export.test.ts` + QA `f03-validation` |
| AC-F03-6 | Corrupt and checksum-mismatched blobs are rejected and **existing data is byte-identical afterwards** (export equality, row counts, no change events) | QA `f03-corrupt-reject` |
| AC-F03-7 | Write-phase failure (injected on the n-th record) rolls the whole import back: no partial rows in any collection, original error re-thrown, no events | `file-export.test.ts` + QA `f03-atomicity` |
| AC-F03-8 | Export → `deleteDatabase()` → import → export gives the same checksum and deep-equal collections (14 collections, tombstones, review payloads with nested arrays and hostile text) | QA `f03-round-trip` |
| AC-F03-9 | `LocalAdapter.export`/`import` delegate correctly; `STORAGE_FILE_EXPORT_PENDING` removed everywhere; the F01 pin is updated inside this feature | `local-adapter.test.ts` + QA `f03-placeholder-removed` |
| AC-F03-10 | Posture: no new dependency/`@coach/shared`/`zod`/`node:`/network/`console` in `packages/storage/src`; import file validation is the only external-input path and it is fail-closed | QA `f03-source-scan` |
| AC-F03-11 | Volume/boundary: 500 records in each of 14 collections export + dry-run + import correctly; an empty database exports fourteen empty arrays with a valid checksum | `file-export.test.ts` + QA `f03-volume` |
| AC-F03-12 | README (only if REQ-F03-10 applies): no false claim remains, `tests/phase-02/f11-*` and `tests/f07` green | QA `f03-readme` (conditional) |

## Required Test Coverage
- **Happy path**: export, dry-run, import, re-export over populated and empty databases.
- **Boundaries**: zero records, duplicate `updatedAt` ties, tombstone for a missing id (`added`),
  live record over a tombstone (`updated`), `limit`-free full export, second-precision instants,
  `schemaVersion` `3` (rejected — no forward migration) and `schemaVersion` `1` (the integer itself is
  in range, so the file is rejected by the missing-collection-key rule: a v1 blob carries only the nine
  base collections and REQ-F03-5 requires all fourteen).
- **Invalid input**: the whole AC-F03-5 matrix plus truncated JSON text, `null`, arrays at the top
  level, `collections` with one key missing and with one unknown key.
- **Failure modes**: injected write failure (rollback), checksum valid but body tampered (mismatch),
  `deleteDatabase()` mid-flow, import into a database that already holds newer records (`skipped`).
- **Security/XSS**: notes carrying `<script>`, `</script>`, control characters and 5 000-char strings
  survive export/import verbatim as data and are never interpreted; `.issues` contains no payload.
- **Privacy invariants**: no network API, no `console`, no filesystem/`node:` access, error messages
  carry paths only — nothing leaves the device.
- **Offline / 375 px**: no UI in this feature; the suite runs with no network.
- **Regression**: `tests/f01`, `tests/f04`, `tests/phase-02/f10-…` green after the pins; `pnpm test`
  green under four `NODE_ENV` values; root build unchanged.

## Risks / Notes
- **E-05-01 (`DR-68`)** is the only open escalation: `AGENTS.md` prefers `zod` for external files while
  `packages/storage` is kept `zod`-free. The recorded default is hand-written fail-closed guards with
  field-path-only issues; all ACs are mechanism-neutral, so an owner override changes internals only.
- The checksum must be computed over a canonical form including `sha256:` typing, or every re-export
  would differ; `exportedAt` must stay outside the hash or the round-trip equality assertion is
  meaningless — both are QA bite controls.
- `crypto.subtle.digest` availability: the module must work in the browser and under Vitest; the
  developer uses `globalThis.crypto.subtle` (available in Node 20+) and documents the requirement in
  the dev report; no `node:crypto` import in `src` (REQ-F03-9).
- If a needed edit falls outside the Allowed Files, stop and report (`DR-10` rule 1).
