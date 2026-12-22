import { FitBaseType, FitEncoder } from 'fit-file-parser';
import { describe, expect, it } from 'vitest';

import { ImportError } from './errors';
import { parseFitActivity } from './fit';
import { parseInstant } from './normalize';

/**
 * Synthetic FIT fixtures (AGENTS.md: no real health data). The file is built with the encoder that
 * ships inside `fit-file-parser`, so the bytes are a real FIT container: 14-byte header, `.FIT`
 * magic, definition + data messages, file CRC.
 */

/** Seconds between the Unix epoch and the FIT epoch (1989-12-31T00:00:00Z). */
const FIT_EPOCH_OFFSET_S = 631_065_600;
const START_TIME = '2026-01-02T07:03:04.000Z';

function fitTimestamp(secondsFromStart: number, startTime: string = START_TIME): number {
  const epochMs = parseInstant(startTime);
  if (epochMs === null) {
    throw new Error('the fixture instant must be valid');
  }

  return Math.floor(epochMs / 1_000) - FIT_EPOCH_OFFSET_S + secondsFromStart;
}

interface FitRecord {
  readonly seconds: number;
  readonly distanceM: number;
  readonly heartRate: number;
  readonly altitudeM: number;
}

interface FitLap {
  readonly seconds: number;
  readonly distanceM: number;
  readonly avgHr: number;
}

interface FitSession {
  readonly totalDistanceM: number;
  readonly timerS: number;
  readonly elapsedS: number;
  readonly movingS: number;
  readonly avgHr: number;
  readonly maxHr: number;
  readonly ascent: number;
  readonly avgCadence: number;
  readonly runningCadence: number;
}

interface FitFixture {
  readonly records: readonly FitRecord[];
  readonly laps: readonly FitLap[];
  readonly session: FitSession | null;
}

const DEFAULT_RECORDS: readonly FitRecord[] = [
  { seconds: 0, distanceM: 0, heartRate: 140, altitudeM: 100 },
  { seconds: 300, distanceM: 1_000, heartRate: 145, altitudeM: 110 },
  { seconds: 600, distanceM: 2_500, heartRate: 150, altitudeM: 105 },
];

const DEFAULT_LAPS: readonly FitLap[] = [
  { seconds: 300, distanceM: 1_000, avgHr: 142 },
  { seconds: 300, distanceM: 1_500, avgHr: 150 },
];

const DEFAULT_SESSION: FitSession = {
  totalDistanceM: 2_500,
  timerS: 600,
  elapsedS: 620,
  movingS: 590,
  avgHr: 145,
  maxHr: 160,
  ascent: 42,
  avgCadence: 84,
  runningCadence: 88,
};

function buildFit(overrides: Partial<FitFixture> = {}): Uint8Array {
  const fixture: FitFixture = {
    records: DEFAULT_RECORDS,
    laps: DEFAULT_LAPS,
    session: DEFAULT_SESSION,
    ...overrides,
  };

  const encoder = new FitEncoder({ protocolVersion: 0x20, profileVersion: 2_132 });

  encoder.writeMessage(
    0,
    [
      { number: 0, size: 1, baseType: FitBaseType.Enum, value: 4 },
      { number: 1, size: 2, baseType: FitBaseType.Uint16, value: 1 },
      { number: 2, size: 2, baseType: FitBaseType.Uint16, value: 1 },
    ],
    0,
  );

  for (const record of fixture.records) {
    encoder.writeMessage(
      20,
      [
        { number: 253, size: 4, baseType: FitBaseType.Uint32, value: fitTimestamp(record.seconds) },
        { number: 5, size: 4, baseType: FitBaseType.Uint32, value: record.distanceM * 100 },
        { number: 3, size: 1, baseType: FitBaseType.Uint8, value: record.heartRate },
        { number: 2, size: 2, baseType: FitBaseType.Uint16, value: (record.altitudeM + 500) * 5 },
      ],
      1,
    );
  }

  let lapStartS = 0;
  for (const lap of fixture.laps) {
    encoder.writeMessage(
      19,
      [
        {
          number: 253,
          size: 4,
          baseType: FitBaseType.Uint32,
          value: fitTimestamp(lapStartS + lap.seconds),
        },
        { number: 2, size: 4, baseType: FitBaseType.Uint32, value: fitTimestamp(lapStartS) },
        { number: 7, size: 4, baseType: FitBaseType.Uint32, value: lap.seconds * 1_000 },
        { number: 9, size: 4, baseType: FitBaseType.Uint32, value: lap.distanceM * 100 },
        { number: 15, size: 1, baseType: FitBaseType.Uint8, value: lap.avgHr },
      ],
      2,
    );
    lapStartS += lap.seconds;
  }

  if (fixture.session !== null) {
    encoder.writeMessage(
      18,
      [
        { number: 253, size: 4, baseType: FitBaseType.Uint32, value: fitTimestamp(lapStartS) },
        { number: 2, size: 4, baseType: FitBaseType.Uint32, value: fitTimestamp(0) },
        { number: 5, size: 1, baseType: FitBaseType.Enum, value: 1 },
        {
          number: 7,
          size: 4,
          baseType: FitBaseType.Uint32,
          value: fixture.session.elapsedS * 1_000,
        },
        {
          number: 8,
          size: 4,
          baseType: FitBaseType.Uint32,
          value: fixture.session.timerS * 1_000,
        },
        {
          number: 9,
          size: 4,
          baseType: FitBaseType.Uint32,
          value: fixture.session.totalDistanceM * 100,
        },
        { number: 16, size: 1, baseType: FitBaseType.Uint8, value: fixture.session.avgHr },
        { number: 17, size: 1, baseType: FitBaseType.Uint8, value: fixture.session.maxHr },
        { number: 18, size: 1, baseType: FitBaseType.Uint8, value: fixture.session.avgCadence },
        { number: 22, size: 2, baseType: FitBaseType.Uint16, value: fixture.session.ascent },
        {
          number: 59,
          size: 4,
          baseType: FitBaseType.Uint32,
          value: fixture.session.movingS * 1_000,
        },
        // Session field 146: `avg_running_cadence`, the only cadence DR-75 item 8 accepts.
        {
          number: 146,
          size: 1,
          baseType: FitBaseType.Uint8,
          value: fixture.session.runningCadence,
        },
      ],
      3,
    );
  }

  encoder.writeMessage(
    34,
    [
      { number: 253, size: 4, baseType: FitBaseType.Uint32, value: fitTimestamp(lapStartS) },
      { number: 0, size: 4, baseType: FitBaseType.Uint32, value: lapStartS * 1_000 },
      { number: 2, size: 1, baseType: FitBaseType.Enum, value: 0 },
      { number: 3, size: 1, baseType: FitBaseType.Enum, value: 26 },
      { number: 4, size: 1, baseType: FitBaseType.Enum, value: 1 },
    ],
    4,
  );

  return encoder.close();
}

function parse(bytes: Uint8Array) {
  return parseFitActivity(bytes);
}

/** Run a parse and report the `ImportError` code it threw, failing on any other outcome. */
function codeOf(run: () => unknown): string {
  try {
    run();
  } catch (error) {
    expect(error).toBeInstanceOf(ImportError);
    return (error as ImportError).code;
  }

  throw new Error('expected the parse to throw an ImportError');
}

describe('parseFitActivity — happy path', () => {
  it('maps the session summary to units the app stores', () => {
    const parsed = parse(buildFit());

    expect(parsed.source).toBe('fit');
    expect(parsed.startTime).toBe(START_TIME);
    expect(parsed.distanceM).toBe(2_500);
    expect(parsed.movingTimeS).toBe(590);
    expect(parsed.elapsedTimeS).toBe(620);
    expect(parsed.avgHr).toBe(145);
    expect(parsed.maxHr).toBe(160);
    expect(parsed.elevationGainM).toBe(42);
  });

  it('never doubles a bike cadence into a step cadence', () => {
    const parsed = parse(buildFit());

    // The file carries `avg_cadence` (bike, 84) and `avg_running_cadence` (88). The library drops
    // the running field, so no cadence is reported — `84` or `168` would both be wrong.
    expect(parsed.cadence).toBeNull();
  });

  it('uses the device laps and records splitSource "laps"', () => {
    const parsed = parse(buildFit());

    expect(parsed.splitSource).toBe('laps');
    expect(parsed.laps).toStrictEqual([
      { index: 1, distanceM: 1_000, durationS: 300, avgHr: 142 },
      { index: 2, distanceM: 1_500, durationS: 300, avgHr: 150 },
    ]);
  });

  it('falls back to total_timer_time and then to elapsed time for a moving time', () => {
    const withoutMoving = buildFit({
      session: { ...DEFAULT_SESSION, movingS: 0 },
    });

    expect(parse(withoutMoving).movingTimeS).toBe(600);
  });
});

describe('parseFitActivity — split fallback', () => {
  it('builds 1 km auto-splits when the file has no laps', () => {
    const parsed = parse(buildFit({ laps: [] }));

    expect(parsed.splitSource).toBe('auto-1km');
    expect(parsed.laps).toStrictEqual([
      { index: 1, distanceM: 1_000, durationS: 300, avgHr: null },
      { index: 2, distanceM: 1_000, durationS: 200, avgHr: null },
      { index: 3, distanceM: 500, durationS: 100, avgHr: null },
    ]);
  });

  it('yields no laps when there is nothing to split', () => {
    const parsed = parse(
      buildFit({
        laps: [],
        records: [{ seconds: 0, distanceM: 2_500, heartRate: 140, altitudeM: 100 }],
      }),
    );

    expect(parsed.laps).toStrictEqual([]);
    expect(parsed.splitSource).toBe('none');
  });
});

describe('parseFitActivity — record-only files', () => {
  it('derives the start, distance and durations from the records when the session is missing', () => {
    const parsed = parse(buildFit({ session: null }));

    expect(parsed.startTime).toBe(START_TIME);
    expect(parsed.distanceM).toBe(2_500);
    expect(parsed.movingTimeS).toBe(600);
    expect(parsed.elapsedTimeS).toBe(600);
    expect(parsed.avgHr).toBe(145);
    expect(parsed.maxHr).toBe(150);
    expect(parsed.elevationGainM).toBe(10);
    expect(parsed.splitSource).toBe('laps');
  });
});

describe('parseFitActivity — failures', () => {
  it('rejects a file with a bad file CRC as corrupt', () => {
    const bytes = buildFit();
    const corrupted = new Uint8Array(bytes);
    corrupted[corrupted.length - 1] = (corrupted[corrupted.length - 1] + 1) % 256;

    expect(codeOf(() => parse(corrupted))).toBe('corrupt');
  });

  it('rejects a truncated file as corrupt', () => {
    const bytes = buildFit();

    expect(codeOf(() => parse(bytes.subarray(0, bytes.length - 40)))).toBe('corrupt');
    expect(codeOf(() => parse(bytes.subarray(0, bytes.length - 200)))).toBe('corrupt');
  });

  it('rejects a header-only file as no-records', () => {
    expect(codeOf(() => parse(buildFit({ records: [], laps: [], session: null })))).toBe(
      'no-records',
    );
  });

  it('rejects a zero session distance as corrupt (bounds, not a silent zero)', () => {
    const bytes = buildFit({
      records: [],
      laps: [],
      session: { ...DEFAULT_SESSION, totalDistanceM: 0 },
    });

    expect(codeOf(() => parse(bytes))).toBe('corrupt');
  });

  it('rejects a distance beyond the shared Activity bound as corrupt', () => {
    const bytes = buildFit({
      records: [],
      laps: [],
      session: { ...DEFAULT_SESSION, totalDistanceM: 500_001 },
    });

    expect(codeOf(() => parse(bytes))).toBe('corrupt');
  });

  it('rejects a heart rate outside the shared bounds as corrupt', () => {
    const bytes = buildFit({
      records: [],
      laps: [],
      session: { ...DEFAULT_SESSION, avgHr: 251 },
    });

    expect(codeOf(() => parse(bytes))).toBe('corrupt');
  });
});

describe('parseFitActivity — determinism', () => {
  it('returns the same result for the same bytes three times', () => {
    const bytes = buildFit();

    const first = parse(bytes);
    const second = parse(bytes);
    const third = parse(bytes);

    expect(second).toStrictEqual(first);
    expect(third).toStrictEqual(first);
  });
});
