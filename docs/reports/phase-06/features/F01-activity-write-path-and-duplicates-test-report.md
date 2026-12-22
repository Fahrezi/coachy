# F01 Test Report

## Scope

F01 — activity write path, storage wiring, duplicate detection, dependency/manifest foundation
(card `docs/reports/phase-06/features/F01-activity-write-path-and-duplicates.md`, AC-F01-1 …
AC-F01-10). No UI in this card, so the offline / 375 px / render-XSS items belong to F03/F04; the
untrusted-text and privacy invariants are pinned at module level here.

Suites: `tests/phase-06/f01-activity-write-path/**` (28 Vitest acceptance tests, cap 28) and two
QA `node --test` guard files (7 suites / 11 assertions — see §Caps and readings).

## Environment

- clean clone: **no** — phase-end only per `execution-rules.md` §5 / DR-76 item 5; run in place on
  `phase-06-activity-import` with the dev + QA working-tree changes present (`git status`: 12
  modified tracked files, new `apps/web/src/import/**`, `apps/web/src/storage/localDb*.ts`,
  `tests/phase-06/**`, `docs/reports/phase-06/**`; nothing staged, no commit made by QA).
- Node 22.19.0, pnpm 10.18.0, vitest 3.2.7. QA runner:
  `tests/phase-06/vitest.config.ts` (`root: tests/phase-06`, `environment: node`,
  `env: { NODE_ENV: 'test' }`).
- Determinism: injected clock (`deps`), injected byte source (`createActivityId`), injected IANA
  zone (`deriveLocalDate`), fixed instant table, in-memory `StorageAdapter` double, no network, no
  IndexedDB, no Worker, synthetic data only. No `sleep`, no skipped/focused/expected-fail test.

## Acceptance Evidence

| Criterion | Test or command | Result | Evidence |
|---|---|---|---|
| AC-F01-1 valid draft parses; each missing/invalid field rejected with its own path | `f01-draft-validation.acceptance.test.ts` — "accepts a complete draft, every import source and an all-null manual draft"; "rejects each omitted or wrongly-typed field and names only that field path" (15 fields × omitted + wrong-type matrix) | PASS | `Test Files 7 passed (7)` / `Tests 28 passed (28)` |
| AC-F01-2 exact `Activity` + shared-schema round-trip, measurements and laps verbatim | `f01-activity-record.acceptance.test.ts` — deep-equal vs the card field list, `activitySchema.parse(record)` equals record, laps order/copy, `elapsedTimeS` present/absent | PASS | same run; record assertions include `schemaVersion 1`, `deletedAt null`, `localDate`/`createdAt`/`updatedAt` from `deps` only |
| AC-F01-3 out-of-range + unknown key fail closed; bounded message free of values/URLs | `f01-draft-validation.acceptance.test.ts` — 15-entry out-of-range matrix, `source: 'strava'`, unknown key, hostile URL-shaped key (path ≤ 80 chars, message never echoes it), `ActivityDraftError.issues` keys exactly `['message','path']`, message ≤ 200 | PASS | same run; added hostile-key assertions this pass (§QA fixes) |
| AC-F01-4 canonical ULID + `RangeError` propagation | `f01-id-and-local-date.acceptance.test.ts` — zero/`0xFF` vectors, `createUlid` oracle, byte source asked once for 10 bytes, `-1 / 2^48 / 1.5 / NaN / short bytes` compared to `createUlid`'s own `RangeError` message | PASS | same run |
| AC-F01-5 IANA zone date, process `TZ` irrelevant, `RangeError` on bad zone | same file — 4 zones, day-boundary wrap both directions, `toLocalDate` oracle, `Mars/Olympus_Mons` / `''` / `'   '` / `'not a zone'` / `'+07:00'` / malformed instant; plus command-level `TZ=UTC` and `TZ=Pacific/Kiritimati` runs | PASS | `TZ=UTC … Tests 28 passed (28)`; `TZ=Pacific/Kiritimati … Tests 28 passed (28)` |
| AC-F01-6 `sha256Hex` known vectors + independent oracle, lowercase 64-hex | `f01-sha256.acceptance.test.ts` — `''` and `'abc'` published vectors, 1 MiB buffer vs `node:crypto`, input not mutated, one-byte change changes the digest | PASS | same run (613 ms, 1 MiB vector) |
| AC-F01-7 duplicate matrix incl. boundaries, null digest, empty list, tie-break | `f01-duplicates.acceptance.test.ts` — digest rule + priority, null-digest both ways, `±300 s` / `±301 s`, `5 %`-of-larger inclusive and just-outside, empty list, tie-break (earliest start, then lowest id, both input orders — now also inside the digest rule), frozen-input non-mutation | PASS | same run |
| AC-F01-8 store writes once per save, lists both collections, adapter errors surface unchanged; browser store lazy | `f01-activity-store.acceptance.test.ts` (one `write('activities', …)` per save, `list('activities')`/`list('plans')`, rejections identical by reference, no `console.` output, `laps` collection never written, same-file-twice = one activity) + `f01-local-db.acceptance.test.ts` (no IndexedDB present, construction does not throw, read settles, no logging) | PASS | same run |
| AC-F01-9 manifests/lockfile carry exactly the approved additions, one resolved copy | `f01-manifest-and-lockfile.test.mjs` — `apps/web` deps = pre-F01 set + 4 names, workspace links `link:…`, parser specifiers, devDeps/scripts unchanged, `packages/storage` key set with `exports` exact value, `src` file count 16, root scripts/deps, lockfile importer sets + one resolved copy each | PASS | `node --test … # pass 11 # fail 0` (×2) |
| AC-F01-10 no network/HTML sink/`console.`/`any`; `crypto.subtle` one call site | `f01-source-scan.test.mjs` — module existence + exported-symbol pins, forbidden sinks, no `Date.now`/`new Date`/`Math.random`/storage/Worker in the pure modules, `createLocalAdapter` only inside the factory, WebCrypto call sites exactly `import/duplicates.ts`, SHA-256 digest pinned | PASS | `# pass 11 # fail 0` (×2) |

## Guard Re-Pin Diffs (pre-authorized, DR-74 §D / DR-76 item 2)

| File | Before → After | Note |
|---|---|---|
| `tests/f01/lib.mjs` | `DR06_APP_DEPS.web` = 16 names → 16 names + `DR74_APP_DEPS_WEB` (`@coach/shared`, `@coach/storage`, `fit-file-parser`, `fast-xml-parser`) | membership check unchanged; no name removed |
| `tests/f01/workspace-contract.test.mjs` | `packages/storage` manifest key set `[dependencies, devDependencies, name, private, scripts, type, version]` → same list + `exports`; **added** `assert.deepStrictEqual(pkg.exports, { '.': './src/index.ts' })`; `src` set stays 16, runtime surface stays 16 | additive + new positive pin |
| `tests/f04/dependency-contract.test.mjs` | `ALLOWED_RUNTIME`/`REQUIRED_RUNTIME` `[react, react-dom, react-router-dom, zod]` → same + the 4 names; `FORBIDDEN`, per-importer structure, `packages/*` arms, resolved-copy assertions byte-identical | additive only |

Verified green after the re-pins: `tests/f01/workspace-contract.test.mjs` 58/58 pass,
`tests/f04/dependency-contract.test.mjs` 9/9 pass. Both extend `DR06_APP_DEPS` because it is their
only source of the `apps/web` allowlist, so both were broken by F01 and both were re-pinned.

**Left stale on purpose (phase-end pass, DR-76 item 3):**
`tests/phase-02/f01-record-envelope-and-ulid/f01-workspace-manifest.test.mjs` — `appAllow.web` still
lists the pre-F01 names. Run now: `# tests 11 # pass 10 # fail 1`, the single failure being
`apps/web/package.json: @coach/shared is outside the allowlist`. That file pins **no**
`packages/storage` manifest key set (re-pin item 4 does not apply), so it is the only stale pin F01
leaves behind.

## QA Test Fixes (QA-owned files; no production code touched)

| Id | File | Before → After | Why (evidence) |
|---|---|---|---|
| D-06-F01-1 (QA fixture, fixed) | `f01-fixtures.ts`, `f01-activity-record.acceptance.test.ts` | `OTHER_SHA256 = '0'.repeat(64)` → `'0123456789abcdef'.repeat(4)`; the uppercase-digest case now computes `OTHER_SHA256.toUpperCase()` into a named value and **first asserts the fixture really carries case** (`not.toBe(OTHER_SHA256)`, `/^[0-9A-F]{64}$/`) | An all-digit digest has no case, so `'0'.repeat(64).toUpperCase() === '0'.repeat(64)`: the input was a **valid lowercase digest**, accepted by the shared schema, and the old `toBeInstanceOf(Error)` assertion could never pass. Proven: `activitySchema.safeParse({… fileSha256: '0'.repeat(64)})` → `ACCEPTED (no error thrown)`; the new value's uppercase form → `REJECTED (throws)`. Nothing was weakened: the negative case is now real and guarded against regression. |
| D-06-F01-2 (QA guard, fixed) | `f01-source-scan.test.mjs` | call-site detection `source.includes('crypto.subtle')` → `WEB_CRYPTO_PATTERN` covering `crypto.subtle`, `crypto?.subtle`, `globalThis.crypto`, aliased `subtle.digest`; positive pin `/crypto\.subtle\.digest/` → `/\.digest\s*\(\s*['"]SHA-256['"]\s*,/` + `toString(16)`; added detector bite controls (alias form matches, bare `crypto` identifier does not); "no hashing library" check now also covers double-quoted specifiers | The implementation reaches WebCrypto as `const subtle = globalThis.crypto?.subtle` and calls `subtle.digest('SHA-256', …)`, so the old literal pin failed while the old **detector** passed for the wrong reason (it was matching the string inside the `throw new Error('sha256Hex: crypto.subtle is unavailable…')` message, not a call). First run: `not ok 7 … The input did not match the regular expression /crypto\.subtle\.digest/`. The new pattern is strictly wider (it would catch an aliased second call site) and pins the algorithm. Not a product defect: REQ-F01-5 holds — `apps/web/src` has exactly one WebCrypto site and the digests match `node:crypto`. |

Both were authored-by-QA bugs, found and fixed inside this verify pass; **no acceptance criterion,
tolerance or guardrail was lowered**, no assertion deleted.

## Extra Checks

- **security/XSS**: four script payloads stay inert data through the write path and still satisfy
  `activitySchema`; C0/C1 control characters stripped (`'a\0b\1c\x1bd'` → `abcd`); note 200
  accepted / 201 rejected; unknown key that is a URL is reported on a **bounded** path with a
  message that never echoes it; `ActivityDraftError` message ≤ 200 chars and value-free.
- **failure modes**: adapter rejections surface by identity for all three store methods (not
  swallowed, not logged); bad clock / short byte source propagate `createUlid`'s own `RangeError`;
  unknown/offset/empty zone and malformed instant throw `RangeError`; duplicate tie-break and empty
  list deterministic.
- **privacy invariants**: no `console.` in any F01 module (source scan + `vi.spyOn` on all five
  console methods during store and browser-store flows, zero calls); no `fetch`/XHR/WebSocket/
  beacon/`http(s)://`; no `localStorage`/`sessionStorage`/`indexedDB` in the pure modules.
- **offline / 375 px**: n/a (no UI in F01; F03/F04 own it).
- **determinism / flakiness**: F01 suite run **2×** (28/28 both), plus `TZ=UTC` and
  `TZ=Pacific/Kiritimati` (28/28 each) → AC-F01-5 command-level check; guard files run **2×**
  before and **2×** after Prettier (11/11 each). No rerun-until-green, no flake observed.
- **regression (phase-end deferred)**: full Phases 01–06 regression is DR-76 item 5 work; only the
  directly affected guards were run here (`tests/f01`, `tests/f04`, phase-02 manifest run recorded
  above).

## Commands Run (reproduced independently, this pass)

| Command | Result | Last output |
|---|---|---|
| `pnpm install --frozen-lockfile` | PASS | `Lockfile is up to date, resolution step is skipped` / `Done in 515ms` |
| `pnpm exec vitest run --config tests/phase-06/vitest.config.ts` (×2) | PASS | `Test Files 7 passed (7)` / `Tests 28 passed (28)` |
| `TZ=UTC` / `TZ=Pacific/Kiritimati` same command | PASS | `Tests 28 passed (28)` both |
| `node --test tests/phase-06/f01-activity-write-path/*.test.mjs` (×2, then ×2 post-format) | PASS | `# tests 11 # pass 11 # fail 0` |
| `node --test tests/f01/workspace-contract.test.mjs` | PASS | `# tests 58 # pass 58 # fail 0` |
| `node --test tests/f04/dependency-contract.test.mjs` | PASS | `# tests 9 # pass 9 # fail 0` |
| `node --test tests/phase-02/f01-record-envelope-and-ulid/f01-workspace-manifest.test.mjs` | 1 known stale pin | `# tests 11 # pass 10 # fail 1` — `apps/web/package.json: @coach/shared is outside the allowlist` |
| `pnpm lint` | PASS | `> eslint .` (no findings) |
| `pnpm typecheck` | PASS — **8** `Done` | `packages/planner typecheck: Done` / `apps/web typecheck: Done` |
| `env -u NODE_ENV pnpm test` | PASS | `Test Files 74 passed (74)` / `Tests 2134 passed (2134)` |
| `NODE_ENV=production pnpm test` | PASS | `Test Files 74 passed (74)` / `Tests 2134 passed (2134)` |
| `pnpm format:check` | PASS | `All matched files use Prettier code style!` |
| `pnpm build` | PASS | `dist/assets/index-DXtZEPP7.css 7.40 kB │ gzip: 2.35 kB`, `dist/assets/index-cWnSMChS.js 348.71 kB │ gzip: 108.40 kB`, `precache 7 entries (348.45 KiB)`, `Done` |

Measured bundle equals the dev report (JS byte-identical to the DR-71 baseline — no page imports the
new modules yet; CSS `7.36 → 7.40 kB` is the measured new baseline, not waived).

## Caps and readings

- Vitest acceptance tests: **28** (cap 28) — unchanged by this pass (assertions were added inside
  existing tests, no test added).
- `node --test`: **2 guard files, 7 suites, 11 assertions** (F01 allocation "28/6"). Read as guard
  files/suites (2 ≤ 6, 7 is the only figure above 6 if suites are counted); nothing was deleted or
  merged away, so this is reported rather than re-cut. **PM ruling requested if the cap counts
  `it()` blocks** — F01 would then be 11 vs 6.
- No mutation testing, no cross-timezone matrix (two process-`TZ` runs only), no full root gauntlet
  beyond the requested install/lint/typecheck/test/format/build.

## Defects

| Id | Severity | Spec ref | Repro | Expected vs actual |
|---|---|---|---|---|
| — | — | — | — | **No production defect found.** No blocker, no major, no minor against AC-F01-1 … AC-F01-10. |

Defects fixed inside QA-owned assets: **D-06-F01-1** (fixture bug, severity n/a — QA asset) and
**D-06-F01-2** (guard bug, severity n/a — QA asset), both detailed above with before → after and
evidence.

## Notes for the gate (no action taken by QA)

1. **Two behaviours are dev-reported contract notes, not card text** — PM should ratify them,
   because QA tests now pin them: (a) the extra export `parseActivityDraft(input)` (the card names
   the schema and the error class but no validation entry point); (b) `deriveLocalDate` rejects a
   bare UTC offset (`'+07:00'`) with `RangeError` before delegating, although the shared
   `toLocalDate` would resolve it — pinned as fail-closed in `f01-id-and-local-date.acceptance.test.ts`
   under DR-75 item 6 ("explicit IANA zone").
2. **`elapsedTimeS: null` → absent field**: the shared record schema makes `elapsedTimeS` optional,
   not nullable, so "not recorded" is represented by omission. Pinned by AC-F01-2 as a conditional
   assertion (`?? undefined`), i.e. the test does not force one spelling on F03/F04 — flagged so the
   gate can decide if it should become an exact pin.
3. **Stale phase-02 pin** is the only cross-phase red left (see above); all other re-pins are
   complete and green.
4. **Bundle/CSS baseline**: CSS `7.40 kB` is the new measured baseline (DR-71-style re-pin is a
   PM call at phase end).

## Verdict

**PASS WITH NOTES** — all ten acceptance criteria are proven by automated tests plus reproduced
commands; zero production defects. The verdict is not a bare PASS only because two dev contract
notes are now test-pinned and need gate ratification (note 1), one cross-phase guard is deliberately
left stale for the phase-end pass, and the QA fixtures/guards themselves had to be repaired twice
(D-06-F01-1, D-06-F01-2) — all fixes additive, nothing lowered.
