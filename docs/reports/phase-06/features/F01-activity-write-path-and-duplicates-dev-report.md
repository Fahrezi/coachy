# F01 Developer Report

## Task

Phase 06 / F01 — activity write path, storage wiring, duplicate detection and the phase's single
dependency/manifest change (`apps/web` workspace links + `fit-file-parser`/`fast-xml-parser`,
`packages/storage` `exports` key). No UI in this card.

## Files Changed

New (allowed files only):

- `apps/web/src/import/types.ts` — `ImportSource`, `ActivityDraft`, `activityDraftSchema`,
  `ActivityDraftError` (+ `ActivityDraftIssue`, `parseActivityDraft`).
- `apps/web/src/import/types.test.ts` — 10 tests.
- `apps/web/src/import/activity.ts` — `buildActivityRecord`, `createActivityId`, `deriveLocalDate`.
- `apps/web/src/import/activity.test.ts` — 11 tests.
- `apps/web/src/import/duplicates.ts` — `DUPLICATE_START_TOLERANCE_S`,
  `DUPLICATE_DISTANCE_TOLERANCE_RATIO`, `sha256Hex`, `findDuplicate`.
- `apps/web/src/import/duplicates.test.ts` — 11 tests.
- `apps/web/src/import/activityStore.ts` — `ActivityStore`, `createActivityStore`.
- `apps/web/src/import/activityStore.test.ts` — 4 tests.
- `apps/web/src/storage/localDb.ts` — `createBrowserActivityStore`.
- `apps/web/src/storage/localDb.test.ts` — 2 tests.

Modified:

- `apps/web/package.json` — exactly four runtime additions (diff is 4 lines):
  `@coach/shared: workspace:*`, `@coach/storage: workspace:*`, `fit-file-parser: ^3.1.3`,
  `fast-xml-parser: ^5.12.1`. Nothing else changed (`dexie` is **not** declared here).
- `packages/storage/package.json` — exactly one additive key, after `scripts`:
  `"exports": { ".": "./src/index.ts" }`. Key order is
  `name, version, private, type, scripts, exports, dependencies, devDependencies` (the QA re-pin
  order in the card). Prettier expands it to two lines; the value is byte-exact.
- `pnpm-lock.yaml` — the four `apps/web` importer entries + the new package snapshots (one
  resolved copy of each library). This is the phase's only lockfile movement (DR-74).
- `apps/web/src/source-scan.test.ts` — additive pins only (card §"Pre-authorized QA guard re-pins"
  item 5, dev-owned file): the five new modules join the scanned-path pin list, plus two new pins
  (`crypto.subtle` has exactly one call site, `./import/duplicates.ts`; that module only calls
  `subtle.digest` and has no `fetch`/XHR/WS/beacon/URL). No assertion removed or loosened.
- `docs/reports/phase-06/features/F01-activity-write-path-and-duplicates-dev-report.md` (this file).

Not touched: `packages/*/src/**`, any schema/collection/version, any root config/script, any other
`apps/web` file, any `tests/**` file.

## Dependency record (DR-74)

| Name | Specifier | Resolved | Kind | Copies in lockfile |
|---|---|---|---|---|
| `fit-file-parser` | `^3.1.3` (3.x line) | `3.1.3` | runtime | 1 |
| `fast-xml-parser` | `^5.12.1` (current major) | `5.12.1` | runtime | 1 |
| `@coach/shared` | `workspace:*` | `link:../../packages/shared` | runtime (internal) | n/a |
| `@coach/storage` | `workspace:*` | `link:../../packages/storage` | runtime (internal) | n/a |

`pnpm install` ran once in this card. Neither library is imported yet (F02 owns the parsers), so no
Node-only API or bundle-size risk has materialised in the build (see the measured bundle below).

## How To Run

```sh
pnpm install --frozen-lockfile
pnpm typecheck
pnpm lint
pnpm test                       # all workspace projects
pnpm vitest run --project apps/web src/import src/storage/localDb.test.ts   # F01 only
pnpm build
```

## Tests Added

38 colocated Vitest tests (dev-owned; the card's ≤28/≤6 cap is the QA acceptance budget):

- `types.test.ts` (10): valid draft round-trip; all-null manual draft; every required field omitted
  reports only its own path; wrong types; unknown key rejected **on that key's path** with a
  value-free message; 15 out-of-range values fail closed (distance 0/500 001, HR 24/300, cadence
  301, RPE 0/11, note 201, uppercase digest, non-ULID session id, lap index 0, `+07:00` start time,
  `strava` source, …); note 200 accepted / 201 rejected with a bounded message that never repeats
  the text; script payload + control characters stay data; `ActivityDraftError` issues are
  `{path, message}` only and the message is ≤200 chars.
- `activity.test.ts` (11): exact record deep-equal; shared `activitySchema` round-trip; `elapsedTimeS`
  omitted when null; laps copied (mutating the draft cannot reach the record); fail-closed on
  distance 0 / 201-char note / uppercase digest / bad ULID / impossible local date; canonical ULID
  vector (`0` clock + zero bytes → 26 zeros), determinism, `RangeError` propagation; `deriveLocalDate`
  for four zones, host-`TZ` independence, `RangeError` for unknown/offset/malformed zones and
  instants.
- `duplicates.test.ts` (11): published `''`/`'abc'` vectors, 1 MiB known answer, lowercase 64-hex;
  digest rule and its priority over similarity; similarity hit; ±300 s and 5 %-of-larger inclusive
  boundaries with one-step-outside negatives (301 s, 10 527 m); null digests never match either
  way; empty list; deterministic tie-break (earliest start time, then lowest id, both input orders);
  non-mutation of a frozen input.
- `activityStore.test.ts` (4): one `write('activities', …)` per save; `list('activities')`;
  `list('plans')` without writes; adapter rejections surface unchanged for all three methods.
- `localDb.test.ts` (2): the real store is built lazily (constructing it in jsdom, which has no
  IndexedDB, does not throw) and each call returns a fresh store.

## Commands Run

| Command | Result | Last output lines |
|---|---|---|
| `pnpm install` | PASS | `Already up to date` / `Done in 789ms using pnpm v10.18.0` |
| `pnpm install --frozen-lockfile` | PASS | `Already up to date` / `Done in 575ms using pnpm v10.18.0` |
| `pnpm lint` | PASS (exit 0) | `> eslint .` (no findings) |
| `pnpm typecheck` | PASS — 8/8 `Done` | `packages/planner typecheck: Done` … `apps/web typecheck: Done` |
| `pnpm test` (`NODE_ENV` unset) | PASS | `Test Files 74 passed (74)` / `Tests 2134 passed (2134)` |
| `NODE_ENV=production pnpm test` | PASS | `Test Files 74 passed (74)` / `Tests 2134 passed (2134)` |
| `TZ=UTC pnpm vitest run --project apps/web src/import` | PASS | `Test Files 4 passed (4)` / `Tests 36 passed (36)` |
| `pnpm format:check` | PASS | `All matched files use Prettier code style!` |
| `pnpm build` | PASS | `dist/assets/index-cWnSMChS.js 348.71 kB │ gzip: 108.40 kB`, `✓ built in 1.02s`, `precache 7 entries (348.45 KiB)`, `Done` |
| QA suite (read-only): `pnpm exec vitest run --config tests/phase-06/vitest.config.ts` | 27/28 PASS, 1 QA-fixture bug (see Gaps) | `Test Files 1 failed \| 6 passed (7)` / `Tests 1 failed \| 27 passed (28)` |

Bundle: JS is byte-identical to the DR-71 baseline (`348.71 kB` / `gzip 108.40 kB`) because no page
imports the new modules yet — the two parser libraries are installed but not bundled until F02.
CSS moved `7.36 kB → 7.40 kB` (measured, new baseline): Tailwind's source scan now also sees the new
source files and the new phase-06 test suites.

## Assumptions

- `elapsedTimeS: null` on a draft becomes an **absent** `elapsedTimeS` on the record: the shared
  record schema makes it `.optional()` (not nullable), so "no elapsed time recorded" can only be
  represented by omission. Every other measurement, `laps` and `note` are copied verbatim.
- `buildActivityRecord` takes the draft as given and re-validates through the shared
  `activitySchema`; a hand-built draft that skips `parseActivityDraft` therefore still fails closed
  (`ZodError`). The caller (F03/F04) is expected to parse the draft first.
- `findDuplicate` reads exactly the list it is given — soft-deleted rows are not filtered here (the
  store's `list()` already excludes them, per the Phase 5 adapter). Rule order is digest, then
  similarity; ties resolve on parsed instants (not string order) then `id`.
- `createActivityStore` returns adapter rows cast to `Activity[]`/`Plan[]` without re-parsing: the
  Phase 5 adapter owns the envelope guard on write, and re-validating on every read would add a
  failure mode the card does not ask for. `saveActivity` passes the record through the adapter
  unchanged (one `write` call).
- `createBrowserActivityStore` uses `createLocalAdapter({ now: () => new Date().toISOString() })` at
  call time; module import has no side effect (F03's provider is the only caller).
- `sha256Hex` digests an owned copy (`Uint8Array.from(bytes)`) because `SubtleCrypto.digest` does not
  accept a `SharedArrayBuffer`-backed view as `BufferSource`; the 10 MB import cap bounds the copy.
  A missing `crypto.subtle` throws (no fallback by design, DR-74 note: secure context required).

## Contract Notes (reported, not silent deviations)

1. **One extra export: `parseActivityDraft(input): ActivityDraft`.** The card names the schema and
   `ActivityDraftError` but no validation function, which would leave the error class unreachable for
   F03/F04. It delegates to `activityDraftSchema.parse`, so there is still one validation contract.
   No package public symbol was added.
2. **The curated error surface lives on the schema itself.** `activityDraftSchema.parse` throws
   `ActivityDraftError` (`{ path, message }[]`, dotted paths, bounded messages);
   `activityDraftSchema.safeParse` returns a real `ZodError` whose issues are curated — one entry per
   field and one entry per unknown key **on that key's own path** (`['stravaId']`), because zod
   groups unknown keys on the object path and names them inside the message (which could echo an
   attacker-chosen URL). Every message is control-character stripped, whitespace-collapsed and
   truncated (120 chars) and never contains a submitted value. Curated safeParse issues use the
   `custom` zod code; `path`/`message` are unchanged in meaning.
3. **`deriveLocalDate` rejects zones that are not IANA names.** The shared `toLocalDate` accepts a
   bare UTC offset (`+07:00`) because modern `Intl` resolves offset time zones; that is not an IANA
   name a settings record may carry and cannot describe a DST rule, so the wrapper fails closed with
   a `RangeError` before delegating (`^[A-Za-z][A-Za-z0-9_+-]*(/…)*$`). Unknown but name-shaped zones
   (`Mars/Olympus_Mons`), empty/whitespace zones and malformed instants still come from the shared
   helper as `RangeError`.
4. **Write path reads no clock, randomness or host zone.** `id`/`now`/`localDate` are injected
   (`ActivityRecordDeps`); `createActivityId` is the shared `createUlid` wrapper, so its `RangeError`
   text is propagated unchanged.

## Known Gaps

- **QA acceptance suite has one failing case caused by a QA fixture, not the implementation**
  (QA-owned file, not edited by me): `tests/phase-06/f01-activity-write-path/f01-fixtures.ts:52`
  defines `OTHER_SHA256 = '0'.repeat(64)`, and
  `f01-activity-record.acceptance.test.ts:137` builds the "uppercase digest" case with
  `OTHER_SHA256.toUpperCase()`. All-zero hex digits have no case, so that input **is** a valid
  lowercase digest and no error can be expected. A genuinely uppercase digest is refused: the shared
  regex requires lowercase, and `apps/web/src/import/activity.test.ts` asserts
  `buildActivityRecord(draft({ fileSha256: 'AB'.repeat(32) }), …)` throws. Suggested QA fix: use a
  case-bearing digest (e.g. `SHA256_ABC.toUpperCase()`).
- The QA F01 suite currently runs 28 acceptance tests (the card cap is 28) and 27 pass.
- No UI exists yet in this card, so the responsive/offline/XSS-render acceptance items are F03/F04's;
  the untrusted-text and privacy invariants are pinned at module level (see the source scan).
- `crypto.subtle` needs a secure context (localhost and HTTPS both qualify). Nothing is added for a
  non-secure context; `sha256Hex` throws instead of degrading, and F03 must surface that as a typed
  error.
- The CSS bundle changed by +0.04 kB (measured). If the gate wants the DR-71 baseline re-pinned for
  CSS, that is a PM/QA call; the JS number is unchanged.

## Safety-Critical Code To Review

- `apps/web/src/import/duplicates.ts` — duplicate refusal (file digest + ±300 s / 5 % similarity),
  inclusive boundaries, deterministic tie-break, input immutability, the single `crypto.subtle` call
  site, no network, no logging. **Please review adversarially** (tolerance edges, null digests,
  frozen inputs, huge/empty inputs).
- `apps/web/src/import/types.ts` — the error surface: no submitted value, note text, key name or URL
  may appear in an issue or in the error message; messages bounded; unknown keys fail closed;
  `note` keeps the shared 200-char + control-character rules and stays plain data.
- `apps/web/src/import/activity.ts` — the write path: envelope values only from `deps`, shared
  `activitySchema.parse` before anything can be stored, ULID/`RangeError` propagation, IANA-name
  fail-closed zone handling.
- `apps/web/src/storage/localDb.ts` — real adapter construction is call-time only (never at module
  import), so importing the tree cannot open a database.
- Boundary/security coverage in the colocated suites: unknown key that is a URL, 200/201-char note,
  C0/C1 control characters, four XSS payloads, `+07:00` start time and time zone, uppercase digest,
  `±300 s`/`5 %` inclusive edges with one-step-outside negatives, empty store, frozen inputs.
