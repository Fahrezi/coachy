import { describe, expect, it } from 'vitest';

import { formatPace, paceSecPerKm, parsePace } from './pace';

const NON_NUMERIC_VALUES: unknown[] = [
  NaN,
  Infinity,
  -Infinity,
  '443',
  null,
  undefined,
  {},
  [],
  true,
];

describe('paceSecPerKm', () => {
  it.each([
    [21_097.5, 8542, 405], // owner half marathon 2:22:22 -> 6:45 per km
    [1000, 443, 443], // 7:23 easy pace
    [5000, 1800, 360],
    [1000, 240, 240],
    [1000, 2400, 2400], // 40:00
    [1000, 6000, 6000], // 100:00, minutes are not wrapped
    [1500, 443, 295], // 295.33 -> 295
    [1000, 442.5, 443], // rounds half up to the nearest whole second
    [10_000, 1799.5, 180], // 179.95 -> 180
    [1000, 0, 0],
    [42_195, 8542, 202], // full marathon distance, same duration
  ])('%s m in %s s is %s s/km', (distanceM, durationS, expected) => {
    expect(paceSecPerKm(distanceM, durationS)).toBe(expected);
  });

  it('throws RangeError for a non-positive distance', () => {
    expect(() => paceSecPerKm(0, 443)).toThrow(RangeError);
    expect(() => paceSecPerKm(-1000, 443)).toThrow(RangeError);
    expect(() => paceSecPerKm(-Number.MIN_VALUE, 443)).toThrow(RangeError);
  });

  it('throws RangeError for a negative duration', () => {
    expect(() => paceSecPerKm(1000, -1)).toThrow(RangeError);
    expect(() => paceSecPerKm(1000, -0.001)).toThrow(RangeError);
  });

  it('throws RangeError for non-finite or non-numeric arguments', () => {
    for (const value of NON_NUMERIC_VALUES) {
      expect(() => paceSecPerKm(value as number, 443)).toThrow(RangeError);
      expect(() => paceSecPerKm(1000, value as number)).toThrow(RangeError);
    }
  });

  it('throws RangeError when the rounded result overflows', () => {
    expect(() => paceSecPerKm(Number.MIN_VALUE, 1)).toThrow(RangeError);
  });
});

describe('formatPace', () => {
  it.each([
    [443, '7:23'],
    [605, '10:05'],
    [360, '6:00'],
    [3900, '65:00'], // minutes are not wrapped at 60
    [443.4, '7:23'],
    [442.5, '7:23'],
    [0, '0:00'],
    [59, '0:59'],
    [59.5, '1:00'],
    [3599, '59:59'],
    [3600, '60:00'],
    [6000, '100:00'],
  ])('formats %s s/km as %s', (secPerKm, expected) => {
    expect(formatPace(secPerKm)).toBe(expected);
  });

  it('throws RangeError for negative or non-finite input', () => {
    expect(() => formatPace(-1)).toThrow(RangeError);
    expect(() => formatPace(-0.5)).toThrow(RangeError);
    for (const value of NON_NUMERIC_VALUES) {
      expect(() => formatPace(value as number)).toThrow(RangeError);
    }
  });
});

describe('parsePace', () => {
  it.each([
    ['7:23', 443],
    [' 7:23 ', 443],
    ['1:07:23', 4043],
    ['10:05', 605],
    ['6:00', 360],
    ['0:00', 0],
    ['0:30', 30],
    ['59:59', 3599],
    ['65:00', 3900],
    ['100:00', 6000], // minutes are not wrapped at 60
    ['2:22:22', 8542],
    ['1:00:00', 3600],
    ['0:00:30', 30],
  ])('parses %j as %s s/km', (text, expected) => {
    expect(parsePace(text)).toBe(expected);
  });

  it.each([
    '',
    ' ',
    '7',
    '7:5',
    '7:60',
    '7:23:5',
    '7:23:60',
    '1:2:3',
    '1:60:00',
    '-7:23',
    '+7:23',
    '7:23 /km',
    '7:23/km',
    'abc',
    '7.23',
    '7:23:',
    ':23',
    '1:07:23:00',
    ' 7 : 23 ',
    '7:2312',
    '7,23',
    '٧:٢٣',
  ])('returns null for %j', (text) => {
    expect(parsePace(text)).toBeNull();
  });

  it('returns null for non-string input without throwing', () => {
    for (const value of [42, null, undefined, {}, [], true, 7n]) {
      expect(parsePace(value as unknown as string)).toBeNull();
    }
  });

  it('round-trips formatPace for every whole second from 240 to 2400 s/km', () => {
    for (let secPerKm = 240; secPerKm <= 2400; secPerKm += 1) {
      expect(parsePace(formatPace(secPerKm))).toBe(secPerKm);
    }
  });
});
