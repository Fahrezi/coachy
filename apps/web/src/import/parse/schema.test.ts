import { describe, expect, it } from 'vitest';

import { ImportError } from './errors';
import { parsedActivitySchema, validateParsedActivity, type ParsedActivity } from './schema';

/** A minimal valid parsed activity; each test overrides exactly the field it is about. */
function activity(overrides: Partial<ParsedActivity> = {}): ParsedActivity {
  return {
    source: 'gpx',
    startTime: '2026-01-02T07:03:04.000Z',
    distanceM: 10_000,
    movingTimeS: 3_000,
    elapsedTimeS: 3_100,
    avgHr: 145,
    maxHr: 162,
    cadence: 84,
    elevationGainM: 120,
    laps: [],
    splitSource: 'none',
    ...overrides,
  };
}

describe('parsedActivitySchema', () => {
  it('accepts a complete parsed activity', () => {
    expect(parsedActivitySchema.parse(activity())).toStrictEqual(activity());
  });

  it('accepts every nullable measurement as null', () => {
    const parsed = parsedActivitySchema.parse(
      activity({
        elapsedTimeS: null,
        avgHr: null,
        maxHr: null,
        cadence: null,
        elevationGainM: null,
      }),
    );

    expect(parsed.elapsedTimeS).toBeNull();
    expect(parsed.avgHr).toBeNull();
    expect(parsed.maxHr).toBeNull();
    expect(parsed.cadence).toBeNull();
    expect(parsed.elevationGainM).toBeNull();
  });

  it('rejects unknown keys (strict object)', () => {
    const result = parsedActivitySchema.safeParse({ ...activity(), fileSha256: 'a'.repeat(64) });

    expect(result.success).toBe(false);
  });

  it('requires a UTC instant with milliseconds and a Z suffix', () => {
    for (const startTime of [
      '2026-01-02T07:03:04Z',
      '2026-01-02T07:03:04.000+07:00',
      '2026-01-02',
      'not-a-date',
      '2026-02-30T07:03:04.000Z',
    ]) {
      expect(parsedActivitySchema.safeParse(activity({ startTime })).success).toBe(false);
    }
  });

  it('rejects a non-integer measurement', () => {
    expect(parsedActivitySchema.safeParse(activity({ distanceM: 10_000.5 })).success).toBe(false);
    expect(parsedActivitySchema.safeParse(activity({ movingTimeS: 3_000.4 })).success).toBe(false);
    expect(parsedActivitySchema.safeParse(activity({ cadence: 84.6 })).success).toBe(false);
  });
});

describe('validateParsedActivity bounds (fail closed)', () => {
  it('rejects a distance of 0 m and of 500 001 m', () => {
    for (const distanceM of [0, -1, 500_001]) {
      expect(() => validateParsedActivity(activity({ distanceM }))).toThrow(ImportError);
    }

    expect(validateParsedActivity(activity({ distanceM: 500_000 })).distanceM).toBe(500_000);
  });

  it('rejects a heart rate of 300 and a heart rate below 25', () => {
    for (const avgHr of [300, 24, 251]) {
      expect(() => validateParsedActivity(activity({ avgHr }))).toThrow(ImportError);
    }

    expect(validateParsedActivity(activity({ maxHr: 250 })).maxHr).toBe(250);
  });

  it('rejects a cadence of 400 and an elevation gain of 10 001 m', () => {
    expect(() => validateParsedActivity(activity({ cadence: 400 }))).toThrow(ImportError);
    expect(() => validateParsedActivity(activity({ elevationGainM: 10_001 }))).toThrow(ImportError);

    expect(validateParsedActivity(activity({ cadence: 300 })).cadence).toBe(300);
  });

  it('rejects a non-finite number', () => {
    expect(() => validateParsedActivity(activity({ distanceM: Number.NaN }))).toThrow(ImportError);
    expect(() =>
      validateParsedActivity(activity({ movingTimeS: Number.POSITIVE_INFINITY })),
    ).toThrow(ImportError);
    expect(() => validateParsedActivity(activity({ avgHr: Number.NaN }))).toThrow(ImportError);
  });

  it('rejects more than 500 laps', () => {
    const laps = Array.from({ length: 501 }, (_, index) => ({
      index: index + 1,
      distanceM: 1_000,
      durationS: 300,
      avgHr: null,
    }));

    expect(() => validateParsedActivity(activity({ laps }))).toThrow(ImportError);
  });

  it('accepts exactly 500 laps', () => {
    const laps = Array.from({ length: 500 }, (_, index) => ({
      index: index + 1,
      distanceM: 1_000,
      durationS: 300,
      avgHr: 140,
    }));

    expect(validateParsedActivity(activity({ laps })).laps).toHaveLength(500);
  });

  it('reports every failure as an ImportError with a bounded message', () => {
    try {
      validateParsedActivity({ nope: true });
      expect.unreachable('validation should have thrown');
    } catch (error) {
      expect(error).toBeInstanceOf(ImportError);
      expect((error as ImportError).code).toBe('corrupt');
      expect((error as ImportError).message.length).toBeLessThanOrEqual(200);
    }
  });
});
