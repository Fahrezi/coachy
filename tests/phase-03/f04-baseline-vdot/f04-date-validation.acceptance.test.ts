/**
 * F04 QA acceptance — AC-F04-5: local calendar-date validation.
 *
 * REQ-F04-3 requires `now` and every `result.date` to be a valid `YYYY-MM-DD`
 * calendar date checked component by component (year 1-9999, month 1-12, day
 * within the month with the Gregorian leap rule, exactly two-digit month/day,
 * no time part), throwing `RangeError` that names the offending string. No
 * `Date.parse` rollover, no clock, no timezone dependence.
 */
import { describe, expect, it } from 'vitest';

import { selectBaselineVdot } from '../../../packages/fitness/src/baseline';
import type { RunResultLike } from '../../../packages/fitness/src/baseline';

const valid = (date: string): RunResultLike => ({
  distance_m: 5000,
  time_s: 1500,
  date,
  allOut: true,
});

const NOW = '2026-12-17';

function errorOf(action: () => unknown): unknown {
  try {
    action();
    return undefined;
  } catch (error) {
    return error;
  }
}

function expectDateRangeError(action: () => unknown, value: string): void {
  const error = errorOf(action);

  expect(error, `expected a RangeError for ${JSON.stringify(value)}`).toBeDefined();
  expect(error instanceof RangeError, `expected RangeError, got ${String(error)}`).toBe(true);
  expect(error instanceof TypeError).toBe(false);

  const message = (error as RangeError).message;
  expect(message.length).toBeGreaterThan(0);
  expect(message).toContain(value);
}

const INVALID_DATES = [
  '2026-02-30',
  '2026-13-01',
  '2026-00-10',
  '2026-8-23',
  '2026-08-23T00:00:00Z',
  '',
  'not-a-date',
] as const;

const FURTHER_INVALID_DATES = [
  '2026-04-31',
  '2026-04-00',
  '2026-12-32',
  '2026-00-00',
  '2025-02-29',
  '2026-01-1',
  '2026-1-01',
  '2026/01/01',
  ' 2026-01-01',
  '2026-01-01 ',
  '2026-01-01T00:00:00',
  '+2026-01-01',
  '0000-01-01',
  '10000-01-01',
  '999-01-01',
] as const;

describe('AC-F04-5 — invalid `now` values throw RangeError naming the value', () => {
  it.each(INVALID_DATES)('now = %j throws RangeError naming it', (now) => {
    expectDateRangeError(() => selectBaselineVdot([valid('2026-12-01')], now), now);
  });

  it.each(FURTHER_INVALID_DATES)('further invalid now = %j throws RangeError naming it', (now) => {
    expectDateRangeError(() => selectBaselineVdot([valid('2026-12-01')], now), now);
  });

  it('validates `now` even when the result list is empty (REQ-F04-3 binds `now`)', () => {
    expectDateRangeError(() => selectBaselineVdot([], '2026-02-30'), '2026-02-30');
    expect(selectBaselineVdot([], NOW)).toBeNull();
  });
});

describe('AC-F04-5 — invalid `result.date` values throw RangeError naming the value', () => {
  it.each(INVALID_DATES)('result.date = %j throws RangeError naming it', (date) => {
    expectDateRangeError(() => selectBaselineVdot([valid(date)], NOW), date);
  });

  it.each(FURTHER_INVALID_DATES)('further invalid result.date = %j throws', (date) => {
    expectDateRangeError(() => selectBaselineVdot([valid(date)], NOW), date);
  });

  it('validates every result date, including a future-dated one', () => {
    expectDateRangeError(
      () => selectBaselineVdot([valid('2026-12-01'), valid('2027-02-30')], NOW),
      '2027-02-30',
    );
  });

  it('names the offending value, not just the argument', () => {
    const error = errorOf(() => selectBaselineVdot([valid('2026-02-30')], NOW)) as RangeError;

    expect(error.message).toContain('2026-02-30');
    expect(error.message).toMatch(/YYYY-MM-DD|calendar date/i);
  });
});

describe('AC-F04-5 — no Date.parse rollover', () => {
  it('rejects 2026-02-30 instead of treating it as 2026-03-02', () => {
    expectDateRangeError(
      () => selectBaselineVdot([valid('2026-02-30')], '2026-03-05'),
      '2026-02-30',
    );
    // Control: the real 2 March date is accepted, so the rejection is the
    // impossible day, not the fixture.
    expect(selectBaselineVdot([valid('2026-03-02')], '2026-03-05')?.confidence).toBe('measured');
  });

  it('rejects every impossible end-of-month day (2026-04-31, 2026-06-31, 2026-09-31, 2026-11-31)', () => {
    for (const date of ['2026-04-31', '2026-06-31', '2026-09-31', '2026-11-31']) {
      expectDateRangeError(() => selectBaselineVdot([valid(date)], '2027-01-01'), date);
    }
  });

  it('rejects 2026-02-29 in a common year and accepts 2024-02-29 in a leap year', () => {
    expectDateRangeError(() => selectBaselineVdot([valid('2026-02-29')], NOW), '2026-02-29');
    expect(selectBaselineVdot([valid('2024-02-29')], NOW)).not.toBeNull();
  });
});

describe('AC-F04-5 — valid dates are accepted (leap rule and bounds)', () => {
  it.each(['2024-02-29', '2026-02-28', '2024-12-31', '2026-01-31', '2026-04-30'])(
    'accepts %s as a result date',
    (date) => {
      expect(() => selectBaselineVdot([valid(date)], NOW)).not.toThrow();
      expect(selectBaselineVdot([valid(date)], NOW)).not.toBeNull();
    },
  );

  it.each(['2024-02-29', '2026-02-28', '2026-12-17', '0001-01-01', '9999-12-31'])(
    'accepts %s as now',
    (now) => {
      expect(selectBaselineVdot([], now)).toBeNull();
    },
  );

  it('accepts the last day of every month in a leap and a common year, rejecting last + 1', () => {
    const leapYearDays = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    const commonYearDays = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

    for (let month = 1; month <= 12; month += 1) {
      const two = String(month).padStart(2, '0');

      for (const [year, lastDay] of [
        [2024, leapYearDays[month - 1]],
        [2026, commonYearDays[month - 1]],
      ] as const) {
        const accepted = `${year}-${two}-${String(lastDay).padStart(2, '0')}`;
        const rejected = `${year}-${two}-${String(lastDay + 1).padStart(2, '0')}`;

        expect(
          () => selectBaselineVdot([valid(accepted)], '2026-12-31'),
          `${accepted} must be accepted`,
        ).not.toThrow();
        expectDateRangeError(() => selectBaselineVdot([valid(rejected)], '2026-12-31'), rejected);
      }
    }
  });

  it('applies the Gregorian century rule (1900 and 2100 common, 2000 leap)', () => {
    expectDateRangeError(() => selectBaselineVdot([valid('1900-02-29')], NOW), '1900-02-29');
    expect(() => selectBaselineVdot([valid('2000-02-29')], NOW)).not.toThrow();
    expectDateRangeError(() => selectBaselineVdot([valid('2100-02-29')], NOW), '2100-02-29');
  });

  it('accepts year 9999 and rejects year 0000', () => {
    expect(selectBaselineVdot([], '9999-12-31')).toBeNull();
    expectDateRangeError(() => selectBaselineVdot([valid('0000-12-31')], NOW), '0000-12-31');
  });
});
