/**
 * F08 — `computeLateByHours` and `isLateReview` acceptance tests (REQ-F08-3,
 * REQ-F08-4; AC-F08-5, AC-F08-6, AC-F08-7).
 *
 * Written from the feature card, `COACH_APP_REVIEW_SPEC.md` §4 / §6.3 and
 * DR-19 before reading `packages/shared/src/review/late.ts`. All instants are
 * fixed literals — no clock, no host-`TZ` dependence.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';

import * as lateModule from '../../../packages/shared/src/review/late';
import * as configModule from '../../../packages/shared/src/review/config';
import {
  BASE_INSTANT_MS,
  HOUR_MS,
  LATE_TABLE_ROWS,
  SPEC_LATE_AFTER_HOURS,
  calendarImpossibleInstants,
  expectedIsLateReview,
  expectedLateByHours,
  invalidInstants,
  isoOf,
} from './f08-fixtures';

const { computeLateByHours, isLateReview } = lateModule;
const REVIEW_CONFIG = configModule.REVIEW_CONFIG;

/** A custom config object (REQ-F08-4 lets a caller pass one). */
function customConfig(lateAfterHours: number): typeof REVIEW_CONFIG {
  return { ...REVIEW_CONFIG, lateAfterHours } as unknown as typeof REVIEW_CONFIG;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('AC-F08-5 — computeLateByHours table', () => {
  it.each(LATE_TABLE_ROWS.map((row) => [row.name, row] as const))('%s', (_name, row) => {
    const sessionEndMs = BASE_INSTANT_MS + row.sessionEndOffsetMs;
    const reviewedAtMs = sessionEndMs + row.reviewedOffsetMs;

    expect(computeLateByHours(isoOf(sessionEndMs), isoOf(reviewedAtMs))).toBe(row.expected);
    expect(computeLateByHours(new Date(sessionEndMs), new Date(reviewedAtMs))).toBe(row.expected);
    // The oracle agrees (test-of-the-test guard).
    expect(expectedLateByHours(sessionEndMs, reviewedAtMs)).toBe(row.expected);
  });

  it('accepts Date/Date, Date/ISO and ISO/Date mixes with the same result', () => {
    const sessionEndMs = BASE_INSTANT_MS;
    const reviewedAtMs = BASE_INSTANT_MS + 12 * HOUR_MS + 30 * 60_000;

    expect(computeLateByHours(new Date(sessionEndMs), new Date(reviewedAtMs))).toBe(12.5);
    expect(computeLateByHours(new Date(sessionEndMs), isoOf(reviewedAtMs))).toBe(12.5);
    expect(computeLateByHours(isoOf(sessionEndMs), new Date(reviewedAtMs))).toBe(12.5);
    expect(computeLateByHours(isoOf(sessionEndMs), isoOf(reviewedAtMs))).toBe(12.5);
  });

  it('accepts UTC ISO strings with and without milliseconds', () => {
    const withMillis = '2026-12-06T05:30:00.000Z';
    const withoutMillis = '2026-12-06T05:30:00Z';
    expect(computeLateByHours(withMillis, withoutMillis)).toBe(0);
    expect(computeLateByHours(withoutMillis, '2026-12-06T17:30:00Z')).toBe(12);
    expect(computeLateByHours(withMillis, '2026-12-06T18:00:00Z')).toBe(12.5);
  });

  it('returns a non-negative number, clamped to 0 when reviewedAt is not after sessionEnd', () => {
    const sessionEndMs = BASE_INSTANT_MS;
    expect(computeLateByHours(isoOf(sessionEndMs), isoOf(sessionEndMs))).toBe(0);
    expect(computeLateByHours(isoOf(sessionEndMs), isoOf(sessionEndMs - 1))).toBe(0);
    expect(computeLateByHours(isoOf(sessionEndMs), isoOf(sessionEndMs - HOUR_MS))).toBe(0);
    expect(computeLateByHours(isoOf(sessionEndMs), isoOf(sessionEndMs - 365 * 24 * HOUR_MS))).toBe(
      0,
    );
    expect(Object.is(computeLateByHours(isoOf(sessionEndMs), isoOf(sessionEndMs)), 0)).toBe(true);
  });

  it('never returns more than two decimal places', () => {
    for (const minutes of [1, 2, 3, 4, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59]) {
      const late = computeLateByHours(
        isoOf(BASE_INSTANT_MS),
        isoOf(BASE_INSTANT_MS + minutes * 60_000),
      );
      expect(late, `${minutes} minutes`).toBeGreaterThan(0);
      expect(Number(late.toFixed(2)), `${minutes} minutes`).toBe(late);
      expect(late, `${minutes} minutes`).toBe(
        expectedLateByHours(BASE_INSTANT_MS, BASE_INSTANT_MS + minutes * 60_000),
      );
    }
  });

  it('uses only the instants it is given (Date.now is never called)', () => {
    const nowSpy = vi.spyOn(Date, 'now');

    expect(computeLateByHours('2026-12-06T05:30:00.000Z', '2026-12-06T17:30:00.000Z')).toBe(12);
    expect(
      computeLateByHours(new Date(BASE_INSTANT_MS), new Date(BASE_INSTANT_MS + 13 * HOUR_MS)),
    ).toBe(13);
    expect(nowSpy).not.toHaveBeenCalled();
  });

  it('the same inputs always give the same answer (pure, no hidden state)', () => {
    const sessionEnd = isoOf(BASE_INSTANT_MS);
    const reviewedAt = isoOf(BASE_INSTANT_MS + 12 * HOUR_MS + 30 * 60_000);
    const first = computeLateByHours(sessionEnd, reviewedAt);
    for (let index = 0; index < 25; index += 1) {
      expect(computeLateByHours(sessionEnd, reviewedAt)).toBe(first);
    }
    expect(first).toBe(12.5);
  });
});

describe('AC-F08-6 — computeLateByHours rejects invalid instants with RangeError', () => {
  it('throws RangeError for every invalid reviewedAt', () => {
    for (const bad of invalidInstants()) {
      expect(
        () => computeLateByHours('2026-12-06T05:30:00.000Z', bad as string | Date),
        `reviewedAt = ${String(bad)}`,
      ).toThrow(RangeError);
    }
  });

  it('throws RangeError for every invalid sessionEnd', () => {
    for (const bad of invalidInstants()) {
      expect(
        () => computeLateByHours(bad as string | Date, '2026-12-06T05:30:00.000Z'),
        `sessionEnd = ${String(bad)}`,
      ).toThrow(RangeError);
    }
  });

  it('throws RangeError for the card vectors: not-a-date, empty string, new Date(x)', () => {
    expect(() => computeLateByHours('not-a-date', '2026-12-06T05:30:00.000Z')).toThrow(RangeError);
    expect(() => computeLateByHours('2026-12-06T05:30:00.000Z', 'not-a-date')).toThrow(RangeError);
    expect(() => computeLateByHours('', '2026-12-06T05:30:00.000Z')).toThrow(RangeError);
    expect(() => computeLateByHours('2026-12-06T05:30:00.000Z', '')).toThrow(RangeError);
    expect(() => computeLateByHours(new Date('x'), new Date(BASE_INSTANT_MS))).toThrow(RangeError);
    expect(() => computeLateByHours(new Date(BASE_INSTANT_MS), new Date('x'))).toThrow(RangeError);
  });

  it('does not read the clock before/while rejecting an invalid instant', () => {
    const nowSpy = vi.spyOn(Date, 'now');
    expect(() => computeLateByHours('nope', 'nope')).toThrow(RangeError);
    expect(nowSpy).not.toHaveBeenCalled();
  });

  it('throws RangeError for an instant whose calendar date or time of day does not exist (D-01-F08-1)', () => {
    // `isoDateTimeSchema` (F01) rejects every one of these (`isRealCalendarDate`),
    // and `Date.parse` rolls them over to a different day in V8 (and returns NaN in
    // other engines), so accepting them silently computes hours for another instant.
    for (const bad of calendarImpossibleInstants()) {
      expect(
        () => computeLateByHours('2026-12-06T05:30:00.000Z', bad),
        `reviewedAt = ${bad}`,
      ).toThrow(RangeError);
      expect(
        () => computeLateByHours(bad, '2026-12-06T05:30:00.000Z'),
        `sessionEnd = ${bad}`,
      ).toThrow(RangeError);
    }
  });
});

describe('host-TZ independence — ambiguous instants are rejected or read as UTC, never as local time', () => {
  it('a naive timestamp throws RangeError (reading it as local time would be host-TZ dependent)', () => {
    // Compared with a `Z` instant, a naive string read in the host zone shifts the
    // result by the host offset: `2026-12-06T05:30:00` would be +7 h in Asia/Jakarta
    // and +0 h in UTC. The package is deterministic, so this must be rejected.
    expect(() => computeLateByHours('2026-12-06T05:30:00', '2026-12-06T17:30:00.000Z')).toThrow(
      RangeError,
    );
    expect(() => computeLateByHours('2026-12-06T05:30:00.000Z', '2026-12-06T17:30:00')).toThrow(
      RangeError,
    );
  });

  it('lenient forms either throw RangeError or resolve to the unambiguous UTC instant', () => {
    const sessionEnd = '2026-12-06T05:30:00.000Z';

    // [input, the UTC instant it can only mean if it is accepted]
    const probes: readonly (readonly [string, string])[] = [
      ['2026-12-06', '2026-12-06T00:00:00.000Z'],
      ['2026-12-06T17:30Z', '2026-12-06T17:30:00.000Z'],
      ['2026-12-06T17:30:00.000z', '2026-12-06T17:30:00.000Z'],
      [' 2026-12-06T17:30:00.000Z ', '2026-12-06T17:30:00.000Z'],
      ['2026-12-06T12:00:00+07:00', '2026-12-06T05:00:00.000Z'],
      ['2026-12-06T19:00:00+07:00', '2026-12-06T12:00:00.000Z'],
      ['2026-12-06T12:30:00+07:00', '2026-12-06T05:30:00.000Z'],
      ['2026-12-06T10:00:00-07:00', '2026-12-06T17:00:00.000Z'],
    ];

    for (const [input, utcEquivalent] of probes) {
      const expected = expectedLateByHours(Date.parse(sessionEnd), Date.parse(utcEquivalent));

      let outcome: number | 'threw';
      try {
        outcome = computeLateByHours(sessionEnd, input);
      } catch (error) {
        expect(error, `input ${JSON.stringify(input)}`).toBeInstanceOf(RangeError);
        outcome = 'threw';
      }

      if (outcome !== 'threw') {
        expect(outcome, `input ${JSON.stringify(input)} was accepted but mis-parsed`).toBe(
          expected,
        );
      }
    }
  });
});

describe('AC-F08-7 — isLateReview is strictly greater than the threshold', () => {
  const table: readonly (readonly [number, boolean])[] = [
    [-12, false],
    [-1, false],
    [-0.01, false],
    [0, false],
    [11.99, false],
    [11.999, false],
    [12, false],
    [12.001, true],
    [12.01, true],
    [12.5, true],
    [13, true],
    [168, true],
    [720, true],
    [Number.NaN, false],
  ];

  it.each(table.map(([value, expected]) => [value, expected] as const))(
    'isLateReview(%s) === %s with the default config',
    (value, expected) => {
      expect(isLateReview(value)).toBe(expected);
      expect(isLateReview(value, REVIEW_CONFIG)).toBe(expected);
      expect(expectedIsLateReview(value, SPEC_LATE_AFTER_HOURS)).toBe(expected);
    },
  );

  it("the card's exact vectors hold: 12 false, 12.01 true, 13 true, 0 false, -1 false, NaN false", () => {
    expect(isLateReview(12)).toBe(false);
    expect(isLateReview(12.01)).toBe(true);
    expect(isLateReview(13)).toBe(true);
    expect(isLateReview(0)).toBe(false);
    expect(isLateReview(-1)).toBe(false);
    expect(isLateReview(Number.NaN)).toBe(false);
  });

  it('the default threshold is REVIEW_CONFIG.lateAfterHours (12)', () => {
    expect(REVIEW_CONFIG.lateAfterHours).toBe(12);
    expect(isLateReview(REVIEW_CONFIG.lateAfterHours)).toBe(false);
    expect(isLateReview(REVIEW_CONFIG.lateAfterHours + 0.01)).toBe(true);
    expect(isLateReview(REVIEW_CONFIG.lateAfterHours - 0.01)).toBe(false);
  });

  it('a custom config object is honoured (threshold read from the argument)', () => {
    const six = customConfig(6);
    expect(isLateReview(6, six)).toBe(false);
    expect(isLateReview(6.01, six)).toBe(true);
    expect(isLateReview(12, six)).toBe(true);
    expect(isLateReview(12.5, six)).toBe(true);

    const eleven = customConfig(11);
    expect(isLateReview(11.5, eleven)).toBe(true);
    expect(isLateReview(11, eleven)).toBe(false);

    const hundred = customConfig(100);
    expect(isLateReview(12, hundred)).toBe(false);
    expect(isLateReview(100, hundred)).toBe(false);
    expect(isLateReview(100.01, hundred)).toBe(true);
  });

  it('returns a strict boolean and never throws for non-finite or extreme input', () => {
    for (const value of [
      Number.POSITIVE_INFINITY,
      Number.NEGATIVE_INFINITY,
      Number.NaN,
      Number.MAX_SAFE_INTEGER,
      Number.MIN_SAFE_INTEGER,
      -0,
      1e-9,
    ]) {
      let result: unknown;
      expect(
        () => {
          result = isLateReview(value);
        },
        `isLateReview(${String(value)}) threw`,
      ).not.toThrow();
      expect(typeof result, `isLateReview(${String(value)})`).toBe('boolean');
      expect(result, `isLateReview(${String(value)})`).toBe(
        expectedIsLateReview(value, SPEC_LATE_AFTER_HOURS),
      );
    }
  });

  it('does not mutate the config object it is given', () => {
    const custom = { ...REVIEW_CONFIG, lateAfterHours: 6 } as unknown as Record<string, unknown>;
    const before = JSON.stringify(custom);
    expect(isLateReview(12, custom as unknown as typeof REVIEW_CONFIG)).toBe(true);
    expect(JSON.stringify(custom)).toBe(before);
    expect(Object.isFrozen(REVIEW_CONFIG)).toBe(true);
  });

  it('composed with computeLateByHours: exactly 12 h is not late, 13 h is', () => {
    const sessionEnd = '2026-12-06T05:30:00.000Z';

    const exactlyTwelve = computeLateByHours(sessionEnd, '2026-12-06T17:30:00.000Z');
    expect(exactlyTwelve).toBe(12);
    expect(isLateReview(exactlyTwelve)).toBe(false);

    const twelvePlusOneMinute = computeLateByHours(sessionEnd, '2026-12-06T17:31:00.000Z');
    expect(twelvePlusOneMinute).toBe(12.02);
    expect(isLateReview(twelvePlusOneMinute)).toBe(true);

    const thirteen = computeLateByHours(sessionEnd, '2026-12-06T18:30:00.000Z');
    expect(thirteen).toBe(13);
    expect(isLateReview(thirteen)).toBe(true);

    const justBeforeTwelve = computeLateByHours(sessionEnd, '2026-12-06T17:29:00.000Z');
    expect(justBeforeTwelve).toBe(11.98);
    expect(isLateReview(justBeforeTwelve)).toBe(false);

    const early = computeLateByHours(sessionEnd, '2026-12-06T04:00:00.000Z');
    expect(early).toBe(0);
    expect(isLateReview(early)).toBe(false);
  });

  it('exports only computeLateByHours and isLateReview at runtime', () => {
    expect(Object.keys(lateModule).sort()).toEqual(['computeLateByHours', 'isLateReview']);
  });
});
