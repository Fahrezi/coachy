# F03 Test Report

## Scope
F03 — FileExport: `export()` of all fourteen collections with `schemaVersion` + `sha256:` checksum,
validated import with dry-run summary, all-or-nothing apply, corrupt/checksum-mismatch rejection with
no data change, export → empty → import equality; `REQ-F03-8` placeholder removal and `B-05-01`.
Verified against `docs/reports/phase-05/features/F03-file-export-import.md` (AC-F03-1 … AC-F03-12),
`DR-65`/`DR-68`/`DR-69`/`DR-71`.

## Environment
- Node `v22.19.0`, pnpm `10.18.0`.
- branch/commit: `phase-05-local-database`, HEAD `cdef174` (`[F02]`), F03 work uncommitted on purpose.
- clean clone: no — the single fresh-clone re-check stays folded into the phase end (`DR-69 D`).
- QA suite: `tests/phase-05/f03-file-export-import/**` (10 files / **152** tests) + 2 `node --test`
  scans; isolated runner `tests/phase-05/vitest.config.ts` (`DR-69 A`).
- Test data synthetic only: fixed clock (`2026-12-06T10:00:00.000Z`), fixed instant table, fresh
  in-memory `IDBFactory` per test, no network, no sleeping, no real health data.
- Files this QA round touched (QA-owned only): `tests/phase-05/f03-file-export-import/f03-atomicity.acceptance.test.ts`,
  `…/f03-checksum.acceptance.test.ts`, `tests/phase-02/f11-readme-phase2-refresh/f11-readme-phase2.test.mjs`,
  `tests/phase-05/f01-dexie-local-adapter/f01-source-scan.test.mjs`,
  `tests/phase-05/f02-review-tables-migrations-persist/f02-source-scan.test.mjs`.
  No production, config, script, PM or gate file was modified; no `.openidea/` or taste file touched;
  no git/deploy/secret command was run.

## Acceptance Evidence
| Criterion | Test or command | Result | Evidence |
|---|---|---|---|
| AC-F03-1 (all 14 collections, empty arrays, tombstones/extras verbatim, `id`-sorted, `schemaVersion` 2, `exportedAt === now()`) | `f03-export.acceptance.test.ts` (15) | PASS | 29 files / 553 tests ×2 phase-05 runner; empty DB → 14 empty arrays + valid checksum; `CODE_UNIT_IDS` order `0,A,Z,_,a,b` |
| AC-F03-2 (independent SHA-256 of canonical JSON, permutation-invariant, excluded fields, no structural whitespace) | `f03-checksum.acceptance.test.ts` (21) | PASS | cross-implementation arm: `checksumOf` = `independentChecksum` (node `createHash`) on empty/full DB; `CHECKSUM_PATTERN` `^sha256:[0-9a-f]{64}$` |
| AC-F03-3 (add/update/delete/skip matrix, later/earlier/equal `updatedAt`, tombstone↔live, totals = record count) | `f03-import-counters.acceptance.test.ts` (13) | PASS | `added 2 / updated 2 / deleted 2 / skipped 4`; equal instant never resurrects a tombstone; offset-aware instant comparison |
| AC-F03-4 (dry run = same counts, no write, no event, checksum unchanged) | `f03-dry-run.acceptance.test.ts` (11) | PASS | export byte-identical before/after, schema version and table count unchanged, `events.events === []` |
| AC-F03-5 (validation matrix → `ImportValidationError`, field paths only, no values) | `f03-validation.acceptance.test.ts` (52 generated arms) | PASS | every arm asserts `name === 'ImportValidationError'`, non-empty `.issues`, `SENTINEL`/`<script>`/5 000-char note never in issues or message; DB byte-identical after each rejection |
| AC-F03-6 (corrupt/mismatched reject, existing data byte-identical, no events) | `f03-corrupt-reject.acceptance.test.ts` (6) | PASS | 12 corrupt variants (zeroed/mismatched/absent checksum, tampered body, truncated JSON, byte-mangled, extra/missing collection key, duplicate id, blanked `exportedAt`, `schemaVersion` 3) each rejected; export checksum + canonical bytes unchanged; DB usable afterwards |
| AC-F03-7 (write-phase failure rolls back, original error re-thrown, no events) | `f03-atomicity.acceptance.test.ts` (6) | PASS | injected 1st / 9th write / named collection → error by identity, 14 collections unchanged, no partial row, zero `onChange`; bite control: same blob imports cleanly once the injection is gone |
| AC-F03-8 (export → `deleteDatabase()` → import → export: same checksum, deep-equal) | `f03-round-trip.acceptance.test.ts` (6) | PASS | adapter and module paths; tombstones + nested review payloads + hostile text byte-identical; re-import idempotent (all `skipped`) |
| AC-F03-9 (`LocalAdapter.export`/`import` delegate; placeholder removed everywhere; F01 pin updated) | `f03-delegation.acceptance.test.ts` (15) + `f01-source-scan.test.mjs` (36) | PASS | barrel = exactly 16 names, identity-equal to `file-export` module; `'STORAGE_FILE_EXPORT_PENDING' in barrel === false`; adapter `import()` never dry-runs |
| AC-F03-10 (posture: no dep/`@coach/shared`/`zod`/`node:`/network/`console`) | `node --test tests/phase-05/f03-file-export-import/f03-source-scan.test.mjs` (29) ×2 | PASS | `# pass 29 # fail 0` both runs; exact 16-file `src` set; `crypto.subtle` positively pinned as the only crypto access; no UI wiring (`apps/web` mentions no FileExport token) |
| AC-F03-11 (volume 500×14 + empty-DB boundary) | `f03-volume.acceptance.test.ts` (7) | PASS | 7 000 records export → dry run → import → re-export identical; immediate re-import skips 7 000; empty and single-record boundaries |
| AC-F03-12 (README truthful, `f11`/`f07` guards green) | `node --test tests/phase-05/f03-file-export-import/f03-readme.test.mjs` (10) ×2, `tests/phase-02/f11…` (19), `tests/f07` (56) | PASS | `# pass 10 # fail 0` ×2; f11 19/19; f07 56/56; no "local database and export/import" claim, no "No database adapter implementation yet", privacy claim retained |

## QA-owned test fixes this round (no production change, `DR-69 E`)
Items 1–2 were defects in **my** F03 suite (they are the developer's two reported reds), items 3–4 are
pre-existing stale Phase-05 F01/F02 pins surfaced by running the whole phase-05 `node --test` surface.
Nothing was weakened anywhere.

1. `f03-atomicity…` › "applies neither an update nor a tombstone from the rolled-back import" — the arm
   asserted `updated.note === undefined`, which is false for the five review tables: their seeded rows
   legitimately carry a `note` (`REVIEW_PAYLOADS.runReviews.note === 'Felt steady throughout.'`). The
   `makeRecordFor(collection, id, overrides)` third argument already forwards to both
   `makeRecord`/`makeReviewRecord` in the delivered fixture (verified: the `updatedAt` arm now holds).
   **Before → after:** `expect(updated.note).toBeUndefined()` → `expect(updated.note).not.toBe('updated')`
   **plus** `expect(updated).toEqual(seeded[name][0])` and `expect(tombstoned).toEqual(seeded[name][1])`
   (full-row identity, strictly stronger than two field checks).
2. `f03-checksum…` › "is JSON with no whitespace at all" — unsatisfiable by construction: the fixture
   payload `'a b\tc'` puts whitespace **in the data**, which REQ-F03-1/REQ-F03-7 require verbatim.
   **Before → after:** `expect(canonical).not.toMatch(/\s/)` →
   `expect(structureOnly).not.toMatch(/\s/)` where `structureOnly = canonical.replace(/"(?:[^"\\]|\\.)*"/g, '""')`
   (no whitespace outside string literals), plus `JSON.stringify(JSON.parse(canonical)) === canonical`
   (no pretty-printing), plus `"note":"a b\tc"` present with the payload re-parsed verbatim.
3. **`tests/phase-05/f01-…/f01-source-scan.test.mjs` — 4 stale F01-scope arms** (pre-existing; found by
   running the whole phase-05 `node --test` surface, which is part of "phase-05 full"):
   - `schema.ts declares the four contracted exports` pinned `STORAGE_SCHEMA_VERSION = 1`; F02 (`DR-67`)
     raised it to `2`. **Before → after:** `= 1\b` → `= 2\b` (still the exact literal, no range).
   - `indexedDB is referenced only in local-adapter.ts, …` counted the bare token `globalThis` and failed
     on the fail-closed error **string** in `file-export.ts` (`'storage: SHA-256 checksums require
     globalThis.crypto.subtle'`). **Before → after:** "at most one `globalThis` token" →
     "exactly one `globalThis.crypto` **outside string literals**", plus "no other `globalThis.*` read"
     and "no `indexedDB`" (stricter: the previous arm only capped the count).
   - `declares no review collection name in any production module` — F02 puts the five names in
     `types.ts`. **Before → after:** "nowhere" → "exactly in `types.ts` and in none of the other seven
     modules" (owner split, `REVIEW_COLLECTION_NAMES` included), so a review name in any other module
     still fails.
   - `a colocated test names the review collections only to pin their absence (DR-03)` — F02/F03 make
     six colocated suites legitimately name them. **Before → after:** allowlist `['types.test.ts']` →
     exact `['file-export.test.ts','index.test.ts','local-adapter.test.ts','migrations.test.ts','schema.test.ts','types.test.ts']`
     (so `adapter.test.ts` and `merge.test.ts` must stay free of them, and a new file fails); the retired
     `expect(COLLECTION_NAMES).not.toContain(reviewCollection)` assertion → the Phase-02 positive pin
     `expect(COLLECTION_NAMES).toContain(name)` **plus** the retained negative bite control
     `expect(REVIEW_COLLECTION_NAMES).not.toContain(base)`; per-name occurrences pinned at exactly 2
     (review list + `slice(9)` pin) instead of exactly 1.
4. **`tests/phase-05/f02-…/f02-source-scan.test.mjs` — 1 stale barrel arm**:
   `re-exports exactly ./types, ./adapter, ./merge and the three F01 modules` listed six specifiers;
   F03 adds `./file-export`. **Before → after:** exact list of 6 → exact list of 7 (still
   `deepStrictEqual`, so a missing or extra module fails), arm renamed.
   Measured after the fixes: `f01-source-scan` **36/36**, `f02-source-scan` **49/49** (`DR-71` recorded
   47 at F02), `f02-persist-banner` 24/24, `f03-source-scan` 29/29, `f03-readme` 10/10 — 148/148 ×2.

## DR-69 B pre-authorized pin updates (per-assertion before → after)
Nothing deleted in the sense of losing coverage; every retired expectation is replaced by an equal or
stricter positive pin, and every bite control is kept.

**`tests/f01/workspace-contract.test.mjs`** (58/58)
- exact flat `src` set 14 → 16 (`+file-export.ts`, `+file-export.test.ts`), arm renamed F01→F03.
- barrel re-export loop 6 → 7 modules (`+file-export`).
- import allowlist: `'file-export.ts': ['dexie']`, `'file-export.test.ts': ['dexie','fake-indexeddb','vitest']` (exact sets).
- `dexie` production importers `[local-adapter, migrations, schema]` → `[file-export, local-adapter, migrations, schema]`; full list `+file-export.test.ts`; `fake-indexeddb` importers `+file-export.test.ts`.

**`tests/phase-02/f10-…`** (`f10-barrel` 9 + `f10-source-scan` 34)
- barrel runtime surface 12 → 16: `−STORAGE_FILE_EXPORT_PENDING`, `+ImportValidationError`, `+canonicalExportJson`, `+checksumOf`, `+exportAll`, `+importAll`; `toHaveLength(12)` → `(16)`; identity arm rewired to the five new names **plus** `'STORAGE_FILE_EXPORT_PENDING' in localAdapter === false`.
- source scan: `MODULES +file-export.ts`, `COLOCATED_TESTS +file-export.test.ts`, `DEXIE_MODULES` 3 → 4, new `PURITY_EXEMPTIONS['file-export.ts'] = [Dexie, crypto]` with a **new positive pin** ("the sanctioned crypto access is the subtle digest API", `crypto . (?!subtle)` forbidden, no `node:crypto`/`createHash`, every other module must not mention `crypto`), barrel re-export loop `+file-export`, layout arm renamed.

**`tests/phase-05/f01-…`** (`f01-barrel` 9, `f01-export-pending` 6, `f01-source-scan` 35)
- surface 12 → 16 with the same five names and identity arms (added test: "F03 replaced the retired placeholder with the FileExport surface, by identity").
- `f01-export-pending`: the six F01 placeholder arms are re-pinned as positive behaviour (no placeholder export/message, `export()` returns a real blob, `import()` applies, 14 keys incl. empty, rejected import writes nothing).
- source scan: 14 → 16 files, `DEXIE_MODULES` 3 → 4, `STORAGE_FILE_EXPORT_PENDING` arm inverted to a delegation pin (`from './file-export'`, `exportAll(`, `importAll(`), **`FORBIDDEN` loses the blanket `[/\bcrypto\b/]` entry** and is replaced by the stricter dedicated crypto arm above (`getRandomValues`/`randomUUID` and every other entry stay byte-identical); `SANCTIONED_SUBTLE` neutralises the single sanctioned access for every other sweep. `@ts-expect-error` stays pinned to exactly one directive at the `missingWrite` statement.

**`tests/phase-05/f02-…`** (`f02-collections` 16, `f02-review-round-trip` 6, `f02-source-scan` 47)
- surface 12 → 16 + negative placeholder arm.
- the F02 "export/import still throw the F01 placeholder" arm → "exports the review tables and round-trips them through import" (`added: 1`, read-back equals exported row) + "export writes nothing and emits no event".
- source scan: 14 → 16 files, `DEXIE_MODULES` 4, `BARREL_MODULES` 7, crypto arm as above.

**`tests/phase-02/f11-readme-phase2-refresh/f11-readme-phase2.test.mjs`** (19/19)
- `checkWhatExists`: the required-missing entry `['local database', /local database/i]` is **inverted** into the forbidden-claims list (`local database`, `export/import`): a README that re-declares delivered work missing now fails. All other labels (activity import, check-ins, rule engine, onboarding, dashboard, future-paces, demo-data generator, Phases 5–11 range, schemas/units/storage negation) unchanged.
- negative control: the mutation anchor moved from the retired Phase-2 training bullet to the current one; the injected false claim is unchanged, and the arm now additionally asserts the problem list **names** the injected claims (`schemas|units|storage contracts`, `local database`, `export/import`).

**`tests/phase-05/f01-…/f01-source-scan.test.mjs` + `tests/phase-05/f02-…/f02-source-scan.test.mjs`** — the
five stale arms described in "QA-owned test fixes" items 3–4 (`STORAGE_SCHEMA_VERSION` 1→2, the
`globalThis.crypto` count, the review-name owner split, the colocated allowlist, the barrel specifier
list 6→7). After the re-pin: 36/36 and 49/49, `# fail 0` ×2.

## Extra Checks
- security/XSS: `<script>`, `</script><img onerror>`, `javascript:`, control characters and 5 000-char values round-trip as inert data (`f03-export`, `f03-round-trip`, `f03-volume`); `.issues`/message never contain the `SENTINEL`, an id, a payload or a record value (`f03-validation`, all 52 arms).
- failure modes: truncated JSON, non-JSON text, empty string, NUL-suffixed bytes, extra/missing collection key, duplicate id, future `schemaVersion`, missing/mismatched/uppercase-free checksum, injected write failure on the 1st/9th/named write — all rejected or rolled back with byte-identical data.
- privacy invariants: `packages/storage/src` has no `console`, network API, `navigator`, storage/cookie access, filesystem, `node:*`, `zod`, `@coach/*`, timer, `eval`/`new Function`, HTML sink, secret or env read (`f03-source-scan` 29/29 ×2, `f10-source-scan`, `f01-source-scan`).
- offline / 375 px: no UI in F03 (asserted: `apps/web` references no FileExport token); the whole suite runs with no network.
- corruption policy: **no production, config or database file was mutated.** The only corruption is in-memory fixture data against fresh `fake-indexeddb` databases inside the test process (`f03-corrupt-reject`, 6/6) and a scratchpad-only copy used for the bite proof below; nothing was written into the repo or the owner's database.
- `B-05-01` bite proof, reproduced independently in the scratchpad (copy of `packages/storage`, repo `tsconfig.base.json`, symlinked `node_modules`): delivered file `tsc -p tsconfig.json` → **exit 0**; with `write` restored in the guarded literal → **`error TS2578: Unused '@ts-expect-error' directive`**; with that directive also removed → **exit 0**. So the guard is non-vacuous and `write` is its only cause.
- regression: **whole phase-05 surface** — vitest `29 files / 553` ×2 and `node --test` **148/148** ×2
  (f01-source-scan 36, f02-persist-banner 24, f02-source-scan 49, f03-source-scan 29, f03-readme 10);
  `tests/f01` **78/78**; `tests/f04` whole **122/122** (`DR-71` directive); `tests/f03` **76/76**;
  `tests/f06` **56/56** (incl. Settings `component` 21/21); `tests/f07` **56/56**; phase-02 node suites
  **269/269** (f11 19/19); phase-02 isolated vitest **47 files / 2372**; `packages/storage` project
  **8 files / 169** (dev report said 168 — measured 169).

## Root command evidence
| Command | Result | Evidence (last lines) |
|---|---|---|
| `pnpm install --frozen-lockfile` | PASS | `Lockfile is up to date, resolution step is skipped` / `Already up to date` / `Done in 610ms` |
| `pnpm lint` | PASS | `eslint .` → exit 0, no output (6.0 s) |
| `pnpm typecheck` | PASS | **8** `Done` lines (`packages/{agent,coach-engine,fitness,planner,shared,storage}`, `apps/api`, `apps/web`), exit 0 |
| `pnpm format:check` | PASS | `All matched files use Prettier code style!` (after `prettier --write` on the one QA file this round edited) |
| `env -u NODE_ENV pnpm test` | PASS | `Test Files 69 passed (69)` / `Tests 2094 passed (2094)` |
| `NODE_ENV=production pnpm test` | PASS | `Test Files 69 passed (69)` / `Tests 2094 passed (2094)` |
| `pnpm build` | PASS | `dist/assets/index-ByYKfX4s.js 348.71 kB │ gzip: 108.40 kB`, `precache 7 entries (348.36 KiB)` = `DR-71` pinned baseline, unchanged |
| `npx vitest run --config tests/phase-05/vitest.config.ts` ×2 | PASS | `29 passed (29)` / `553 passed (553)` both runs (f03-only: 10 files / 152) |
| `node --test tests/phase-05/f*/*.test.mjs` (5 scans) ×2 | PASS | `# fail 0` all: f01-source-scan **36**, f02-persist-banner 24, f02-source-scan **49**, f03-source-scan 29, f03-readme 10 — 148/148 each run |
| `npx vitest run --config tests/phase-02/vitest.config.ts` | PASS | `47 passed (47)` / `2372 passed (2372)` |
| `npx vitest run --project packages/storage` | PASS | `8 passed (8)` / `169 passed (169)` |

## Defects
| Id | Severity | Spec ref | Repro | Expected vs actual |
|---|---|---|---|---|
| D-05-F03-01 | minor | `DR-69 C` standing gate rules (Phase-04 QA harness `tests/f06/root-commands.test.mjs`, pre-existing) | `node --test --test-concurrency=1 tests/f06/*.test.mjs` (3 runs) | Expected the aggregate to be deterministic. Actual: **1 of 3** aggregate runs failed `pnpm typecheck exits 0 and prints 8 Done lines` with `status 1` and a truncated pnpm log, and 2 earlier aggregate attempts exceeded a 600 s wall clock; the same command standalone is exit 0 with 8 `Done` in 8 s and 2 of 3 aggregate runs were `56/56, # fail 0`. Classification: environment/load flake in a **spawnSync `pnpm`** harness (fixed 300 s per-command cap, 3 commands per `before` hook), not F03 behaviour and not introduced by F03 (file unchanged this phase). QA-owned; per `DR-69 E` it does not consume a rework loop. Watch item for the phase regression. |
| D-05-F03-02 | minor | `DR-69 B` pins / `DR-70`+`DR-71` gate numbers (QA-owned Phase-05 scans, pre-existing) | `node --test tests/phase-05/f01-dexie-local-adapter/f01-source-scan.test.mjs` and `…/f02-…/f02-source-scan.test.mjs` before the fix | Expected `# fail 0` (the gate records said 35/35 and 47/47). Actual: f01-source-scan **32/36** (4 reds) and f02-source-scan **48/49** (1 red) — five F01/F02 pins left stale by the F02 schema-version bump, the F02 review tables and the F03 `file-export` module/barrel. **Fixed QA-only this round** (see "QA-owned test fixes" items 3–4); after the fix **36/36** and **49/49**, ×2, every retired expectation replaced by an equal or stricter pin. No production impact, no AC impact; `DR-69 E` (pre-existing QA infrastructure). |

No blocker and no major defect. No defect was found against the developer's production code:
`file-export.ts`, the `local-adapter` delegation, the barrel and the README corrections all satisfy
AC-F03-1 … AC-F03-12 as measured above.

## Notes for the gate (PM)
1. **`REQ-F03-10` vs `AC-F03-12` wording.** The card allows "at most one bullet in the *what exists*
   section", but AC-F03-12 also requires `tests/phase-02/f11-*`/`tests/f07` green, and both guards
   require the *"Does not exist yet"* training bullet to drop `local database and export/import`
   (the dev report's `Deviation 1`). Measured README diff: one bullet rewritten in **Exists now**
   (`…No database adapter implementation yet` → Dexie `LocalAdapter` + `FileExport` summary) and one
   bullet rewritten in **Does not exist yet** (dropping `local database and export/import`). No third
   change; `f03-readme` 10/10, f11 19/19, f07 56/56. QA reads this as AC-mandated, not scope creep —
   PM to confirm in the gate.
2. **F01 gate condition on `crypto` (`DR-70` item 3).** One `FORBIDDEN` entry had to change: the
   blanket `[/\bcrypto\b/]` in `tests/phase-05/f01-…/f01-source-scan.test.mjs` is replaced by a
   dedicated stricter arm (exact `crypto.subtle` sanctioned in `file-export.ts` only, every other
   crypto access and every other module forbidden, `node:crypto`/`createHash` still forbidden). All
   other `FORBIDDEN` entries are byte-identical. Reported here per `DR-69 B` ("per-assertion diffs").
3. **As-measured correction:** `packages/storage` colocated suite is **169** tests (dev report: 168).
4. **`B-05-04`** (`backendDB()` + raw `getAll()`) is now on the export path as well; exercised over all
   fourteen collections by the round-trip and 7 000-record volume suites. Unchanged watch item.
5. Six tolerant boundaries were measured, none lowered: 20 s phase-05 runner timeout, the volume test's
   explicit 30 s timeout, and the dev's `file-export.test.ts` 30 s volume timeout are duration-only
   bounds under parallel load — no assertion or tolerance from the spec was relaxed.
6. **Gate numbers to re-pin in the phase records:** `f01-source-scan` is now **36** tests (was 35 at
   `DR-70`) and `f02-source-scan` **49** (was 47 at `DR-71`); both are `# fail 0` ×2 after
   `D-05-F03-02`. The whole phase-05 `node --test` surface is **148/148** and the phase-05 vitest runner
   **29 files / 553**.

## Verdict
**PASS WITH NOTES** — 0 blocker / 0 major / 2 minor (both QA-owned, pre-existing, one fixed this round,
one environment flake). AC-F03-1 … AC-F03-12 all PASS; `B-05-01` closure independently bite-proven; the
two QA-owned f03 reds and the five stale phase-05 scan pins are fixed without weakening any assertion.
