# F10 Test Report

## Scope

F10 — `packages/storage`: `StorageAdapter` interface + `mergeRecords` (LWW with tombstones),
card `docs/reports/phase-02/features/F10-storage-adapter-and-merge.md`.

QA pass covers three things:

1. Acceptance tests for every F10 AC written from the card **before** the implementation was
   read (`tests/phase-02/f10-storage-adapter-and-merge/**`, 6 files, 113 tests: 4 files /
   80 Vitest tests + 2 files / 33 `node --test` guards).
2. The QA-owned `tests/f01` DR-14 adaptation for `packages/storage` (card §"Test-Only
   Requirements", DR-14 item 3) — placeholder assertions retired, replaced by positive pinning.
3. The PM-authorized `B-02-17` fix (`D-01-F09-1`, DR-33 B) in
   `tests/phase-02/f02-units-and-date-helpers/f02-source-scan.test.mjs`.

Production code (`packages/storage/src/**`) was read only after the acceptance tests were
written, and only to look for coverage gaps. QA never edited production code, config, or PM docs.

### QA-owned files added / changed

| File | Change |
|---|---|
| `tests/phase-02/f10-storage-adapter-and-merge/f10-fixtures.ts` | new — synthetic fixtures, seeded PRNG, independent merge oracle |
| `tests/phase-02/f10-storage-adapter-and-merge/f10-merge.acceptance.test.ts` | new — 61 tests, AC-F10-1..AC-F10-6 + `isTombstone` + security + privacy |
| `tests/phase-02/f10-storage-adapter-and-merge/f10-merge-property.test.ts` | new — 10,000 seeded property cases vs the card oracle + `isoDateTimeSchema` grammar compatibility |
| `tests/phase-02/f10-storage-adapter-and-merge/f10-types-and-adapter.acceptance.test.ts` | new — 8 tests, `CollectionName`/`COLLECTION_NAMES`, adapter runtime shape |
| `tests/phase-02/f10-storage-adapter-and-merge/f10-barrel.acceptance.test.ts` | new — 5 tests, barrel contract |
| `tests/phase-02/f10-storage-adapter-and-merge/f10-source-scan.test.mjs` | new — 31 static guards (`node:test`) |
| `tests/phase-02/f10-storage-adapter-and-merge/f10-adapter-stub.typecheck.ts` | new — strict-TS probe (not a Vitest test) |
| `tests/phase-02/f10-storage-adapter-and-merge/f10-typecheck.test.mjs` | new — 2 guards running `tsc` over the probe |
| `tests/f01/workspace-contract.test.mjs` | adapted: `packages/storage` placeholder its retired, positive pinning block added (`+115 / −4`) |
| `tests/phase-02/f02-units-and-date-helpers/f02-source-scan.test.mjs` | `B-02-17` fix: `it.each(MODULES)` → `for` loop of `it` (`+12 / −6`) |

`git diff --stat -- tests` → 2 files, `+127 / −10`. No edit outside `tests/**` and this report.

## Environment

- clean clone: **no** — working-tree evidence on branch `phase-02-shared-schemas`
  (`45161f2 phase-02: review schemas [F09]` + uncommitted F10 working tree, i.e. the same
  `B-02-16`/F10-commit class of evidence as F01–F09; a fresh-clone re-check is an orchestrator
  commit-time step).
- `git status --porcelain` before QA work: ` M .commandcode/taste/taste.md` (pre-existing,
  untouched), `?? .openidea/` (untouched), plus the developer's F10 files
  (`packages/storage/src/{types,adapter,merge}.ts` + `.test.ts`, `index.ts`/`index.test.ts`
  rewritten, the F10 dev report).
- Node `v22.19.0`, pnpm `10.18.0`, vitest `3.2.7`, typescript `5.9.x`.
- `git diff --stat -- packages apps` after QA: only the developer's two pre-existing modified
  files (`packages/storage/src/index.ts`, `index.test.ts`). Mutation testing restored every
  mutated file byte-for-byte (sha256 verified, see §Mutation Controls).

## Acceptance Evidence

| Criterion | Test or command | Result | Evidence |
|---|---|---|---|
| AC-F10-1 conflict: local later wins / remote later wins / one record per id | `f10-merge.acceptance.test.ts` (`AC-F10-1 — …`, 4 tests) + property oracle | **PASS** | `✓ f10-merge.acceptance.test.ts (61 tests)`; `keeps the local record when its updatedAt is later`, `keeps the remote record when its updatedAt is later`, `returns exactly one record per id`, `happy path: one conflict, one tombstone, one tie and one shared identical record` |
| AC-F10-2 tombstones: later remote tombstone replaces live local and stays; older local tombstone loses (resurrection by later update); tombstone-only id kept | `AC-F10-2 — …` (6 tests) + property invariant | **PASS** | `a later remote tombstone replaces a live local record and stays in the result`, `a live record with a later updatedAt resurrects nothing…`, `an id present only as a tombstone is kept, on either side` |
| AC-F10-3 tie: tombstone wins; live/live → local; tombstone/tombstone → local | `AC-F10-3 — …` (6 tests, incl. equal instants written with different offsets and with/without `.000`) | **PASS** | `a tombstone wins over a live record when the instants are equal (live local, tombstone remote)`, `local wins at equal updatedAt when both records are live`, `local wins … when both records are tombstones` |
| AC-F10-4 union/bookkeeping/boundaries: one-sided ids, empty local/remote/both (`[]`), code-unit sort (`'0' < 'A' < 'Z' < '_' < 'a' < 'z'`), within-input duplicates (later `updatedAt`; tie → later array element) | `AC-F10-4 — …` (9 tests) + 50-id deterministic sort + 500-id set + 10,000-case property | **PASS** | `sorts by id ascending with code-unit comparison (…)` → `['0','0A','A','Z','Z0','_','a','a0','aa','z']`; `resolves within-input duplicates to the later updatedAt (local array)`; `resolves within-input duplicates to the later array element on an updatedAt tie (local array)`; `sorts a 50-id set deterministically and repeats identically` |
| AC-F10-5 immutability: deep-frozen inputs, no mutation, fresh array, unmodified record objects | `AC-F10-5 — …` (2 tests) + 500 frozen seeded cases | **PASS** | `accepts deep-frozen inputs without throwing (a mutation would throw in strict mode)`; `leaves the input arrays and records byte-identical` (JSON snapshot before/after, `sources.includes(record)`) |
| AC-F10-6 instant comparison (`10:00Z` vs `11:00+02:00`) + `RangeError` naming the id | `AC-F10-6 — …` (8 tests: offsets, fractions, `''`, `'not-a-date'`, `'2026-12-06'`, naive, impossible calendar/time components, losing/duplicate invalid records) | **PASS** | `resolves the card example to the first record (10:00Z beats 11:00+02:00 = 09:00Z)`; `throws a RangeError naming the record id for not-a-date` → `toThrowError(RangeError)` + `/REC-INVALID-LOCAL-01/`; `never returns a partial result silently…` |
| AC-F10-6 rule 8 instant grammar vs the shared schema | `f10-merge-property.test.ts` → `REQ-F10-6 rule 3/8 — instant grammar compatible with the shared isoDateTimeSchema` (2 tests, 126 instants + the card's pair) | **PASS** | every instant `isoDateTimeSchema.safeParse` accepts merges without throwing and orders chronologically both ways: `✓ f10-merge-property.test.ts (6 tests)` |
| AC-F10-7 `StorageAdapter` implementable: seven members, both `read` overloads, strict, no `any`; extra required member breaks it | `f10-source-scan.test.mjs` (5 adapter guards) + `f10-typecheck.test.mjs` (2 guards: strict `tsc` over `f10-adapter-stub.typecheck.ts`) + `f10-types-and-adapter.acceptance.test.ts` (stub test) | **PASS** | node guards `33/33`, `not ok = 0`; `declares the seven contracted names and no other member` → `['delete','export','import','list','onChange','read','read','write']`; `read has both overloads…` → `Promise<SyncableRecord\|null>` / `Promise<SyncableRecord[]>`; `a stub carrying exactly the seven contracted members compiles with no diagnostic` (`tsc exit=0`, `--strict`, probe contains `@ts-expect-error` on the eighth-member assignment) |
| AC-F10-8 `COLLECTION_NAMES` = the nine Phase 4 names in order, none of the five review names | `f10-types-and-adapter.acceptance.test.ts` (`REQ-F10-2 / AC-F10-8`, 5 tests) + `f10-source-scan.test.mjs` (4 guards) | **PASS** | `COLLECTION_NAMES is exactly the nine Phase 4 names in the contracted order` → `['profile','plans','activities','laps','strength','advice','adjustments','settings','syncQueue']`; `contains none of the Phase 5 review collections (DR-03)`; source scan: `CollectionName is a union of exactly the nine Phase 4 names, in order`; `COLLECTION_NAMES is the only runtime value in types.ts` |
| AC-F10-9 manifest dependency-free + imports relative only, no `dexie`/`zod`/`@coach/shared`/`node:`, no `console.`/`fetch(`/`Date.now`/`Math.random` | `f10-source-scan.test.mjs` (`REQ-F10-1` 3 guards, `REQ-F10-8` 4 guards) | **PASS** | `package.json declares no dependency of any kind`; `src imports nothing outside the package…`; `no module uses I/O, network, a clock, randomness, logging or code execution`; `no module uses an explicit any or a TypeScript suppression`; `no module uses a dynamic import` (the contracted `import(blob:…)` member is excluded explicitly) |
| AC-F10-10 `tests/f01` green after the QA adaptation + root gauntlet | `node --test tests/f01/*.test.mjs`; root `install --frozen-lockfile`, `lint`, `typecheck`, `test` ×4 `NODE_ENV`, `format:check`, `build` | **PASS** | `tests/f01` **76/76**, `not ok = 0`; `pnpm typecheck` **8** `Done`; `pnpm test` **49 files / 1140 tests** in all four `NODE_ENV`; `pnpm lint` no diagnostics; `pnpm format:check` `All matched files use Prettier code style!`; `pnpm build` precache 7 entries / 347.71 KiB (pinned baseline) |
| Card §"Test-Only Requirements" — `packages/storage` DR-14 adaptation | `tests/f01/workspace-contract.test.mjs` `packages/storage — DR-14 positive pinning (F10)` (6 its) | **PASS (note N1: 76/76)** | placeholder block no longer runs for `storage` (`PLACEHOLDER_PACKAGES` excludes `shared` and `storage`); replacements pin: manifest contract + dependency-free (`dependencies`/`devDependencies`/`peerDependencies` all `undefined`), tsconfig `noEmit`, `src/index.ts` relative re-exports only + re-exports `./types`/`./adapter`/`./merge` + no `PACKAGE_NAME` + no `import`, `index.test.ts` as barrel test (imports `./index`, `expect(`, pins `PACKAGE_NAME` + `toBe(false)`), exact flat 8-file `src` set, no `@coach/`/`node:`/`zod`/`dexie` import in any `src` module |
| `B-02-17` / `D-01-F09-1` (`tests/phase-02/f02-…/f02-source-scan.test.mjs`) | `node --test tests/phase-02/f02-units-and-date-helpers/f02-source-scan.test.mjs` | **PASS — CLOSED** | **before**: `# tests 8 / # pass 8 / # fail 0` **and 1 `not ok` line** — `not ok 1 - AC-F02-10 — the four contracted modules exist … error: 'it.each is not a function'` (4 module assertions + the 2 following its never registered). **after**: `# tests 14 / # pass 14 / # fail 0`, **0 `not ok` lines**, four visible passing subtests: `ok 1 - units/pace.ts exists`, `ok 2 - units/duration.ts exists`, `ok 3 - date/local-date.ts exists`, `ok 4 - date/week.ts exists`. `for (const relativePath of MODULES) { it(\`${relativePath} exists\`, …) }` — `assert.ok(existsSync(...))` body and message verbatim. Sweep: `grep -rnE "(it\|test\|describe)\.each" tests --include="*.mjs"` → no call remains (only the explanatory comment in that file); 32 Vitest `.ts` files legally keep `it.each` (incl. `f01-…/barrel.test.ts`, untouched) |
| Barrel (REQ-F10-7) | `f10-barrel.acceptance.test.ts` (5 tests) + `f10-source-scan.test.mjs` (3 guards) | **PASS** | `Object.keys(barrel).sort()` → `['COLLECTION_NAMES','isTombstone','mergeRecords']`; `retires PACKAGE_NAME`; identity with `types`/`merge` modules; the eight type names erased at runtime; `src/index.ts` is relative re-exports of `./adapter`, `./merge`, `./types` only |

### Per-suite counts (measured)

| Suite | Command | Result |
|---|---|---|
| F10 QA Vitest | `pnpm vitest run --config tests/phase-02/vitest.config.ts f10` ×3 | 4 files / **80** tests passed each run (also green under `TZ=Pacific/Kiritimati` and `TZ=America/Adak`) |
| F10 QA node guards | `node --test tests/phase-02/f10-storage-adapter-and-merge/*.test.mjs` ×3 | 2 files / **33** tests, **0 `not ok`** each run (`f10-source-scan` 31, `f10-typecheck` 2) |
| Phase 02 QA Vitest | `pnpm vitest run --config tests/phase-02/vitest.config.ts` ×3 | 47 files / **2371** tests passed each run (F09 baseline 43 / 2291; **+4 files / +80**) |
| Phase 02 guard run | `node --test tests/phase-02/f*/*.test.mjs` | **245/245**, **0 `not ok`** (F09: 206 counted + 1 hidden suite error; +6 from the `B-02-17` fix, +33 F10) |
| `tests/f01` | `node --test tests/f01/*.test.mjs` | **76/76**, 0 `not ok` (before the adaptation: 75 tests / 73 pass / 2 fail — the two `packages/storage` placeholder assertions; note N1) |
| `tests/f02`…`f07` | `node --test tests/f0{2..7}/*.test.mjs` | f02 38/38, f03 76/76, f04 **121/121**, f05 89/89, f06 56/56, f07 56/56 — all 0 `not ok` |
| Root vitest | `pnpm test` with `NODE_ENV` unset / `development` / `test` / `production` | **49 files / 1140 tests** in all four (`|packages/storage|` 4 files / 51 tests: index 3, types 8, adapter 4, merge 36) |
| Root toolchain | `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm typecheck`, `pnpm format:check`, `pnpm build` | all exit 0; `typecheck` **8** `Done`; build = pinned baseline (`dist/index.html 0.57 kB`, JS `348.14 kB`, precache **7 entries / 347.71 KiB`) |

## Extra Checks

- **security/XSS**: `f10-merge.acceptance.test.ts` `security — records are opaque data, never
  interpreted` — 11 payloads (`<script>alert(1)</script>`, `<img onerror=…>`, `javascript:`,
  `{{7*7}}`, `${7*7}`, `__proto__`, `constructor.prototype.polluted`, C0/C1 control characters,
  newline/tab, emoji, 4096-char text) copied verbatim in every string field; payload-bearing ids
  sorted by code unit (`['<a>','<b>','`x`']`); hostile ids `__proto__`/`constructor` do not pollute
  `Object.prototype`. Static: no HTML sink, no inline `<script`, no `eval(`, no `new Function(`,
  no `innerHTML` family in any `packages/storage/src` module.
- **offline / 375 px**: not applicable — F10 ships no UI, no network, no storage API.
- **privacy invariants**: `f10-source-scan.test.mjs` `REQ-F10-8` — no `console.`, `fetch(`,
  `XMLHttpRequest`, `WebSocket`, `sendBeacon`, `localStorage`/`sessionStorage`/`indexedDB`,
  `document.cookie`, `navigator`, `process`, `Buffer`, `require(`, dynamic `import(`, filesystem
  APIs, timers, `crypto`, `performance.now`, `getRandomValues`, `randomUUID`, `Date.now`,
  `new Date()` (no-arg clock read), `Math.random`; no network origin, no secret-like token, no
  `process.env`/`import.meta.env`. Runtime: merge returns plain data objects only (no functions,
  no promises, `Object.prototype` records).
- **purity**: `Date.parse` / `new Date(0)` + UTC setters only; output sorted with `<`/`>`; no
  `localeCompare`, no `Intl`, no `toLocaleString` (source scan).
- **determinism**: 10,000 seeded property cases (fixed seed) + 500 repeat cases + 50-id and
  500-id sets; identical results under two host `TZ` values; no real sleeps anywhere.
- **regression**: Phase 01 suites `tests/f01` (76) + `f02`…`f07` (436) = **512**, all green,
  0 `not ok`; `tests/f04/dependency-contract.test.mjs` included (121/121, `B-02-06` stays closed);
  Phase 02 QA Vitest 2371 ×3 and node guards 245 — no F10-induced regression. No F10 guard
  invalidated another feature's guard (`DR-33 E` re-check confirmed by measurement).

## Mutation Controls (14 mutants, 14 killed)

Applied one at a time under `packages/storage/src` by a scratchpad script, ran the QA suites
(`pnpm vitest run --config tests/phase-02/vitest.config.ts f10`, the two F10 node guards, and
`pnpm vitest run --project packages/storage`), then restored the original bytes and verified
sha256 against a pre-mutation checksum list (`shasum -a 256 -c` → 8/8 `OK`).

| Id | Mutation | QA kill evidence | Result |
|---|---|---|---|
| M1 | `local.ms > remote.ms` inverted | `AC-F10-1` ×3, `AC-F10-2`, barrel, property | KILLED |
| M2 | tie: tombstone preference removed (local always wins) | `AC-F10-3` ×2, `AC-F10-4`, property oracle | KILLED |
| M3 | tombstones filtered out of the output | `AC-F10-1` ×2, `AC-F10-2`, barrel | KILLED |
| M4 | within-input duplicate tie keeps the earlier element (`ms > existing.ms`) | `AC-F10-4` ×2, property ×2 | KILLED |
| M5 | output sort removed | `AC-F10-4` ×2, barrel, `AC-F10-1` | KILLED |
| M6 | sort uses `localeCompare` | `AC-F10-4` ×2, security sort, property, **source-scan `not ok = 2`** | KILLED |
| M7 | `isTombstone` uses loose `!= null` | `isTombstone — documents the literal comparison` | KILLED |
| M8 | `updatedAt` compared as a string | `AC-F10-6` ×2, `AC-F10-3` ×2 | KILLED |
| M9 | unparseable `updatedAt` tolerated (`Date.parse` fallback) | `AC-F10-6` ×4 `RangeError` rows | KILLED |
| M10 | input array mutated (sort in place) | `AC-F10-5` ×2, property ×2 (deep-frozen inputs throw) | KILLED |
| M11 | `COLLECTION_NAMES` order changed | `AC-F10-8` ×2 | KILLED |
| M12 | `runReviews` added to `CollectionName` | **node guards `not ok = 5`** (Vitest stayed green, source scan caught it) | KILLED |
| M13 | eighth required member added to `StorageAdapter` | **node guards `not ok = 4`** (source scan + strict `tsc` probe) | KILLED |
| M14 | `PACKAGE_NAME` restored in the barrel | barrel ×2 + node guards `not ok = 5` | KILLED |

Restore verification: `merge.ts` `1b6ca61cbf01`, `types.ts` `b704ff3269b2`, `adapter.ts`
`a15ac8e9040d`, `index.ts` `3c63ccdfa172` — identical before and after, `shasum -a 256 -c` OK
for all 8 files in `packages/storage/src`.

## Notes (no defect)

- **N1 — `tests/f01` is 76/76, not 75/75.** Measured, not tuned: the 5 `packages/storage`
  placeholder its were retired and **6** positive its added, mirroring the `packages/shared`
  replacement block (F01 also went 5 → 6 there). Arithmetic: 75 − 5 + 6 = **76**. Every retired
  assertion has a stricter replacement; nothing was deleted, skipped, focused or loosened. PM
  ruling requested (either accept 76 or ask for one merged `it` back to 75; QA did not tune the
  count to the target, per the DR-33 B precedent "report the measurement").
- **N2 — grammar leniency (harmless).** `mergeRecords` accepts `YYYY-MM-DDTHH:MMZ` without
  seconds (`INSTANT_PATTERN` makes the seconds group optional) while the shared
  `isoDateTimeSchema` requires seconds. Measured: `mergeRecords([{updatedAt:'2026-12-06T10:00Z'}],[])`
  is accepted. Leniency only — every instant the shared schema accepts is accepted and ordered
  correctly (126-instant corpus test), and callers validate with the shared schemas first.
- **N3 — millisecond comparison resolution.** `mergeRecords` parses fractions to milliseconds
  (`'.123456789Z'` → 123 ms), so two `updatedAt` values that differ only beyond the third
  fractional digit (both valid under `isoDateTimeSchema`) tie and fall to the tie rule
  (`local` wins). Measured: `.123456789Z` vs `.123456788Z` → local wins. The card requires
  instant comparison and does not require sub-millisecond resolution; recorded for the Phase 5/13
  callers.
- **N4 — within-input duplicate ties have no tombstone preference.** Card rule 5 ("a tie keeps
  the later array element") is applied inside one input before the cross-side tombstone rule, so
  a later live duplicate in the same array outranks an earlier tombstone in that array. Matches
  REQ-F10-6 rules 4–5 and DR-16 as written; the QA property invariant was written against the
  collapsed side winners accordingly.
- **N5 — `isTombstone` is the literal `deletedAt !== null`**, so a runtime `undefined` reads as a
  tombstone (typed callers must pass `null`). Pinned by a dedicated documented test, as the card
  requires.
- **N6 — three QA-side test-expectation errors** were found and corrected in the QA suite during
  the first run (a negative-offset row with its instants swapped, a `find`-by-id identity check
  that picked the loser, and a tombstone invariant that ignored rule 5). None was an
  implementation defect; after correction the suite is green and the 14 mutants confirm it bites.

## Defects

| Id | Severity | Spec ref | Repro | Expected vs actual |
|---|---|---|---|---|
| — | — | — | — | **None found.** 0 blocker / 0 major / 0 minor. |

## Verdict

**PASS WITH NOTES**

- 0 blocker, 0 major, 0 minor defects; all ten F10 acceptance criteria PASS, the card's
  Test-Only Requirements PASS (note N1), and `B-02-17` / `D-01-F09-1` is **CLOSED** before the
  F10 gate.
- Every `node --test` claim in this report was checked for `not ok` lines: **0** in `tests/f01`
  (76/76), the phase-02 guard run (245/245), the F10 guards (33/33 ×3), the F02 guard (14/14) and
  `tests/f02`…`f07` (436/436).
- Open notes N1–N6 are recorded above; N1 needs a one-line PM ruling at the F10 gate.
