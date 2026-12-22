# Phase 06 — QA activity-file fixtures (F02)

Synthetic `.fit` / `.gpx` / `.tcx` fixtures for the F02 parser acceptance suite
(`tests/phase-06/f02-parse/**`). QA-owned (DR-76 item 1); no real health data, no real device
export, no network, no clock (AGENTS).

## What is here

| Path | Purpose |
|---|---|
| `activity-files.ts` | The committed, deterministic generator: every fixture is built byte-for-byte from constants in this file. |
| *(nothing else)* | No binary blobs are committed — the generator is the single source of truth, so a fixture can never drift from its expected values. |

`activity-files.ts` exports:

- `Fixture` — `{ id, fileName, format, bytes, expected, note }`. `expected === null` means the file
  must be refused.
- `VALID_FIXTURES` — the three happy-path files the phase acceptance criterion names (one per
  format).
- `PARSABLE_FIXTURES` — every file whose parse must succeed (schema + determinism sweeps).
- `CORRUPT_FIXTURES` — truncated / bad-CRC / malformed / `<!DOCTYPE` / `<!ENTITY` files.
- `OUT_OF_BOUNDS_FIXTURES`, `NO_RECORD_FIXTURES` — the fail-closed matrices.
- `fuzzCorpus()` — 240 deterministic inputs (mulberry32, seed `0x06f02`): random bytes,
  header-prefixed garbage, truncations, byte mutations, splices and DOCTYPE/ENTITY injections.
- `gpxPaddedToBytes(n)` — the GPX happy path padded with an ASCII comment to exactly `n` bytes
  (used by the 10 MiB size-gate test).

## Determinism rules (enforced by `f02-fixtures-guard.test.mjs`)

- No `Math.random`, no `Date.now`, no `new Date()` without an argument, no `performance.now`.
- No file I/O, no `fetch`, no `console.`.
- The only URLs allowed are the XML namespace identifiers the GPX/TCX formats require
  (`topografix.com/GPX/1/1`, `garmin.com/xmlschemas/…`).
- Randomness in the fuzz corpus comes from a seeded PRNG, so the corpus is identical on every run.

## Inspecting a fixture by hand

Node 22 can import the TypeScript generator directly:

```sh
node -e "import('./tests/fixtures/phase-06/activity-files.ts').then((m) => console.log(m.FIT_MAIN.expected))"
```

Or parse one with the pinned FIT library:

```sh
node -e "import('./apps/web/node_modules/fit-file-parser/dist/fit-parser.js').then(async (fit) => {
  const m = await import('./tests/fixtures/phase-06/activity-files.ts');
  new fit.default({ force: true }).parse(m.FIT_MAIN.bytes, (e, d) => console.log(e, d.sessions[0], d.laps.length));
});"
```

## FIT notes (why a FIT cadence expectation is `null`)

The FIT fixtures are hand-encoded to the public FIT profile: a 12-byte header (`0x0C` header-size
byte, protocol `0x10`, `.FIT` marker, data length), definition/data messages for `file_id` (0),
`record` (20), `lap` (19) and `session` (18), and the standard trailing CRC-16.

`avg_running_cadence` is **not** emitted and cannot be: the pinned `fit-file-parser` 3.1.3 session
profile has no such field, so the value can never reach the parser. Consequently:

- the FIT cadence expectation is `null` (DR-75 item 8: absent means `null`);
- `fit-bike-cadence` carries session field 18 `avg_cadence = 90` (a bike cadence) to prove it is
  never doubled into `180` spm.

`fit-main` also carries `total_moving_time`, `total_timer_time` and `total_elapsed_time`, so the
`movingTimeS` fallback chain (REQ-F02-3) is pinned by three separate files.

## Expected-value conventions

- Distance: summed great-circle distance for GPX (mean Earth radius 6 371 000 m), lap distances for
  TCX, session distance for FIT — compared with the phase acceptance band (**1 %**, never widened).
- Time: first/last trackpoint span for GPX/TCX, `total_moving_time → total_timer_time → elapsed`
  for FIT.
- HR/cadence: half-up mean of the values the file carries; absent means `null`, never guessed.
- Elevation gain: sum of positive `<ele>` / `<AltitudeMeters>` deltas (the fixtures are monotonic,
  so any sane summing rule agrees).
- Splits: device laps when present and positive, else 1 km auto-splits including the final partial
  split, else `[]` (`splitSource` = `laps` | `auto-1km` | `none`).
