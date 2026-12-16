import { describe, expect, it } from 'vitest';

import { formatDuration, parseDuration } from './duration';

const NON_NUMERIC_VALUES: unknown[] = [
  NaN,
  Infinity,
  -Infinity,
  '8542',
  null,
  undefined,
  {},
  [],
  true,
];

describe('formatDuration', () => {
  it.each([
    [8542, '2:22:22'], // owner half marathon time
    [3492, '58:12'],
    [30, '0:30'],
    [0, '0:00'],
    [59, '0:59'],
    [59.6, '1:00'],
    [60, '1:00'],
    [1800, '30:00'],
    [3599, '59:59'],
    [3599.5, '1:00:00'],
    [3600, '1:00:00'],
    [3601, '1:00:01'],
    [3700, '1:01:40'],
    [3725, '1:02:05'],
    [86_399, '23:59:59'],
    [86_400, '24:00:00'],
  ])('formats %s s as %s', (seconds, expected) => {
    expect(formatDuration(seconds)).toBe(expected);
  });

  it('throws RangeError for negative or non-finite input', () => {
    expect(() => formatDuration(-1)).toThrow(RangeError);
    expect(() => formatDuration(-0.001)).toThrow(RangeError);
    for (const value of NON_NUMERIC_VALUES) {
      expect(() => formatDuration(value as number)).toThrow(RangeError);
    }
  });
});

describe('parseDuration', () => {
  it.each([
    ['2:22:22', 8542],
    [' 2:22:22 ', 8542],
    ['58:12', 3492],
    ['0:30', 30],
    ['0:00', 0],
    ['0:59', 59],
    ['9:59', 599],
    ['10:00', 600],
    ['99:59', 5999],
    ['1:00:00', 3600],
    ['1:02:05', 3725],
    ['0:00:30', 30],
    ['100:00:00', 360_000],
  ])('parses %j as %s s', (text, expected) => {
    expect(parseDuration(text)).toBe(expected);
  });

  it.each([
    '',
    ' ',
    '7',
    'abc',
    '2:60:00',
    '2:22:5',
    '-1:00',
    '1:2:3',
    '1:2',
    '2:22:60',
    '2:22:22 /km',
    '2:22:22x',
    '2: 22:22',
    '100:00', // two-part minutes are 1-2 digits; 100 minutes uses h:mm:ss
    '1:00:00:00',
    '60:60',
    '٥٨:١٢',
  ])('returns null for %j', (text) => {
    expect(parseDuration(text)).toBeNull();
  });

  it('returns null for non-string input without throwing', () => {
    for (const value of [8542, null, undefined, {}, [], true, 7n]) {
      expect(parseDuration(value as unknown as string)).toBeNull();
    }
  });

  it('round-trips formatDuration for every whole second from 0 to 9000', () => {
    for (let seconds = 0; seconds <= 9000; seconds += 1) {
      expect(parseDuration(formatDuration(seconds))).toBe(seconds);
    }
  });
});
