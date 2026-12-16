/**
 * F02 — Duration helpers acceptance tests (REQ-F02-4, REQ-F02-5, AC-F02-4,
 * AC-F02-5).
 *
 * Written from the feature card only. Expected values come from the card's
 * pinned vectors and from the independent oracles in `f02-reference.ts`.
 */
import { describe, expect, it } from 'vitest';

import { formatDuration, parseDuration } from '../../../packages/shared/src/units/duration';
import { asText, mulberry32, randomInt, referenceFormatDuration } from './f02-reference';

describe('AC-F02-4 — formatDuration', () => {
  it.each([
    [8542, '2:22:22'],
    [3492, '58:12'],
    [30, '0:30'],
    [0, '0:00'],
    [59, '0:59'],
    [59.6, '1:00'],
    [59.4, '0:59'],
    [600, '10:00'],
    [599, '9:59'],
    [3599, '59:59'],
    [3599.4, '59:59'],
    [3599.6, '1:00:00'],
    [3600, '1:00:00'],
    [3601, '1:00:01'],
    [3700, '1:01:40'],
    [3725, '1:02:05'],
    [86399, '23:59:59'],
    [86400, '24:00:00'],
    [90061, '25:01:01'],
  ])('formatDuration(%s) === %s', (seconds, expected) => {
    expect(formatDuration(seconds)).toBe(expected);
  });

  it('matches the reference formatter over every whole second 0..20000', () => {
    for (let seconds = 0; seconds <= 20000; seconds += 1) {
      expect(formatDuration(seconds), String(seconds)).toBe(referenceFormatDuration(seconds));
    }
  });

  it('matches the reference formatter for a seeded sweep up to 7 days', () => {
    const next = mulberry32(20260203);
    for (let index = 0; index < 5000; index += 1) {
      const seconds = randomInt(next, 0, 604800);
      expect(formatDuration(seconds), String(seconds)).toBe(referenceFormatDuration(seconds));
    }
  });

  it('emits either mm:ss or h:mm:ss and nothing else', () => {
    const next = mulberry32(13579);
    for (let index = 0; index < 3000; index += 1) {
      const text = formatDuration(randomInt(next, 0, 400000));
      expect(text, text).toMatch(/^(?:\d+:[0-5]\d|[0-9]+:[0-5]\d:[0-5]\d)$/);
    }
  });

  it.each([-1, -0.5, -86400, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
    'throws RangeError for %s',
    (seconds) => {
      expect(() => formatDuration(seconds)).toThrow(RangeError);
    },
  );
});

describe('AC-F02-5 — parseDuration', () => {
  it.each([
    ['2:22:22', 8542],
    [' 2:22:22 ', 8542],
    ['\t2:22:22\n', 8542],
    ['58:12', 3492],
    ['0:30', 30],
    ['0:00', 0],
    ['0:59', 59],
    ['9:59', 599],
    ['10:00', 600],
    ['99:59', 5999],
    ['1:00:00', 3600],
    ['1:02:05', 3725],
    ['23:59:59', 86399],
    ['100:00:00', 360000],
  ])('parseDuration(%j) === %s', (input, expected) => {
    expect(parseDuration(input)).toBe(expected);
  });

  it('round-trips formatDuration for every whole second 0..9000', () => {
    for (let seconds = 0; seconds <= 9000; seconds += 1) {
      const formatted = formatDuration(seconds);
      expect(parseDuration(formatted), formatted).toBe(seconds);
    }
  });

  it('round-trips formatDuration for a seeded sweep up to 7 days', () => {
    const next = mulberry32(223344);
    for (let index = 0; index < 2000; index += 1) {
      const seconds = randomInt(next, 0, 604800);
      const formatted = formatDuration(seconds);
      expect(parseDuration(formatted), formatted).toBe(seconds);
    }
  });

  it.each([
    ['', 'empty string'],
    ['   ', 'whitespace only'],
    ['7', 'plain number'],
    ['abc', 'letters'],
    ['2:60:00', 'minutes out of range'],
    ['2:22:60', 'seconds out of range'],
    ['2:22:5', 'one-digit seconds in three-field form'],
    ['2:2:22', 'one-digit minutes in three-field form'],
    ['-1:00', 'negative sign'],
    ['+1:00', 'plus sign'],
    ['1:2:3', 'short three-field form'],
    ['1:2', 'one-digit seconds in two-field form'],
    ['1:2:3:4', 'too many fields'],
    ['2:22:22 /km', 'trailing unit'],
    ['2: 22:22', 'space after separator'],
    ['2 :22:22', 'space before separator'],
    ['60:60', 'both fields out of range'],
    ['1:60:00', 'hours form with 60 minutes'],
    ['2:22:22.5', 'fractional seconds'],
    ['30:', 'missing seconds'],
    [':30', 'missing minutes'],
    ['000000', 'no separators'],
    ['\u0662:\u0662\u0662:\u0662\u0662', 'non-ASCII digits'],
    ['2:22:22\n00', 'trailing newline payload'],
    ['h:mm:ss', 'placeholder letters'],
    ['NaN:NaN', 'NaN words'],
  ])('returns null for %j (%s) and never throws', (input) => {
    expect(() => parseDuration(asText(input))).not.toThrow();
    expect(parseDuration(asText(input))).toBeNull();
  });

  it('returns null for non-string input without throwing', () => {
    const inputs: unknown[] = [
      undefined,
      null,
      8542,
      true,
      {},
      [],
      ['2:22:22'],
      8542n,
      () => 8542,
      new Date(0),
    ];
    for (const input of inputs) {
      expect(() => parseDuration(asText(input))).not.toThrow();
      expect(parseDuration(asText(input))).toBeNull();
    }
  });

  it('rejects control characters and oversized input without throwing', () => {
    const vectors = [
      '2:22:22\u0000',
      '2\u0000:22:22',
      '2:22:22\r\n2:22:22',
      '\u001b[31m2:22:22',
      `${'9'.repeat(1_000_000)}:00:00`,
      '2:22:22'.padStart(1_000_000, '0'),
      '9'.repeat(1_000_000),
    ];
    for (const input of vectors) {
      expect(() => parseDuration(input)).not.toThrow();
      expect(parseDuration(input), `input length ${input.length}`).toBeNull();
    }
  });

  it('formats negative zero as 0:00', () => {
    expect(formatDuration(-0)).toBe('0:00');
  });
});
