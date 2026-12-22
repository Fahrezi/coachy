# F02 — Pure FIT / GPX / TCX parsers (10 MB cap, typed errors, laps or 1 km auto-splits)

## Goal

Turn an uploaded file into a validated, unit-normalised `ParsedActivity` without touching the DOM,
the network or the clock: `fit-file-parser` for FIT, a strict-subset XML read via `fast-xml-parser`
for GPX/TCX, a 10 MB pre-check, DOCTYPE/ENTITY refusal, zod validation of the result, and typed
`ImportError`s that never echo file content. A corrupt or fuzzed file must fail closed, fast, and
never throw anything else.

## Spec References

- `COACH_APP_BUILD_PLAN_V2.md` Phase 7 prompt (lines 480-482, 488): `.fit`/`.gpx`/`.tcx`, max 10 MB,
  `fit-file-parser` for FIT + "a small XML parser" for GPX/TCX, extract start time, distance, moving
  time, avg/max HR, cadence, elevation gain, laps (or 1 km auto-splits); fixtures for each format and
  a corrupt file; a fuzzed file does not crash the worker.
- Phase 7 acceptance: each valid fixture parses **within 1 %** of the expected distance and time; the
  corrupt file shows a clear error.
- `AGENTS.md`: zod for external input; units meters/seconds/spm; untrusted text; no `any` unless
  commented; no logging of file content.
- Phase 06 `plan.md` §Interface Contracts; **DR-74** (parser libraries, worker/test setup), **DR-75**
  (defaults below), **DR-76** (caps, guard re-pins).

## Requirements

- REQ-F02-1: `detectFormat(fileName, bytes)` decides by extension **and** magic bytes:
  `.fit` = header-size byte `0x0C` (12-byte header) or `0x0E` (14-byte header) followed by the FIT
  protocol version;
  `.gpx` / `.tcx` = XML prolog/`<gpx`/`<TrainingCenterDatabase` after optional BOM. A mismatch between
  extension and content, or an unsupported extension, throws `ImportError('unsupported-format')`.
- REQ-F02-2: `parseActivityFile(fileName, bytes)` refuses `bytes.length > MAX_IMPORT_BYTES`
  (`10 * 1024 * 1024`) with `ImportError('too-large')` **before** any parsing, and returns a
  `ParsedActivity` that passes the module's strict zod schema. Empty or record-less input →
  `ImportError('no-records')`.
- REQ-F02-3: FIT parsing uses `fit-file-parser` and reads exactly: session start time, total distance,
  moving time (`total_moving_time`, else `total_timer_time`, else elapsed), avg/max heart rate,
  cadence, `total_ascent`, plus the `laps` array. No bike-cadence doubling (DR-75 item 8): cadence is
  `avg_running_cadence` rounded half-up when present, else `null`.
- REQ-F02-4: GPX/TCX parsing uses `fast-xml-parser` in a fixed configuration (`ignoreAttributes:false`,
  `parseTagValue:false`, `trimValues:true`, `isArray` for the repeated elements, `htmlEntities:false`,
  exact-array element names listed in code) over a **strict subset**: any `<!DOCTYPE` or `<!ENTITY`
  (case-insensitive, before parse) → `ImportError('corrupt')`; input must start with `<?xml` or the
  root element; entity expansion beyond the five predefined XML entities is never performed.
- REQ-F02-5: HR and cadence in GPX/TCX come only from known elements/extension local names
  (`hr`, `cad`, `HeartRateBpm/Value`, `Cadence`, `ns3:hr`, `gpxtpx:cad` — namespace prefix stripped to
  its local name); anything else is ignored, never guessed.
- REQ-F02-6: Laps: when the device supplies laps (TCX `Lap`, FIT `laps`) with `1..500` entries and
  positive distances, they become `ActivityLap[]` with `index` ascending from 1, `distanceM` rounded to
  the nearest meter, `durationS` rounded to the nearest second and the lap's own average HR or `null`.
  Otherwise, when at least two cumulative-distance points exist, the file yields **1 km auto-splits**
  (final partial split > 0 m included, at most 500 laps). Otherwise `laps: []`. `splitSource` records
  `'laps' | 'auto-1km' | 'none'`.
- REQ-F02-7: Normalisation/rounding is fixed and deterministic: distance to the nearest integer meter,
  durations to the nearest integer second, averages rounded half-up, `startTime` a UTC ISO-8601 instant
  ending in `Z` with milliseconds, `elapsedTimeS` from the first/last point when the device does not
  report it.
- REQ-F02-8: Fail-closed bounds: any value outside the shared `Activity` bounds (distance `0..500 000 m`,
  time `0..604 800 s`, HR `25..250`, cadence `0..300`, elevation `0..10 000 m`, laps `<= 500`) or a
  non-finite number → `ImportError('corrupt')`. Only `ImportError` escapes; `TypeError`/`RangeError`
  from the libraries are caught and converted.
- REQ-F02-9: `ImportError` carries `code` and a bounded English `message` (≤ 200 characters) with **no**
  file content, file name, URL, XML snippet or record values.
- REQ-F02-10: The modules are pure and DOM-free: no `DOMParser`, no `fetch`, no `Worker`, no
  `Date.now`/`new Date` for anything but formatting the parsed instant, no `console.`, no module state.
  They run unchanged in a worker and in `node`.

## Scope In

- `apps/web/src/import/parse/{limits,errors,schema,normalize,fit,gpx,tcx,index}.ts` and colocated tests.
- Synthetic fixtures are QA-owned (`tests/fixtures/phase-06/**`); this card consumes them.

## Scope Out

- Any UI, worker boundary, save path (F03), matching (F04), duplicate detection (F01).
- Strava formats/exports, `.json`, `.csv`, `.gz`/`.zip` containers, multi-activity files, swimming/
  cycling semantics, route/map data, splits beyond 1 km, HR-zone or pace derivation, charts.
- Any schema change in `packages/shared`; any new dependency beyond DR-74.

## Interface Contract

```ts
export const MAX_IMPORT_BYTES = 10 * 1024 * 1024;          // 10 MiB
export const MAX_LAPS = 500;
export type ImportFormat = 'fit' | 'gpx' | 'tcx';
export class ImportError extends Error {
  readonly code: 'too-large' | 'unsupported-format' | 'corrupt' | 'no-records';
}
export interface ParsedActivity {
  source: ImportFormat; startTime: string; distanceM: number; movingTimeS: number;
  elapsedTimeS: number | null; avgHr: number | null; maxHr: number | null;
  cadence: number | null; elevationGainM: number | null; laps: ActivityLap[];
  splitSource: 'laps' | 'auto-1km' | 'none';
}
export const parsedActivitySchema: z.ZodType<ParsedActivity>;   // strict, module-local
export function detectFormat(fileName: string, bytes: Uint8Array): ImportFormat;
export function parseActivityFile(fileName: string, bytes: Uint8Array): ParsedActivity;
```

`ActivityLap` is the shared type; no new exported type crosses the package boundary.

## Allowed Files

- `apps/web/src/import/parse/limits.ts` + `.test.ts`
- `apps/web/src/import/parse/errors.ts` + `.test.ts`
- `apps/web/src/import/parse/schema.ts` + `.test.ts`
- `apps/web/src/import/parse/normalize.ts` + `.test.ts` (rounding, split builder, HR/cadence averages)
- `apps/web/src/import/parse/fit.ts` + `.test.ts`
- `apps/web/src/import/parse/gpx.ts` + `.test.ts`
- `apps/web/src/import/parse/tcx.ts` + `.test.ts`
- `apps/web/src/import/parse/index.ts` + `.test.ts`
- `docs/reports/phase-06/features/F02-fit-gpx-tcx-parsers-dev-report.md`

No `tests/**` file (fixtures are QA-owned), no `apps/web/package.json` (dependencies land in F01), no
other `apps/web` file, no root file.

## Pre-authorized QA guard re-pins (DR-76 item 2)

This card adds files only; **no existing guard pin is expected to break**. If
`apps/web/src/source-scan.test.ts` enumerates the scanned path list and a new file must be named, add it
(additive). Any other red → **QA stops and reports**.

## Acceptance Criteria

| Id | Criterion | Planned test |
|---|---|---|
| AC-F02-1 | Each valid fixture (FIT, GPX, TCX) parses; distance and moving time within **1 %** of the fixture's expected values | 3 fixtures × distance/time assertions (1 % band, never widened) |
| AC-F02-2 | Each fixture yields the expected start time, avg/max HR, cadence, elevation gain, `splitSource` and lap count | per-format field assertions |
| AC-F02-3 | Exactly `10 * 1024 * 1024` bytes is accepted by the size gate and one byte more throws `too-large` before parse | boundary pair |
| AC-F02-4 | Extension/content mismatch, unknown extension, empty file and a record-less file each throw the documented `ImportError` code | format-detection matrix |
| AC-F02-5 | Corrupt fixtures (truncated FIT, FIT with a bad CRC, malformed XML, XML with a `<!DOCTYPE`/`<!ENTITY`) throw `ImportError('corrupt')` with a bounded message | corrupt matrix |
| AC-F02-6 | A seeded fuzz corpus (≥ 200 inputs: random bytes, truncated fixtures, mutated bytes) produces only `ImportError` — no `TypeError`/`RangeError`, no hang, no memory blow-up | seeded fuzz loop with a per-input time bound |
| AC-F02-7 | Hostile text (`<script>`, `\u0000`, `\u001f`, 10 000-char strings) inside a parsed file never reaches an error message and never executes; it stays data or is rejected | XSS/control-char matrix |
| AC-F02-8 | Device laps are used when present (index, distance, duration, avg HR); 1 km auto-splits are built when absent, including a final partial split; a point-less file yields `laps: []` | split fallback matrix |
| AC-F02-9 | Out-of-bounds parsed values (distance 0 / 500 001 m, HR 300, cadence 400, elevation 10 001 m) fail closed with `corrupt` | bounds matrix |
| AC-F02-10 | Parsing is deterministic (same bytes → deep-equal result ×3) and independent of the process `TZ` and `NODE_ENV` | repeat + `TZ`/`NODE_ENV` pair |
| AC-F02-11 | The parse modules use no DOM, network, worker, console or clock API; only `parse/*` and the F01 types are imported | source scan (node guard) |

## Required Test Coverage

- happy path (three formats); boundaries (exactly 10 MiB / 10 MiB + 1, 500 laps, split remainder);
  invalid input (wrong extension, wrong magic, empty); failure modes (truncated, corrupt CRC, malformed
  XML, DOCTYPE, out-of-bounds values, library `TypeError` conversion); security/XSS (script payload,
  control characters, entity bomb attempt, no value echo); offline (no network sink); determinism.
- **Cap:** ≤ **40** Vitest acceptance tests and ≤ **6** `node --test` guards (execution rules §2).
  No mutation testing, no cross-timezone matrix.

## Risks / Notes

- `fit-file-parser` output field names are library-specific; the developer pins the mapping behaviourally
  and **stops and reports** if a required field is unavailable in a browser build (DR-74 item 4).
- The 1 km auto-split definition, the cadence rule (no bike doubling) and the rounding rules are PM
  defaults (DR-75 items 7-9); QA pins them as the recorded contract.
- Binary FIT fixtures must be synthetic and deterministic (`AGENTS.md`: no real health data); QA owns
  the generator and the expected values. If a valid FIT fixture cannot be produced, QA stops and
  reports rather than relaxing AC-F02-1/AC-F02-5.
- The bundle grows by both libraries; report the measured build and let the gate re-pin it.
