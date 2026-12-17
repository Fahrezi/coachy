# F10 Developer Report

## Task
F10 — `packages/storage`: `StorageAdapter` interface + `mergeRecords` (LWW with tombstones), including the QA guard line (card Test-Only Requirements; QA-owned, not edited here).

## Files Changed
- `packages/storage/src/types.ts` (new): `CollectionName`, `COLLECTION_NAMES`, `SyncableRecord`, `MergeableRecord`, `ListQuery`, `StorageChange`, `ExportBlob`, `ImportResult`.
- `packages/storage/src/adapter.ts` (new): `StorageAdapter` interface with exactly the seven contracted operations (both `read` overloads, all `Promise`-returning except `onChange`).
- `packages/storage/src/merge.ts` (new): `isTombstone`, `mergeRecords` (pure LWW merge with tombstones, deterministic ties, sorted output, strict instant parsing).
- `packages/storage/src/index.ts` (rewritten): barrel re-exporting `./adapter`, `./merge`, `./types`; `PACKAGE_NAME` removed.
- `packages/storage/src/index.test.ts` (rewritten as barrel test, 3 tests).
- `packages/storage/src/types.test.ts` (new, 8 tests).
- `packages/storage/src/adapter.test.ts` (new, 4 tests).
- `packages/storage/src/merge.test.ts` (new, 36 tests).
- `docs/reports/phase-02/features/F10-storage-adapter-and-merge-dev-report.md` (this report).

No changes to `packages/storage/package.json`, `pnpm-lock.yaml`, `tests/**`, root configs, specs or PM docs. Pre-existing working-tree entries `.commandcode/taste/taste.md` (modified) and `.openidea/` (untracked) were not touched.

## How To Run
```sh
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
env -u NODE_ENV pnpm test
NODE_ENV=development pnpm test
NODE_ENV=test pnpm test
NODE_ENV=production pnpm test
pnpm format:check
pnpm build
node --test tests/f01/workspace-contract.test.mjs
node --test tests/f04/*.test.mjs
```

## Tests Added
- `packages/storage/src/index.test.ts` (3 tests): barrel identity/exports, exact runtime export keys (`COLLECTION_NAMES`, `isTombstone`, `mergeRecords`), and positive pin that `PACKAGE_NAME` is absent.
- `packages/storage/src/types.test.ts` (8 tests): exact nine-name `COLLECTION_NAMES` order + frozen + no duplicates + absence of the five Phase 5 review names; exact `CollectionName` union; `SyncableRecord` assignable to `MergeableRecord`; `ListQuery`, `StorageChange`, `ExportBlob`, `ImportResult` contracts.
- `packages/storage/src/adapter.test.ts` (4 tests): exact seven-member `keyof StorageAdapter` type pin; typed stub literal with exactly the seven members under strict/`no any`; `read` overload return types (single record/null vs array); async returns + `onChange` unsubscribe behavior.
- `packages/storage/src/merge.test.ts` (36 tests): `isTombstone`; conflict local/remote later; tombstones (later remote delete, resurrection by later live, one-sided tombstone propagation, later local tombstone); all tie rules (tombstone wins, local wins live/live and tombstone/tombstone, same instant in different offsets); union boundaries (empty, one-sided); code-unit sort (`0 < A < Z < _ < a < z`); within-input duplicate rules; 50-id deterministic sort; extra-field preservation; deep-frozen immutability and no input mutation; deterministic repeat; instant comparison (`10:00Z` vs `11:00+02:00`, fractions, negative offset); `RangeError` naming the record id for `''`, `'not-a-date'`, `'2026-12-06'` and impossible/malformed instants; invalid record throws even when it would not win; opaque-string copying (`<script>`/control chars verbatim); deterministic 2×2×2×2 matrix invariant sweep.

Package totals: 4 test files, 51 tests (`index` 3, `types` 8, `adapter` 4, `merge` 36). Root suite went from 46 files / 1090 tests (F09 baseline) to **49 files / 1140 tests** (+50 net; `index` +2, plus 48 new).

## Commands Run
| Command | Result | Last output lines |
|---|---|---|
| `pnpm install --frozen-lockfile` | PASS | `Scope: all 9 workspace projects` / `Lockfile is up to date, resolution step is skipped` / `Already up to date` / `Done in 545ms using pnpm v10.18.0` |
| `pnpm lint` | PASS (exit 0) | `> eslint .` (no diagnostics) |
| `pnpm typecheck` | PASS | 8 `Done` lines: `apps/api`, `apps/web`, `packages/agent`, `packages/coach-engine`, `packages/fitness`, `packages/planner`, `packages/shared`, `packages/storage`; re-run grep count `8` |
| `env -u NODE_ENV pnpm test` | PASS | `Test Files  49 passed (49)` / `Tests  1140 passed (1140)` (10.45s) |
| `NODE_ENV=development pnpm test` | PASS | `Test Files  49 passed (49)` / `Tests  1140 passed (1140)` (10.37s) |
| `NODE_ENV=test pnpm test` | PASS | `packages/storage/src/merge.test.ts (36 tests)`, `types.test.ts (8 tests)`, `adapter.test.ts (4 tests)`, `index.test.ts (3 tests)`; `Test Files  49 passed (49)` / `Tests  1140 passed (1140)` (10.56s) |
| `NODE_ENV=production pnpm test` | PASS | `Test Files  49 passed (49)` / `Tests  1140 passed (1140)` (10.53s) |
| `pnpm format:check` | PASS (after formatting `types.test.ts` with Prettier) | `Checking formatting...` / `All matched files use Prettier code style!` |
| `pnpm build` | PASS | `apps/web build: ✓ built in 1.06s`, PWA `generateSW` 7 precache entries, `dist/sw.js` etc., `apps/web build: Done` |
| `node --test tests/f01/workspace-contract.test.mjs` | EXPECTED RED (QA-owned guard, known gap 1) | `not ok 7 - REQ-F01-7 placeholder packages`; `# tests 55` / `# pass 53` / `# fail 2` (the two `packages/storage` placeholder assertions) |
| `node --test tests/f01/*.test.mjs` | EXPECTED RED (73/75, 2 expected QA-owned failures) | `# tests 75` / `# pass 73` / `# fail 2` |
| `node --test tests/f04/*.test.mjs` | PASS | `# tests 121` / `# pass 121` / `# fail 0`; zero `not ok` lines (`grep -cE "^not ok"` → `0`) |

## Assumptions
- `COLLECTION_NAMES` is frozen (`Object.freeze`) and keeps the contracted DR-16/Phase 4 order; its public type is `readonly CollectionName[]`.
- `mergeRecords` parses `updatedAt` locally with the same accepted instant shape as the shared layer's F08 grammar (UTC date-time with explicit designator `Z` or numeric `±HH:MM`, optional seconds and fractional seconds 1-9 digits; Gregorian leap-year/day validation; no `Date.now()`, no host-TZ dependence). This is stricter than bare `Date.parse`: date-only (`2026-12-06`), naive timestamps, lowercase designators, offset-without-colon and impossible calendar components throw `RangeError` naming the id; card coverage explicitly lists `'2026-12-06'` as invalid input. Epoch math uses `new Date(0)` + UTC setters only, so the package stays pure.
- Every input record's `updatedAt` is validated (including one-sided records and losing duplicates) before any result is returned; the first offending record in iteration order (local input then remote input) throws `RangeError` whose message quotes the value and names the record `id`.
- `isTombstone` is the literal `record.deletedAt !== null`; a runtime `undefined` therefore evaluates as a tombstone (documented in a test) — callers must pass `null` for live rows.
- Duplicate resolution within one input array uses `ms >= existing.ms`, so a tie keeps the later array element; across sides a tie prefers a tombstone, otherwise `local`; output order uses `<`/`>` code-unit comparison (no `localeCompare`/`Intl`).
- Records are treated as opaque values: winner/one-sided record object references are returned as-is with extra fields preserved; inputs are never mutated.

## Known Gaps
1. **QA-owned `tests/f01/workspace-contract.test.mjs` is expected red until QA applies the DR-14 adaptation for `packages/storage`.** The card's "Test-Only Requirements" and DR-14 item 3 assign this to QA; the developer did not edit `tests/**`. Current failures are exactly the two Phase 01 placeholder assertions:
   - `packages/storage > src/index.ts exports only PACKAGE_NAME and imports nothing`
   - `packages/storage > src contains exactly index.ts and index.test.ts`
   Measured: `node --test tests/f01/*.test.mjs` → `# tests 75 / # pass 73 / # fail 2` (`not ok 7 - REQ-F01-7 placeholder packages` inside `workspace-contract.test.mjs`). `tests/f04` stays `121/121` with zero `not ok` lines; `packages/storage/package.json` is unchanged and dependency-free, so the dependency guards are satisfied.
2. The QA F10 acceptance suite (`tests/phase-02/f10-*`) is not yet written and was not run; QA owns it.
3. No F10-specific QA source scan exists yet; AC-F10-9 source-scan verification (no `dexie`/`zod`/`@coach/shared`/`node:` imports, no `console.`/`fetch(`/`Date.now`/`Math.random`) remains for QA. The delivered modules import only relative `./types`/`./merge`/`./adapter` modules and contain none of those tokens (`new Date(0)` is used instead of `Date.now`).

## Safety-Critical Code To Review
- `packages/storage/src/merge.ts` — **sync conflict resolution / data integrity logic** (LWW + tombstones). Property/adversarial tests added: instant-vs-string and timezone-offset comparison, equal-instant tie matrix, invalid/impossible timestamp rejection with id naming, duplicate ids within one input array, immutability under deep freeze, code-unit ordering, 50-id sweep, opaque untrusted string preservation. Flagged for QA adversarial verification, especially: timestamp grammar vs shared `isoDateTimeSchema`, tombstone tie precedence, within-input duplicate ties, and large/malformed input failure behavior.
- No pain rules, adjustment validation, guardrail, privacy-boundary or parser code is added by this feature.
