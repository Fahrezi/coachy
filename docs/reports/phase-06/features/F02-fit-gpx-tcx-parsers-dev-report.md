# F02 Developer Report

## Task

F02 — pure FIT / GPX / TCX parsers (10 MB cap, typed errors, laps or 1 km auto-splits).
Card: `docs/reports/phase-06/features/F02-fit-gpx-tcx-parsers.md`.

## Files Changed

New files only (no existing file edited):

- `apps/web/src/import/parse/limits.ts` + `limits.test.ts`
- `apps/web/src/import/parse/errors.ts` + `errors.test.ts`
- `apps/web/src/import/parse/schema.ts` + `schema.test.ts`
- `apps/web/src/import/parse/normalize.ts` + `normalize.test.ts`
- `apps/web/src/import/parse/fit.ts` + `fit.test.ts`
- `apps/web/src/import/parse/gpx.ts` + `gpx.test.ts`
- `apps/web/src/import/parse/tcx.ts` + `tcx.test.ts`
- `apps/web/src/import/parse/index.ts` + `index.test.ts`
- `docs/reports/phase-06/features/F02-fit-gpx-tcx-parsers-dev-report.md` (this report)

Not edited: `tests/**` (fixtures are QA-owned), `apps/web/package.json`, root files, PM docs,
`apps/web/src/source-scan.test.ts` (no pin needed — its explicit path list uses `toContain`, so a new
file does not red it; the tree-wide rules of that scan all pass over the new modules; DR-10 rule 1
followed, no exception requested).

## How To Run

```sh
pnpm vitest run --project apps/web import/parse     # the 8 colocated parse suites (103 tests)
pnpm test                                           # root suite, includes them
```

Public surface (`apps/web/src/import/parse/index.ts`), exactly the card's interface contract:

```ts
export { ImportError } from './errors';                       // code: too-large | unsupported-format | corrupt | no-records
export { MAX_IMPORT_BYTES, MAX_LAPS } from './limits';        // 10 * 1024 * 1024, 500
export { parsedActivitySchema } from './schema';              // strict zod schema
export type { ImportFormat, ParsedActivity } from './schema';
export function detectFormat(fileName: string, bytes: Uint8Array): ImportFormat;
export function parseActivityFile(fileName: string, bytes: Uint8Array): ParsedActivity;
```

`parseActivityFile` order: `too-large` gate → `detectFormat` → format parser → strict-schema
validation, with every throw converted to `ImportError` (REQ-F02-8).

## Tests Added

103 colocated dev tests in 8 files (QA's ≤ 40 Vitest acceptance tests are separate):

- `limits.test.ts` (4): 10 MiB cap, 500-lap cap, 1 km split width, shared measurement bounds.
- `errors.test.ts` (6): code + message per code, ≤ 200 chars, control-character stripping,
  truncation, message carries no file name/URL/value, `TypeError`/`RangeError`/string → `corrupt`.
- `schema.test.ts` (12): strict object, the `…sssZ` instant form, non-integer rejection, 0 m and
  500 001 m rejection, HR 300/24/251, cadence 400, elevation 10 001 m, `NaN`/`Infinity`, 500 vs 501
  laps.
- `normalize.test.ts` (18): instant round-trip, offset/space/whole-second forms, impossible dates
  (`2026-02-30`, `2025-02-29`, `24:00`, `:60`), half-up averages, `maxOrNull`, elevation gain,
  haversine (equator degree, nulls), device laps, 1 km splits with a partial final split, unusable
  lap fallback, 500-lap cap, sub-meter remainder dropped, decreasing sample ignored.
- `fit.test.ts` (14): synthetic FIT built with the library's own `FitEncoder` (14-byte header,
  `.FIT` magic, file CRC): happy path, no bike-cadence doubling, device laps, moving-time fallback
  chain, record-only fallback, auto-splits, no-split case, bad CRC, two truncations, header-only
  `no-records`, zero distance, out-of-bound distance, out-of-bound HR, determinism.
- `gpx.test.ts` (18): distance within the 1 % band of an independently computed haversine, times,
  avg/max HR, cadence, elevation gain; `gpxtpx:hr` vs `ns3:hr` equivalence; 1 km splits with a
  partial lap; no-time-point laps case; DOCTYPE (3 casings), ENTITY/entity-bomb, no entity
  expansion, wrong/missing root, malformed XML, `<script>` payload, 10 000-character name, NUL in
  text, no-records, zero distance, HR 300, cadence 400, 20 000 m gain, > 500 km, determinism.
- `tcx.test.ts` (15): lap sums, weighted avg HR, max HR, lap cadence, elevation gain, device laps;
  auto-split fallback, point-less file with `laps: []`, position-distance fallback, DOCTYPE/ENTITY,
  wrong root, malformed XML, script payload, HR/cadence/distance/duration bounds, determinism.
- `index.test.ts` (16): detection matrix (extension + magic, uppercase, mismatch in every
  direction, unknown/missing extension, unknown root, empty file), happy path per format through
  `parseActivityFile`, exactly 10 MiB accepted by the gate, 10 MiB + 1 `too-large`, a **200-input
  seeded corpus** (untouched/truncated/mutated fixtures + random bytes) where only `ImportError`
  escapes with a ≤ 200-char control-free message and each input stays under 1 s, hostile file name
  never echoed, three-run determinism, and a self-scan that the 8 modules use no
  network/DOM/worker/clock/`Math.random`/console/storage/external origin.

## Commands Run

| Command | Result | Last output lines |
|---|---|---|
| `pnpm install --frozen-lockfile` | PASS | `Lockfile is up to date, resolution step is skipped` / `Already up to date` / `Done in 509ms using pnpm v10.18.0` |
| `pnpm lint` | PASS | `eslint .` → no diagnostics (exit 0) |
| `pnpm typecheck` | PASS | 8 `typecheck: Done` lines (`apps/api`, `apps/web`, `packages/{agent,coach-engine,fitness,planner,shared,storage}`), last: `apps/web typecheck: Done` |
| `env -u NODE_ENV pnpm test` | PASS | `Test Files 82 passed (82)` / `Tests 2237 passed (2237)` |
| `NODE_ENV=production pnpm test` | PASS | `Test Files 82 passed (82)` / `Tests 2237 passed (2237)` |
| `pnpm format:check` | PASS, then FAIL on QA-owned in-progress files | First full run: `Checking formatting...` / `All matched files use Prettier code style!`. Final full run (QA began authoring F02 fixtures in parallel): `[warn] tests/fixtures/phase-06/activity-files.ts`, `[warn] tests/phase-06/f02-parse/f02-helpers.ts`, `Code style issues found in 2 files`. My own files are clean: `pnpm exec prettier --check "apps/web/src/import/parse/**/*.ts"` → `All matched files use Prettier code style!` |
| `pnpm build` | PASS | `dist/assets/index-DXtZEPP7.css 7.40 kB │ gzip: 2.35 kB`, `dist/assets/index-cWnSMChS.js 348.71 kB │ gzip: 108.40 kB`, `precache 7 entries (348.45 KiB)`, `Done` |
| `pnpm vitest run --project apps/web import/parse` | PASS | `Test Files 8 passed (8)` / `Tests 103 passed (103)` |

The two root runs were also executed with `NODE_ENV` unset; the four-value matrix (unset,
`development`, `test`, `production`) is the phase gate's check (DR-12 B addendum) — I ran the two
the card's task list asked for.

**Build/bundle:** the app does not import the parse modules yet (F03 adds the worker call site), so
the JS bundle is byte-identical to the F01/DR-71 baseline and the CSS is unchanged at `7.40 kB`
(same content hash `index-DXtZEPP7.css`, `index-cWnSMChS.js`). Initially the CSS moved to
`7.46 kB`; the cause was Tailwind's source scan picking words out of my comments (`fixed`,
`visible`, `collapse`, `invisible`, `hidden`) and emitting `.fixed`/`.visible`/`.collapse`/
`.invisible`/`.hidden` rules. Rewording five comments removed the churn, so **no bundle or CSS
re-pin is needed for F02**; the parser libraries' real cost lands with F03, when the worker imports
them.

## Assumptions

Where the card is silent (mirrored in the module doc comments):

1. **GPX distance** has no field in the format, so it is the haversine sum over consecutive
   `trkpt` `lat`/`lon` using the mean Earth radius `6 371 008.8 m`. A point with a missing,
   non-finite or out-of-range coordinate adds 0 m.
2. **GPX/TCX moving time.** GPX reports none: `movingTimeS = elapsedTimeS` = first→last timed point.
   TCX: `movingTimeS` = Σ `Lap/TotalTimeSeconds`, `elapsedTimeS` = full `Trackpoint` span (falls
   back to the lap sum when there are fewer than two timed points). FIT follows the card's chain
   `total_moving_time → total_timer_time → elapsed`; a present-but-zero duration counts as "not
   reported" and falls through.
3. **1 km auto-splits** interpolate a boundary's time linearly between the two cumulative-distance
   samples it falls between, so each full split is exactly 1000 m and its duration is the time spent
   inside it; the trailing remainder is one lap when it still rounds to ≥ 1 m (a sub-meter remainder
   cannot be a lap: the shared lap schema requires a positive whole-metre distance). Auto-split laps
   carry `avgHr: null` — the file supplies no per-split HR.
4. **Empty file** with a supported extension → `no-records` (REQ-F02-2); an empty file with an
   unknown/missing extension → `unsupported-format` (the extension is decided first).
5. **Zero, negative and FIT invalid sentinels** (`0xFF`, `0xFFFF`, `0xFFFFFFFF`) in an *optional*
   measurement mean "not reported" and become `null`; a **positive** value outside the shared bounds
   is `corrupt`. Without this, every real device file with an unused HR/cadence slot would fail
   closed.
6. **Unusable device laps** (0 or > 500 entries, a missing/zero/negative distance, a bad duration)
   are not corruption: the auto-split fallback runs instead (REQ-F02-6).
7. **Format sniffing** reads the first 4096 bytes. Extension decides first; a FIT header needs the
   header-size byte `0x0C`/`0x0E` plus a plausible protocol-version byte; an XML document needs the
   root element the extension implies (`gpx` / `TrainingCenterDatabase`), so a renamed TCX in a
   `.gpx` file is `unsupported-format`. A declaration with no root inside the sniff window is
   treated as XML of that extension and the format parser then decides between an activity,
   `no-records` and `corrupt`.
8. **XML configuration** (one pinned object, REQ-F02-4): `removeNSPrefix: true` (how `ns3:hr` and
   `gpxtpx:cad` become local names), `ignoreAttributes: false`, `parseTagValue: false`,
   `trimValues: true`, `htmlEntities: false`, `processEntities: false` (so not even the five
   predefined entities are expanded), and one shared `isArray` name list for both formats.
   `<!DOCTYPE`/`<!ENTITY` is refused case-insensitively **before** the parser sees the text.
9. **Instants** are parsed and formatted with pure integer civil-date arithmetic (no `Date`, no
   `Date.parse`), so the result cannot depend on the process `TZ`, the locale or engine rollover
   leniency; impossible components (`2026-02-30`, `24:00`, `:60`, `+24:00`) are rejected.
10. **FIT timestamps** come back from the library as `Date` objects although its typings say
    `string`; they are read through a duck-typed `getTime()` (no clock is read, no `Date`
    constructor is referenced) and also accept a string.
11. **Shared XML reader placement.** The card allows no extra module, so the reader
    (`decodeText`, `xmlRootName`, `readXmlDocument`, `asNode`/`asNodes`/`asText`) lives in
    `gpx.ts` and `tcx.ts` imports it. One configuration, one guard, no drift.
12. Lap/measurement rounding: distance to the nearest metre, durations to the nearest second,
    averages half-up (`Math.round` for the non-negative values a run produces); everything is
    rounded once, before validation.

## Known Gaps

1. **FIT cadence cannot be read from the parsed output (flag for PM/QA).** REQ-F02-3/DR-75 item 8
   allow only `avg_running_cadence`. `fit-file-parser@3.1.3` maps fields through its own profile
   table and silently drops session field 146: I built a synthetic FIT carrying both
   `avg_cadence = 84` (bike) and `avg_running_cadence = 88` and the parsed session contained only
   `avg_cadence`. So **FIT `cadence` is always `null`** — the honest literal reading ("no bike
   doubling, absent means null"). AC-F02-2's FIT cadence expectation must therefore be `null`;
   if PM wants a real value it needs either a card authorising a raw session-field decode beside the
   library, or a DR-75 mapping change (e.g. accepting record-level running cadence). I did **not**
   invent a mapping.
2. **QA FIT fixtures** must be byte-valid (14/12-byte header with `.FIT`, correct file CRC) because
   the reader runs with `force: false`; a bad CRC stops the library before the callback and is
   reported as `corrupt`. My tests build such a file with the library's exported `FitEncoder`, which
   QA can reuse or ignore. QA's fixture module (`tests/fixtures/phase-06/activity-files.ts`) appeared
   while I was finishing; I did not read or modify `tests/**`.
3. **GPX fixtures** need lat/lon geometry: a GPX with per-point `distance` extensions but no
   coordinates yields `no-records`/`corrupt`, because distance is derived from positions only.
4. `apps/web/src/source-scan.test.ts` needed no edit (see Files Changed); if QA wants the parse
   modules named explicitly in its path list that is an additive QA/guard decision, not a break.
5. **`pnpm format:check` is red on two QA-owned files that appeared while I was finishing**
   (`tests/fixtures/phase-06/activity-files.ts`, `tests/phase-06/f02-parse/f02-helpers.ts`).
   `tests/**` is QA-owned and outside my Allowed Files, so I did not format them; the full-repo
   check passed before they existed and my own files are Prettier-clean. It should clear when QA
   finishes authoring; it is not an F02 code defect.
6. Not in scope and not done: the worker boundary, UI, save path, duplicate detection (F01/F03),
   Strava, `.gz`/`.zip`, multi-activity files, route/map data, splits beyond 1 km, HR-zone or pace
   derivation.
7. No new dependency, config, script or root-script change was made (the two libraries and the
   workspace links landed in F01 per DR-74).

## Safety-Critical Code To Review

Flagged for QA (AGENTS: parsers and fail-closed bounds are safety-critical; please add adversarial/
property coverage):

- `apps/web/src/import/parse/gpx.ts` — **the XML guard**: `<!DOCTYPE`/`<!ENTITY` refusal
  (case-insensitive, pre-parse), `processEntities: false` + `htmlEntities: false` (no entity
  expansion), the start-of-document/root-name check, namespace-prefix stripping and the single
  `isArray` list. Adversarial cases worth attacking: nested `<!DOCTYPE`, `<! --` splits, entity
  bombs, a 10 MiB document, deeply nested elements, `\u0000` inside text.
- `apps/web/src/import/parse/index.ts` — **the 10 MiB gate before parsing** and the "only
  `ImportError` escapes" conversion; a boundary pair (exactly 10 MiB / +1 byte) and a fuzz corpus
  are the right tests.
- `apps/web/src/import/parse/schema.ts` — **fail-closed bounds** (distance `1..500 000`,
  durations `0..604 800`, HR `25..250`, cadence `0..300`, elevation `0..10 000`, laps ≤ 500);
  mutation candidates: widen a bound, drop `.int()`, drop `strictObject`.
- `apps/web/src/import/parse/errors.ts` — **message bounding** (≤ 200 chars, control characters
  stripped, no file name/content). Mutation candidate: return the raw message.
- `apps/web/src/import/parse/normalize.ts` — **split builder** (500-lap cap, final partial split,
  no negative/zero-distance lap) and the instant parser/formatter (no clock, no TZ dependence,
  impossible dates rejected). Mutation candidates: drop the cap, accept `2026-02-30`, use local
  rather than UTC arithmetic.
- Determinism: every parse is a pure function of the bytes; the 200-input seeded corpus and the
  three-run equality tests are the dev-side evidence, and QA's `TZ`/`NODE_ENV` pairs close AC-F02-10.

## Rework 1 (per DR-78 / `F02-fit-gpx-tcx-parsers-gate.md` R-01, R-02, R-03)

Gate verdict: **SEND BACK**, 2 major (D-06-F02-1, D-06-F02-3) + 1 minor (D-06-F02-2), rework loop
**1/3**, no defect waived or backlogged. All three are addressed below; the 4 deterministic red tests
in `tests/phase-06/f02-parse/**` flip **PASS unedited** (I did not touch `tests/**`).

### Files changed in this rework

Production (3, all inside the gate's Allowed Files):

- `apps/web/src/import/parse/gpx.ts` — exported `hasForbiddenDeclaration` (the one existing
  `/<!\s*(?:DOCTYPE|ENTITY)/i` check), added `assertWellFormed` (`XMLValidator`) and wired it into
  `readXmlDocument`; module doc updated.
- `apps/web/src/import/parse/index.ts` — `detectFormat` refuses a forbidden declaration as `corrupt`
  after the extension/empty gates and before the root-name sniff, using the imported shared check.
- `apps/web/src/import/parse/tcx.ts` — `trackPointOf` HR/cadence resolution gains the point-level
  local name and one `Extensions/<child>/hr|cad` level (`extensionMeasurementOf`); module doc updated.

Colocated dev tests (3): `gpx.test.ts` (18 → 21), `tcx.test.ts` (15 → 20), `index.test.ts` (16 → 22).

Not touched: `tests/**` and `tests/fixtures/**` (QA-owned), `apps/web/package.json`, any root file,
`pnpm-lock.yaml`, PM docs, other modules. No new dependency, no config change, no `any`, no new file.

### R-01 — malformed / truncated XML fails closed with `corrupt`

`readXmlDocument` order is now `decodeText` → forbidden-declaration refusal (unchanged) →
`XMLValidator.validate` → root-name check → `XMLParser` → `asNode`. The validator's verdict must be
literally `true`; an error object, or a throw from the validator, becomes `ImportError('corrupt')`.
The validator's own text/code/line/column is dropped, so the message stays the plain bounded
`IMPORT_ERROR_MESSAGES.corrupt` (67 characters, no content, no file name). `XMLParser` still runs in
the one pinned configuration (`processEntities:false`, `htmlEntities:false`, `removeNSPrefix:true`,
same `isArray` list) — nothing in the parser config or the namespace/entity rules changed.

Before → after (QA fixture measurements; “before” is the gate's DR-78 measurement, “after” is
measured in this rework with a temporary harness that has been deleted):

| Fixture | Before (DR-78) | After (measured) |
|---|---|---|
| `GPX_MALFORMED` (`malformed.gpx`, cut mid-document) | returned `distanceM 56, movingTimeS 30` | `ImportError('corrupt')`, plain bounded message |
| `TCX_MALFORMED` (`malformed.tcx`, mismatched `</TrackPoint>`) | returned `distanceM 1100, movingTimeS 330, splitSource 'laps'` | `ImportError('corrupt')`, plain bounded message |
| cut GPX (document cut before any closing tag / 2 points, no closing tags) | returned a `ParsedActivity` with numbers | `ImportError('corrupt')` |
| `GPX_HOSTILE_CONTROL_CHARS` (control chars + `<img src=x onerror=…>`) | parsed as data | `ImportError('corrupt')` (see risk note) |

Unchanged and re-asserted green: `no-records` for a well-formed record-less document
(`<gpx><trk><trkseg/></trk></gpx>`, `<gpx/>`), `unsupported-format` for a well-formed wrong root,
determinism (same bytes → deep-equal), `TZ`/`NODE_ENV` independence, `GPX_HOSTILE_TEXT` (well-formed,
script payload inside escaped text) still parses as data.

**Risk checked and reported, not papered over:** `GPX_HOSTILE_CONTROL_CHARS` is rejected by the
validator (its `<img src=x onerror=alert(1)>` attribute has no value), so an AC-F02-7 "hostile text"
input now takes the **rejection** branch — which AC-F02-7 explicitly allows ("stays data **or** is
rejected"). The message is bounded and payload-free, so QA's either-outcome assertion stays green.

**Validator-vs-green-fixture audit:** I ran `XMLValidator.validate` over every GPX/TCX fixture in
QA's fixture module. Accepted (`true`): `GPX_DOCTYPE` (the pre-parse declaration guard fires first),
`GPX_HOSTILE_TEXT`, `GPX_NO_EXTENSIONS`, `GPX_RUN`, `GPX_SMALL_AUTO_SPLITS`, all `TCX_*` fixtures
except the two below. Rejected: `GPX_MALFORMED`, `TCX_MALFORMED`, `GPX_HOSTILE_CONTROL_CHARS`,
`GPX_ENTITY_BOMB` and `TCX_ENTITY` (both already refused earlier by the declaration guard). No
fixture that a currently green assertion requires to parse is rejected, so the validator was **not**
weakened and no stop-and-report condition was hit.

**Cost:** the validator is a single linear scan — 42 ms for the 10 MiB `padded-10mb.gpx` fixture
(10 ms for 2 MiB), so the AC-F02-3 at-cap case still parses inside the suite budget.

### R-02 — `<!DOCTYPE`/`<!ENTITY` is `corrupt`, never `unsupported-format`

Before: `xmlRootName` reads `!DOCTYPE`/`!doctype`/`!DoCtYpE` as the root name, so the sniffed root
never matches and detection threw `unsupported-format` ("This file type is not supported") before the
reader's refusal could classify it.

After: in `detectFormat`, after the extension gate (`extension === null` → `unsupported-format`) and
the empty-bytes gate (→ `no-records`), for the XML extensions only, the sniffed 4096-byte head is
tested with the **imported** shared check (`hasForbiddenDeclaration` from `gpx.ts`) → `corrupt`.
There is still exactly one declaration definition (no duplicate regex); a dev test now scans the
eight modules and fails if the pattern appears anywhere but `gpx.ts`.

Before → after: `GPX_DOCTYPE`, `GPX_ENTITY_BOMB`, `TCX_ENTITY` → `corrupt` (before
`unsupported-format`); a DOCTYPE inside the root stays `corrupt` via the reader; a DOCTYPE placed
beyond the 4096-byte sniff window is still `corrupt` via the parser, so together the two guards leave
no DOCTYPE/ENTITY input reaching `unsupported-format` (both paths are asserted). Unchanged:
`run.txt` + DOCTYPE → `unsupported-format`, empty `.gpx`/`.tcx` → `no-records`, empty unknown
extension → `unsupported-format`, `.fit` magic-byte rules, `run.gpx` with `<TrainingCenterDatabase/>`
→ `unsupported-format`, BOM/prolog/comment/PI handling, the declaration-without-root-in-window
fallback, the 10 MiB gate before detection, bounded payload-free message.

### R-03 — TCX `Extensions` heart rate (`ns3:hr`) and cadence

Before: `trackPointOf` read only `HeartRateBpm/Value` and a point-level `hr`, so a standard Garmin
file (HR only in `ActivityExtension`) imported with `avgHr/maxHr: null`.

After — resolution order per measurement: (1) `HeartRateBpm/Value` (cadence: `Cadence`), (2) the
point-level local name `hr`/`cad`, (3) the activity extension: each `Extensions` entry → its child
element (`TPX`, any name) → a scalar whose **local name** is `hr`/`cad`, first finite value in
document order. Exactly that one level is descended — nothing deeper, no other element name is
guessed, so REQ-F02-5's "anything else is ignored, never guessed" still holds. Bike cadence is still
never doubled, `ParsedActivity`/`parsedActivitySchema` are unchanged, no export was added to
`tcx.ts`, and the HR `25..250` / cadence `0..300` bounds still fail closed (`corrupt` either way).

Before → after: `TCX_NS3_HR` `avgHr/maxHr` `null/null` → **`152`/`152`**, cadence `176` unchanged,
distance `1200`, moving time `360`, elevation gain `6`, `splitSource 'laps'` and the single device lap
(with `avgHr: null`, since the lap element carries no `AverageHeartRateBpm`) unchanged. No currently
green assertion was bent and the cadence half did not conflict with one.

### Tests added in this rework (14, all colocated; no QA test edited, still 40 / 4 guard files)

- `gpx.test.ts` (+3): 8 malformed documents (cut before any closing tag, two points with no closing
  tags, unterminated `<gpx`, truncated `<?xm`, mismatched closing tag, stray extra `</gpx>`,
  unterminated `<trk>` around the track, a closing tag that was never opened) must be `corrupt`;
  the message must be the plain `IMPORT_ERROR_MESSAGES.corrupt` (no validator text/line/column, no
  content); a well-formed record-less document and a wrong root keep their documented outcomes.
- `index.test.ts` (+6): DOCTYPE/lowercase/`<!  DocType`/ENTITY/`<!  EnTiTy` before the root → `corrupt`
  for `.gpx` and `.tcx` on both `detectFormat` and `parseActivityFile`; entity-bomb internal subset →
  `corrupt`; extension + empty-file gates still win; DOCTYPE inside the root and beyond the sniff
  window → `corrupt`; well-formed wrong root still `unsupported-format`; a source scan proving the
  declaration pattern exists exactly once (in `gpx.ts`).
- `tcx.test.ts` (+5): `Extensions/TPX/hr`+`/cad` read with totals unchanged; precedence
  `HeartRateBpm` → point-level `hr` → extension; first value in document order; deeper nesting and
  other element names (`heartrate`, `cadence`) stay `null`; out-of-range extension HR `300` /
  cadence `400` → `corrupt`. Fixture builder gained one optional `rawXml` field (test-only).

### Commands run for this rework

| Command | Result | Last output lines |
|---|---|---|
| `pnpm install --frozen-lockfile` | PASS | `Lockfile is up to date, resolution step is skipped` / `Already up to date` / `Done in 517ms using pnpm v10.18.0` |
| `pnpm lint` | PASS | `eslint .` → no diagnostics (exit 0) |
| `pnpm typecheck` | PASS | 8 `typecheck: Done` lines (`apps/api`, `apps/web`, `packages/{agent,coach-engine,fitness,planner,shared,storage}`), last: `apps/web typecheck: Done` |
| `env -u NODE_ENV pnpm test` | PASS | `Test Files 82 passed (82)` / `Tests 2251 passed (2251)` |
| `NODE_ENV=production pnpm test` | PASS | `Test Files 82 passed (82)` / `Tests 2251 passed (2251)` |
| `pnpm format:check` | PASS | `Checking formatting...` / `All matched files use Prettier code style!` |
| `pnpm build` | PASS | `dist/assets/index-DXtZEPP7.css 7.40 kB │ gzip: 2.35 kB`, `dist/assets/index-cWnSMChS.js 348.71 kB │ gzip: 108.40 kB`, `precache 7 entries (348.45 KiB)`, `Done` |
| `npx vitest run --project apps/web import/parse` | PASS | `Test Files 8 passed (8)` / `Tests 117 passed (117)` (was 103) |
| `npx vitest run --config tests/phase-06/vitest.config.ts f02-parse` | PASS | `Test Files 8 passed (8)` / `Tests 40 passed (40)` — the 4 reds flipped unedited, still 40 tests |
| `node --test tests/phase-06/f02-parse/*.test.mjs` | PASS | `# tests 19` / `# pass 19` / `# fail 0` (4 guard files) |

Root suite count moved 2237 → 2251 (+14 = exactly the dev tests added). Bundle and CSS are
byte-identical to the F01/DR-71 baseline (same content hashes) because the app still does not import
the parse modules (F03 adds the worker call site), so no re-pin is needed for F02.

### Assumptions and known gaps (rework)

1. `fast-xml-parser@5.12.1` still exports `XMLValidator` (the already-installed dependency, DR-74);
   its typings mark the class `@deprecated` in favour of a newer package, but adding a dependency is
   not allowed and the gate names this export, so it is used as-is. No new dependency.
2. `XMLValidator.validate` takes the **decoded text**, which is why the gate's order
   (`decodeText` → declaration → validator → root → parser) is implementable without a second decode.
   A validator throw (never observed in the fixture audit or the 200-input corpus) is mapped to
   `corrupt`, so no non-`ImportError` can escape.
3. The validator defaults (`allowBooleanAttributes: false`, `unpairedTags: []`) are kept: a tag
   attribute without a value is not well-formed XML, so rejecting it is the fail-closed reading. That
   is what turns `GPX_HOSTILE_CONTROL_CHARS` into `corrupt` (allowed by AC-F02-7, see risk note).
4. Validation cost is bounded and linear (42 ms at the 10 MiB cap); the FIT path is untouched, so no
   `too-large`/FIT behaviour changed.
5. `apps/web/src/import/parse/index.ts` now imports one more name from `gpx.ts`; no new module, no
   new public export of the package surface (only `gpx.ts` gained `hasForbiddenDeclaration`, which the
   gate's R-02 explicitly authorises).
6. Out of scope and untouched by this rework: FIT cadence (`B-06-05`), split/lap defaults, the worker
   boundary and UI (F03), commit (not authorised until ACCEPT, `B-06-06`).

### Safety-Critical Code To Review (rework additions)

- `apps/web/src/import/parse/gpx.ts` — **`assertWellFormed`**: the new fail-closed gate for the worst
  defect class (a truncated upload importing as a complete activity). Adversarial angles worth
  attacking: truncation at every byte offset, closing-tag mismatch, stray closing tag, a cut
  `<?xml`/`<!DOCTYPE`, a 10 MiB comment-padded document, `\u0000` in text, and the message (must stay
  the plain bounded one — no validator text, line, column or content).
- `apps/web/src/import/parse/gpx.ts` — **`hasForbiddenDeclaration`**: now the single declaration
  definition used by both detection and the reader; case and whitespace variants (`<!doctype`,
  `<!  DocType`, `<!EnTiTy`) must stay `corrupt` and the pattern must not become stateful.
- `apps/web/src/import/parse/index.ts` — **classification order**: extension → empty → declaration →
  root; a regression here turns `corrupt` back into `unsupported-format` for a hostile DTD upload.
- `apps/web/src/import/parse/tcx.ts` — **`extensionMeasurementOf`**: a new untrusted-XML read path.
  Attack it with depth (`Extensions/a/b/hr`), unknown names, out-of-range values (`300` bpm,
  `400` spm — must be `corrupt`), repeated `Extensions` entries, and an `Extensions` element holding
  attributes only (must stay `null`).
