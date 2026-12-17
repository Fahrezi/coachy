import { describe, expect, it, vi } from 'vitest';

import * as barrel from '../index';
import { REVIEW_CONFIG } from './config';
import type { ReviewConfig } from './config';
import { computeLateByHours, isLateReview } from './late';

interface LateCase {
  label: string;
  sessionEnd: string | Date;
  reviewedAt: string | Date;
  expected: number;
}

const LATE_TABLE: readonly LateCase[] = [
  {
    label: 'identical instants -> 0',
    sessionEnd: '2026-12-06T05:30:00Z',
    reviewedAt: '2026-12-06T05:30:00Z',
    expected: 0,
  },
  {
    label: 'reviewed 1 second before the session end -> 0',
    sessionEnd: '2026-12-06T05:30:00Z',
    reviewedAt: '2026-12-06T05:29:59Z',
    expected: 0,
  },
  {
    label: 'reviewed one hour earlier -> 0',
    sessionEnd: '2026-12-06T05:30:00Z',
    reviewedAt: '2026-12-06T04:30:00Z',
    expected: 0,
  },
  {
    label: '12 hours late',
    sessionEnd: '2026-12-06T05:30:00Z',
    reviewedAt: '2026-12-06T17:30:00Z',
    expected: 12,
  },
  {
    label: '12 hours 30 minutes late',
    sessionEnd: '2026-12-06T05:30:00Z',
    reviewedAt: '2026-12-06T18:00:00Z',
    expected: 12.5,
  },
  {
    label: '7 days late (the pending window)',
    sessionEnd: '2026-12-06T05:30:00Z',
    reviewedAt: '2026-12-13T05:30:00Z',
    expected: 168,
  },
  {
    label: '1 minute late rounds to 0.02',
    sessionEnd: '2026-12-06T05:30:00Z',
    reviewedAt: '2026-12-06T05:31:00Z',
    expected: 0.02,
  },
  {
    label: '12 hours 30 minutes 30 seconds rounds to 12.51',
    sessionEnd: '2026-12-06T05:30:00Z',
    reviewedAt: '2026-12-06T18:00:30Z',
    expected: 12.51,
  },
  {
    label: '1 millisecond late rounds to 0',
    sessionEnd: '2026-12-06T05:30:00.000Z',
    reviewedAt: '2026-12-06T05:30:00.001Z',
    expected: 0,
  },
  {
    label: 'Date objects',
    sessionEnd: new Date('2026-12-06T05:30:00Z'),
    reviewedAt: new Date('2026-12-06T18:00:00Z'),
    expected: 12.5,
  },
  {
    label: 'identical Date objects',
    sessionEnd: new Date('2026-12-06T05:30:00Z'),
    reviewedAt: new Date('2026-12-06T05:30:00Z'),
    expected: 0,
  },
  {
    label: 'Date session end with a UTC ISO reviewedAt',
    sessionEnd: new Date('2026-12-06T05:30:00Z'),
    reviewedAt: '2026-12-06T17:30:00Z',
    expected: 12,
  },
  {
    label: 'UTC ISO session end with a Date reviewedAt',
    sessionEnd: '2026-12-06T05:30:00Z',
    reviewedAt: new Date('2026-12-06T17:30:00Z'),
    expected: 12,
  },
  {
    label: 'a numeric offset denotes the same instant as its UTC form',
    sessionEnd: '2026-12-06T05:30:00Z',
    reviewedAt: '2026-12-06T12:30:00+07:00',
    expected: 0,
  },
  {
    label: '30 days late',
    sessionEnd: '2026-12-06T05:30:00Z',
    reviewedAt: '2027-01-05T05:30:00Z',
    expected: 720,
  },
];

/** Instants the helper must reject (AC-F08-6). */
const INVALID_INSTANTS: readonly unknown[] = [
  'not-a-date',
  '',
  '   ',
  '2026-13-45T99:99:99Z',
  '2026-12-06',
  '2026-12-06T05:30:00',
  '2026-12-06T05:30:00z',
  new Date('x'),
  new Date(Number.NaN),
  null,
  undefined,
  123,
];

/**
 * Instants whose written components name a date or a time of day that does not exist
 * (REQ-F08-3 as clarified at the F08 gate, DR-30 B; defect D-01-F08-1). V8 rolls these over to
 * a different instant and other engines return `NaN`, so both must throw instead.
 */
const CALENDAR_IMPOSSIBLE_INSTANTS: readonly string[] = [
  // Day that does not exist in that month.
  '2026-02-30T10:00:00Z',
  '2026-02-29T10:00:00Z', // 2026 is not a leap year
  '2026-04-31T10:00:00Z',
  '2026-06-31T10:00:00Z',
  '2026-09-31T10:00:00Z',
  '2026-11-31T10:00:00Z',
  '2026-02-30T10:00:00+07:00',
  // Gregorian leap rule: a century year is a leap year only when divisible by 400.
  '1900-02-29T10:00:00Z',
  '2100-02-29T10:00:00Z',
  // Day 0 and month 0.
  '2026-12-00T10:00:00Z',
  '2026-00-10T10:00:00Z',
  // Month outside 1-12.
  '2026-13-01T00:00:00Z',
  // Time of day that does not exist.
  '2026-12-06T24:00:00Z',
  '2026-12-06T24:00:00+07:00',
  '2026-12-06T24:00:00-05:00',
  '2026-12-06T10:60:00Z',
  '2026-12-06T10:00:60Z',
  '2026-12-06T25:00:00+07:00',
  // Numeric offset whose own components do not exist.
  '2026-12-06T10:00:00+24:00',
  '2026-12-06T10:00:00+07:60',
];

/** Instants whose written components exist and must still be accepted. */
const REAL_INSTANTS: readonly string[] = [
  '2024-02-29T10:00:00Z', // 2024 is a leap year
  '2000-02-29T10:00:00Z', // divisible by 400 -> leap
  '2024-02-29T10:00:00+07:00',
  '2026-12-31T23:59:59Z', // last second of the year
  '2026-01-01T00:00:00Z',
  '2026-04-30T10:00:00Z',
  '2026-06-30T10:00:00Z',
  '2026-09-30T10:00:00Z',
  '2026-11-30T10:00:00Z',
];

describe('computeLateByHours', () => {
  it.each(LATE_TABLE)('$label', ({ sessionEnd, reviewedAt, expected }) => {
    expect(computeLateByHours(sessionEnd, reviewedAt)).toBe(expected);
  });

  it('rounds to at most two decimal places', () => {
    const late = computeLateByHours('2026-12-06T05:30:00Z', '2026-12-06T05:37:00Z');
    expect(Number(late.toFixed(2))).toBe(late);
    expect(late).toBe(0.12);
  });

  it('throws RangeError for an unparseable instant in either position', () => {
    for (const invalid of INVALID_INSTANTS) {
      expect(() => computeLateByHours(invalid as string, '2026-12-06T05:30:00Z')).toThrow(
        RangeError,
      );
      expect(() => computeLateByHours('2026-12-06T05:30:00Z', invalid as string)).toThrow(
        RangeError,
      );
    }
  });

  it('throws RangeError for an instant whose calendar date or time of day does not exist', () => {
    for (const impossible of CALENDAR_IMPOSSIBLE_INSTANTS) {
      expect(
        () => computeLateByHours(impossible, '2026-12-06T05:30:00Z'),
        `sessionEnd = ${impossible}`,
      ).toThrow(RangeError);
      expect(
        () => computeLateByHours('2026-12-06T05:30:00Z', impossible),
        `reviewedAt = ${impossible}`,
      ).toThrow(RangeError);
    }
  });

  it('never rolls an impossible instant over to a neighbouring instant', () => {
    // The five vectors measured by QA in D-01-F08-1: each of them used to return a number.
    expect(() => computeLateByHours('2026-02-30T10:00:00Z', '2026-03-06T10:00:00Z')).toThrow(
      RangeError,
    );
    expect(() => computeLateByHours('2026-02-29T10:00:00Z', '2026-03-06T10:00:00Z')).toThrow(
      RangeError,
    );
    expect(() => computeLateByHours('2026-04-31T10:00:00Z', '2026-05-05T10:00:00Z')).toThrow(
      RangeError,
    );
    expect(() => computeLateByHours('2026-02-30T10:00:00+07:00', '2026-03-06T10:00:00Z')).toThrow(
      RangeError,
    );
    expect(() => computeLateByHours('2026-12-06T24:00:00Z', '2026-12-07T12:00:00Z')).toThrow(
      RangeError,
    );
  });

  it('accepts a leap day, a month end and the last second of a day', () => {
    expect(computeLateByHours('2024-02-29T10:00:00Z', '2024-03-01T10:00:00Z')).toBe(24);
    expect(computeLateByHours('2024-02-29T10:00:00+07:00', '2024-03-01T03:00:00Z')).toBe(24);
    expect(computeLateByHours('2000-02-29T00:00:00Z', '2000-03-01T00:00:00Z')).toBe(24);

    for (const real of REAL_INSTANTS) {
      const late = computeLateByHours(real, real);
      expect(late, real).toBe(0);
      expect(() => computeLateByHours('2026-12-06T05:30:00Z', real), real).not.toThrow();
      expect(() => computeLateByHours(real, '2026-12-06T05:30:00Z'), real).not.toThrow();
    }
  });

  it('keeps the accepted grammar: the seconds field stays optional', () => {
    expect(computeLateByHours('2026-12-06T05:30Z', '2026-12-06T17:30Z')).toBe(12);
    expect(computeLateByHours('2026-12-06T05:30Z', '2026-12-06T17:30:00Z')).toBe(12);
  });

  it('truncates the echoed value in the RangeError message', () => {
    const huge = `2026-02-30T10:00:00Z${'x'.repeat(10_000)}`;
    let message = '';
    try {
      computeLateByHours('2026-12-06T05:30:00Z', huge);
      throw new Error('expected computeLateByHours to throw');
    } catch (error) {
      expect(error).toBeInstanceOf(RangeError);
      message = (error as RangeError).message;
    }
    expect(message.length).toBeLessThan(200);
    expect(message).toContain('reviewedAt');
  });

  it('never reads the clock', () => {
    const nowSpy = vi.spyOn(Date, 'now');
    try {
      expect(computeLateByHours('2026-12-06T05:30:00Z', '2026-12-06T18:00:00Z')).toBe(12.5);
      expect(nowSpy).not.toHaveBeenCalled();
    } finally {
      nowSpy.mockRestore();
    }
  });

  it('is re-exported from the barrel as the same binding', () => {
    expect(barrel.computeLateByHours).toBe(computeLateByHours);
    expect(barrel.computeLateByHours('2026-12-06T05:30:00Z', '2026-12-06T17:30:00Z')).toBe(12);
  });
});

describe('isLateReview', () => {
  it.each([
    [-12, false],
    [-1, false],
    [0, false],
    [11.99, false],
    [12, false],
    [12.01, true],
    [12.5, true],
    [13, true],
    [168, true],
    [Number.NaN, false],
  ])('%s hours late -> %s', (lateByHours, expected) => {
    expect(isLateReview(lateByHours)).toBe(expected);
  });

  it('reads the 12 hour threshold from REVIEW_CONFIG', () => {
    expect(REVIEW_CONFIG.lateAfterHours).toBe(12);
    expect(isLateReview(REVIEW_CONFIG.lateAfterHours)).toBe(false);
    expect(isLateReview(REVIEW_CONFIG.lateAfterHours + 0.01)).toBe(true);
  });

  it('honours a custom config object', () => {
    // `ReviewConfig` pins the §6.3 literals, so a different threshold is cast: the contract's
    // parameter is typed `ReviewConfig` and a settings-driven config is a later card.
    const sixHourConfig = {
      ...REVIEW_CONFIG,
      lateAfterHours: 6,
    } as unknown as ReviewConfig;

    expect(isLateReview(6, sixHourConfig)).toBe(false);
    expect(isLateReview(6.01, sixHourConfig)).toBe(true);
    expect(isLateReview(12.5, sixHourConfig)).toBe(true);
  });

  it('is late only after a full 12 hours, using computeLateByHours', () => {
    expect(isLateReview(computeLateByHours('2026-12-06T05:30:00Z', '2026-12-06T17:30:00Z'))).toBe(
      false,
    );
    expect(isLateReview(computeLateByHours('2026-12-06T05:30:00Z', '2026-12-06T18:30:00Z'))).toBe(
      true,
    );
  });

  it('is re-exported from the barrel as the same binding', () => {
    expect(barrel.isLateReview).toBe(isLateReview);
    expect(barrel.isLateReview(13)).toBe(true);
  });
});
