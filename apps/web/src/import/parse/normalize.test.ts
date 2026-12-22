import { describe, expect, it } from 'vitest';

import {
  averageRounded,
  elevationGainFromAltitudes,
  formatInstant,
  haversineMetres,
  maxOrNull,
  numberFromText,
  parseInstant,
  resolveSplits,
  type RawLap,
} from './normalize';

describe('parseInstant / formatInstant', () => {
  it('round-trips the stored instant form', () => {
    const instants = [
      '1970-01-01T00:00:00.000Z',
      '2026-01-02T07:03:04.000Z',
      '2024-02-29T23:59:59.999Z',
      '2026-12-31T00:00:00.000Z',
    ];

    for (const instant of instants) {
      const epochMs = parseInstant(instant);

      expect(epochMs).not.toBeNull();
      expect(formatInstant(epochMs as number)).toBe(instant);
    }
  });

  it('accepts a whole-second instant, a space separator, fraction digits and a numeric offset', () => {
    const base = parseInstant('2026-01-02T07:03:04.000Z');

    expect(parseInstant('2026-01-02T07:03:04Z')).toBe(base);
    expect(parseInstant('2026-01-02 07:03:04Z')).toBe(base);
    expect(parseInstant('2026-01-02T07:03:04.123456Z')).toBe((base as number) + 123);
    expect(parseInstant('2026-01-02T14:03:04+07:00')).toBe(base);
    expect(parseInstant('2026-01-02T00:03:04-07:00')).toBe(base);
  });

  it('rejects an impossible calendar instant instead of rolling it over', () => {
    for (const text of [
      '2026-02-30T10:00:00Z',
      '2025-02-29T10:00:00Z',
      '2026-04-31T10:00:00Z',
      '2026-13-01T10:00:00Z',
      '2026-01-01T24:00:00Z',
      '2026-01-01T10:60:00Z',
      '2026-01-01T10:00:60Z',
      '2026-01-01T10:00:00+24:00',
      '2026-01-01T10:00:00',
      '2026-01-01',
      'not-an-instant',
      '',
    ]) {
      expect(parseInstant(text)).toBeNull();
    }
  });

  it('accepts the real leap day', () => {
    expect(parseInstant('2024-02-29T00:00:00Z')).not.toBeNull();
    expect(parseInstant('2000-02-29T00:00:00Z')).not.toBeNull();
    expect(parseInstant('1900-02-29T00:00:00Z')).toBeNull();
  });

  it('formats with milliseconds and a Z suffix, independent of any host clock', () => {
    expect(formatInstant(0)).toBe('1970-01-01T00:00:00.000Z');
    expect(formatInstant(1_767_337_384_123)).toBe('2026-01-02T07:03:04.123Z');
  });
});

describe('rounding', () => {
  it('rounds averages half-up and ignores non-finite samples', () => {
    expect(averageRounded([140, 141])).toBe(141);
    expect(averageRounded([140.5])).toBe(141);
    expect(averageRounded([140.4])).toBe(140);
    expect(averageRounded([140, Number.NaN])).toBe(140);
    expect(averageRounded([])).toBeNull();
    expect(averageRounded([Number.NaN])).toBeNull();
  });

  it('takes the largest finite value', () => {
    expect(maxOrNull([140, 162, 151])).toBe(162);
    expect(maxOrNull([Number.NaN])).toBeNull();
    expect(maxOrNull([])).toBeNull();
  });

  it('sums only positive altitude deltas', () => {
    expect(elevationGainFromAltitudes([100, 110, 105, 120])).toBe(25);
    expect(elevationGainFromAltitudes([100, 90, 80])).toBe(0);
    expect(elevationGainFromAltitudes([100])).toBeNull();
  });

  it('parses a document number only when the whole text is a number', () => {
    expect(numberFromText(' 1005.5 ')).toBe(1005.5);
    expect(numberFromText('-3')).toBe(-3);
    expect(numberFromText('1e3')).toBe(1_000);
    expect(numberFromText('12abc')).toBeNull();
    expect(numberFromText('')).toBeNull();
    expect(numberFromText(undefined)).toBeNull();
    expect(numberFromText('Infinity')).toBeNull();
  });
});

describe('haversineMetres', () => {
  it('measures a known one-degree longitude step on the equator', () => {
    const distance = haversineMetres(0, 0, 0, 1);

    expect(distance).not.toBeNull();
    expect(distance as number).toBeCloseTo(111_195, -1);
  });

  it('returns zero for a repeated point and null for an unusable coordinate', () => {
    expect(haversineMetres(1.5, 2.5, 1.5, 2.5)).toBe(0);
    expect(haversineMetres(null, 2.5, 1.5, 2.5)).toBeNull();
    expect(haversineMetres(91, 2.5, 1.5, 2.5)).toBeNull();
    expect(haversineMetres(1.5, 181, 1.5, 2.5)).toBeNull();
    expect(haversineMetres(Number.NaN, 2.5, 1.5, 2.5)).toBeNull();
  });
});

describe('resolveSplits', () => {
  const points = [
    { distanceM: 0, timeS: 0 },
    { distanceM: 1_500, timeS: 600 },
    { distanceM: 2_500, timeS: 1_200 },
  ];

  it('uses device laps when they are usable, re-indexed from 1', () => {
    const rawLaps: RawLap[] = [
      { distanceM: 1_000.4, durationS: 300.6, avgHr: 140.5 },
      { distanceM: 1_500, durationS: 600, avgHr: null },
    ];

    const { laps, splitSource } = resolveSplits(rawLaps, points);

    expect(splitSource).toBe('laps');
    expect(laps).toStrictEqual([
      { index: 1, distanceM: 1_000, durationS: 301, avgHr: 141 },
      { index: 2, distanceM: 1_500, durationS: 600, avgHr: null },
    ]);
  });

  it('builds 1 km auto-splits with the final partial split when the device has no laps', () => {
    const { laps, splitSource } = resolveSplits([], points);

    expect(splitSource).toBe('auto-1km');
    expect(laps).toStrictEqual([
      { index: 1, distanceM: 1_000, durationS: 400, avgHr: null },
      { index: 2, distanceM: 1_000, durationS: 500, avgHr: null },
      { index: 3, distanceM: 500, durationS: 300, avgHr: null },
    ]);
  });

  it('reports no laps when there is nothing to split', () => {
    expect(resolveSplits([], [])).toStrictEqual({ laps: [], splitSource: 'none' });
    expect(resolveSplits([], [{ distanceM: 0, timeS: 0 }])).toStrictEqual({
      laps: [],
      splitSource: 'none',
    });
  });

  it('falls back to auto-splits when the device laps are unusable', () => {
    expect(resolveSplits([{ distanceM: 0, durationS: 600, avgHr: null }], points).splitSource).toBe(
      'auto-1km',
    );
    expect(
      resolveSplits([{ distanceM: Number.NaN, durationS: 600, avgHr: null }], points).splitSource,
    ).toBe('auto-1km');
    expect(
      resolveSplits([{ distanceM: 1_000, durationS: Number.NaN, avgHr: null }], points).splitSource,
    ).toBe('auto-1km');
  });

  it('never returns more than 500 laps', () => {
    const tooMany: RawLap[] = Array.from({ length: 501 }, () => ({
      distanceM: 1_000,
      durationS: 300,
      avgHr: null,
    }));

    expect(resolveSplits(tooMany, []).splitSource).toBe('none');

    const longRun = Array.from({ length: 501 }, (_, index) => ({
      distanceM: index * 1_000,
      timeS: index * 300,
    }));
    expect(resolveSplits([], longRun).laps).toHaveLength(500);
  });

  it('drops a sub-meter remainder instead of producing an invalid lap', () => {
    const { laps } = resolveSplits(
      [],
      [
        { distanceM: 0, timeS: 0 },
        { distanceM: 2_000.4, timeS: 1_000 },
      ],
    );

    expect(laps).toHaveLength(2);
    expect(laps.every((lap) => lap.distanceM >= 1)).toBe(true);
  });

  it('ignores a decreasing distance sample instead of building a negative lap', () => {
    const { laps } = resolveSplits(
      [],
      [
        { distanceM: 0, timeS: 0 },
        { distanceM: 1_200, timeS: 400 },
        { distanceM: 800, timeS: 500 },
        { distanceM: 2_200, timeS: 800 },
      ],
    );

    expect(laps.map((lap) => lap.distanceM)).toStrictEqual([1_000, 1_000, 200]);
  });
});
