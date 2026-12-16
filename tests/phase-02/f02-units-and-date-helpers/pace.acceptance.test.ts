/**
 * F02 — Pace helpers acceptance tests (REQ-F02-1..3, AC-F02-1..3).
 *
 * Written from the feature card only. Expected values come from the card's
 * pinned vectors and from the independent oracles in `f02-reference.ts`.
 */
import { describe, expect, it } from 'vitest';

import { formatPace, paceSecPerKm, parsePace } from '../../../packages/shared/src/units/pace';
import {
  asText,
  mulberry32,
  randomInt,
  referenceFormatPace,
  referencePaceSecPerKm,
} from './f02-reference';

describe('AC-F02-1 — paceSecPerKm', () => {
  it.each([
    [21097.5, 8542, 405],
    [1000, 443, 443],
    [5000, 1800, 360],
    [42195, 7500, 178],
    [10000, 3000, 300],
    [2400, 600, 250],
    [100, 30, 300],
    [1000, 0, 0],
    [1000, 442.5, 443],
    [1609.344, 420, 261],
  ])('paceSecPerKm(%s m, %s s) === %s', (distanceM, durationS, expected) => {
    const actual = paceSecPerKm(distanceM, durationS);
    expect(actual).toBe(expected);
    expect(Number.isInteger(actual)).toBe(true);
  });

  it('returns an integer for a 10000-vector seeded sweep', () => {
    const next = mulberry32(20260202);
    for (let index = 0; index < 10000; index += 1) {
      const distanceM = randomInt(next, 1, 200000);
      const durationS = randomInt(next, 0, 36000);
      const actual = paceSecPerKm(distanceM, durationS);
      expect(actual).toBe(referencePaceSecPerKm(distanceM, durationS));
      expect(Number.isInteger(actual)).toBe(true);
    }
  });

  it.each([
    [0, 1000, 'distanceM = 0'],
    [-1, 1000, 'negative distance'],
    [-0.5, 1000, 'negative fractional distance'],
    [1000, -1, 'negative duration'],
    [1000, -0.001, 'tiny negative duration'],
    [Number.NaN, 1000, 'NaN distance'],
    [1000, Number.NaN, 'NaN duration'],
    [Number.POSITIVE_INFINITY, 1000, 'infinite distance'],
    [1000, Number.POSITIVE_INFINITY, 'infinite duration'],
    [Number.NEGATIVE_INFINITY, 1000, 'negative infinite distance'],
    [1000, Number.NEGATIVE_INFINITY, 'negative infinite duration'],
    [Number.NaN, Number.NaN, 'both NaN'],
  ])('throws RangeError for %s m / %s s (%s)', (distanceM, durationS) => {
    expect(() => paceSecPerKm(distanceM, durationS)).toThrow(RangeError);
  });
});

describe('AC-F02-2 — formatPace', () => {
  it.each([
    [443, '7:23'],
    [605, '10:05'],
    [360, '6:00'],
    [3900, '65:00'],
    [443.4, '7:23'],
    [443.6, '7:24'],
    [0, '0:00'],
    [1, '0:01'],
    [59, '0:59'],
    [60, '1:00'],
    [405, '6:45'],
    [4043, '67:23'],
    [3599, '59:59'],
    [3600, '60:00'],
  ])('formatPace(%s) === %s', (secPerKm, expected) => {
    expect(formatPace(secPerKm)).toBe(expected);
  });

  it('matches the reference formatter over every whole second 0..7200', () => {
    for (let secPerKm = 0; secPerKm <= 7200; secPerKm += 1) {
      expect(formatPace(secPerKm)).toBe(referenceFormatPace(secPerKm));
    }
  });

  it('always emits minutes with no leading zero and two-digit seconds', () => {
    const next = mulberry32(424242);
    for (let index = 0; index < 5000; index += 1) {
      const text = formatPace(randomInt(next, 0, 20000));
      expect(text).toMatch(/^\d+:[0-5]\d$/);
      expect(text).not.toContain('-');
    }
  });

  it.each([-1, -0.1, -7200, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
    'throws RangeError for %s',
    (secPerKm) => {
      expect(() => formatPace(secPerKm)).toThrow(RangeError);
    },
  );
});

describe('AC-F02-3 — parsePace', () => {
  it.each([
    ['7:23', 443],
    [' 7:23 ', 443],
    ['\t7:23\n', 443],
    ['10:05', 605],
    ['6:00', 360],
    ['65:00', 3900],
    ['0:00', 0],
    ['0:59', 59],
    ['59:59', 3599],
    ['1:07:23', 4043],
    ['2:22:22', 8542],
    ['1:00:00', 3600],
  ])('parsePace(%j) === %s', (input, expected) => {
    expect(parsePace(input)).toBe(expected);
  });

  it('round-trips formatPace for every whole second 240..2400 s/km', () => {
    for (let secPerKm = 240; secPerKm <= 2400; secPerKm += 1) {
      const formatted = formatPace(secPerKm);
      expect(parsePace(formatted), formatted).toBe(secPerKm);
    }
  });

  it('round-trips a seeded sweep of integer paces 60..20000 s/km', () => {
    const next = mulberry32(998877);
    for (let index = 0; index < 2000; index += 1) {
      const secPerKm = randomInt(next, 60, 20000);
      const formatted = formatPace(secPerKm);
      expect(parsePace(formatted), formatted).toBe(secPerKm);
    }
  });

  it.each([
    ['', 'empty string'],
    ['   ', 'whitespace only'],
    ['7', 'minutes only'],
    [':23', 'no minutes'],
    ['7:', 'no seconds'],
    ['7:5', 'one-digit seconds'],
    ['7:600', 'three-digit seconds'],
    ['7:60', 'seconds out of range'],
    ['60:60', 'both fields out of range'],
    ['-7:23', 'negative sign'],
    ['+7:23', 'plus sign'],
    ['7:23 /km', 'trailing unit'],
    ['7:23/km', 'trailing unit without space'],
    ['abc', 'letters'],
    ['7.23', 'decimal notation'],
    ['1:07:23:00', 'too many fields'],
    [' 7 : 23 ', 'spaces inside'],
    ['7 :23', 'space before separator'],
    ['7: 23', 'space after separator'],
    ['1:2:3', 'short three-field form'],
    ['1:2', 'two-part with one-digit seconds'],
    ['0x7:23', 'hex prefix'],
    ['7:23x', 'trailing letter'],
    ['7:23.5', 'fractional seconds'],
    ['\u0667:\u0662\u0663', 'non-ASCII digits'],
    ['7:\u0662\u0663', 'non-ASCII seconds'],
    ['7\n:23', 'embedded newline'],
  ])('returns null for %j (%s) and never throws', (input) => {
    expect(() => parsePace(asText(input))).not.toThrow();
    expect(parsePace(asText(input))).toBeNull();
  });

  it('returns null for non-string input without throwing', () => {
    const inputs: unknown[] = [
      undefined,
      null,
      423,
      true,
      {},
      [],
      ['7:23'],
      423n,
      () => 423,
      new Date(0),
    ];
    for (const input of inputs) {
      expect(() => parsePace(asText(input))).not.toThrow();
      expect(parsePace(asText(input))).toBeNull();
    }
  });

  it('rejects control characters and oversized input without throwing', () => {
    const vectors = [
      '7:23\u0000',
      '7\u0000:23',
      '7:23\r\n7:23',
      '\u001b[31m7:23',
      `${'9'.repeat(1_000_000)}:00`,
      '7:23'.padStart(1_000_000, '0'),
      '9'.repeat(1_000_000),
    ];
    for (const input of vectors) {
      expect(() => parsePace(input)).not.toThrow();
      expect(parsePace(input), `input length ${input.length}`).toBeNull();
    }
  });

  it('formats negative zero as 0:00', () => {
    expect(formatPace(-0)).toBe('0:00');
  });
});
