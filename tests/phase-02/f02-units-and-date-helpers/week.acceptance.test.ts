/**
 * F02 — Week helpers acceptance tests (REQ-F02-8, REQ-F02-9, AC-F02-8,
 * AC-F02-9).
 *
 * Written from the feature card only. Expected weekdays and week counts are
 * derived from the independent calendar-day oracle in `f02-reference.ts`
 * (Hinnant `days_from_civil` / `civil_from_days`), never from the
 * implementation.
 */
import { describe, expect, it } from 'vitest';

import { isValidLocalDate } from '../../../packages/shared/src/date/local-date';
import { mondayOfWeek, weeksBetween } from '../../../packages/shared/src/date/week';
import {
  asText,
  daysFromCivil,
  localDateRange,
  mulberry32,
  parseLocalDateParts,
  randomInt,
  referenceMondayOfWeek,
  referenceWeeksBetween,
  weekdayIndexMondayBased,
} from './f02-reference';

describe('AC-F02-8 — mondayOfWeek', () => {
  it.each([
    ['2026-12-06', '2026-11-30', 'Sunday (owner review date)'],
    ['2026-11-30', '2026-11-30', 'Monday returns itself'],
    ['2026-12-01', '2026-11-30', 'Tuesday'],
    ['2026-12-02', '2026-11-30', 'Wednesday'],
    ['2026-12-03', '2026-11-30', 'Thursday'],
    ['2026-12-04', '2026-11-30', 'Friday'],
    ['2026-12-05', '2026-11-30', 'Saturday'],
    ['2027-01-01', '2026-12-28', 'year boundary (Friday)'],
    ['2026-01-01', '2025-12-29', 'year boundary (Thursday)'],
    ['2028-02-29', '2028-02-28', 'leap day (Tuesday)'],
    ['2000-01-01', '1999-12-27', 'century boundary (Saturday)'],
  ])('mondayOfWeek(%s) === %s (%s)', (input, expected) => {
    expect(mondayOfWeek(input)).toBe(expected);
  });

  it('returns the Monday of the same week for every day in 2020-2035', () => {
    const dates = localDateRange('2020-01-01', '2035-12-31');
    expect(dates.length).toBeGreaterThan(5800);
    for (const date of dates) {
      const monday = mondayOfWeek(date);
      expect(monday, date).toBe(referenceMondayOfWeek(date));

      const dayNumber = daysFromCivil(parseLocalDateParts(date));
      const mondayNumber = daysFromCivil(parseLocalDateParts(monday));
      expect(weekdayIndexMondayBased(mondayNumber), `${date} -> ${monday}`).toBe(0);
      expect(mondayNumber, `${date} -> ${monday}`).toBeLessThanOrEqual(dayNumber);
      expect(dayNumber - mondayNumber, `${date} -> ${monday}`).toBeLessThanOrEqual(6);
      expect(isValidLocalDate(monday), `${date} -> ${monday}`).toBe(true);
    }
  });

  it('uses the same proleptic calendar for years below 100', () => {
    for (const date of ['0001-01-01', '0004-02-29', '0099-12-31', '0100-01-01', '0100-03-01']) {
      expect(mondayOfWeek(date), date).toBe(referenceMondayOfWeek(date));
      expect(isValidLocalDate(date), date).toBe(true);
    }
    expect(weeksBetween('0001-01-01', '0001-01-08')).toBe(1);
    expect(weeksBetween('0099-12-31', '0100-01-01')).toBe(0);
  });

  it('is idempotent for a seeded sweep of dates', () => {
    const next = mulberry32(20261130);
    for (let index = 0; index < 2000; index += 1) {
      const dayNumber = randomInt(next, daysFromCivil({ year: 1970, month: 1, day: 1 }), 40000);
      const date = new Date(dayNumber * 86_400_000).toISOString().slice(0, 10);
      const monday = mondayOfWeek(date);
      expect(mondayOfWeek(monday), `${date} -> ${monday}`).toBe(monday);
    }
  });

  it.each([
    ['2026-02-29', 'impossible date'],
    ['2026-02-30', 'impossible date'],
    ['2026-13-01', 'month 13'],
    ['2026-12-00', 'day 0'],
    ['2026-2-3', 'unpadded fields'],
    ['', 'empty string'],
    ['2026-12-06T00:00:00Z', 'ISO instant'],
    ['not-a-date', 'letters'],
  ])('throws RangeError for %j (%s)', (input) => {
    expect(() => mondayOfWeek(asText(input))).toThrow(RangeError);
  });

  it('throws RangeError for non-string input', () => {
    const inputs: unknown[] = [undefined, null, 20261206, true, {}, []];
    for (const input of inputs) {
      expect(() => mondayOfWeek(asText(input))).toThrow(RangeError);
    }
  });
});

describe('AC-F02-8 — weeksBetween', () => {
  it.each([
    ['2026-11-30', '2027-06-20', 28, 'owner plan window (202 days)'],
    ['2026-11-30', '2026-11-30', 0, 'same date'],
    ['2026-12-01', '2026-12-07', 0, '6-day span'],
    ['2026-12-01', '2026-12-08', 1, '7-day span'],
    ['2026-12-01', '2026-12-14', 1, '13-day span'],
    ['2026-12-01', '2026-12-15', 2, '14-day span'],
    ['2026-12-01', '2027-01-05', 5, '35-day span'],
    ['2026-01-01', '2026-12-31', 52, '364-day span'],
    ['0099-12-31', '0100-01-01', 0, 'one day across a year boundary'],
    ['2026-12-08', '2026-12-01', -1, 'reverse 7-day span'],
    ['2026-12-07', '2026-12-01', -1, 'reverse 6-day span'],
    ['2027-06-20', '2026-11-30', -29, 'reverse owner window'],
  ])('weeksBetween(%s, %s) === %s (%s)', (start, end, expected) => {
    expect(weeksBetween(start, end)).toBe(expected);
    expect(Number.isInteger(weeksBetween(start, end))).toBe(true);
  });

  it('matches the oracle over a seeded sweep of date pairs', () => {
    const next = mulberry32(2828);
    const base = daysFromCivil({ year: 2026, month: 1, day: 1 });
    for (let index = 0; index < 3000; index += 1) {
      const first = base + randomInt(next, 0, 730);
      const second = base + randomInt(next, 0, 730);
      const start = new Date(first * 86_400_000).toISOString().slice(0, 10);
      const end = new Date(second * 86_400_000).toISOString().slice(0, 10);
      const actual = weeksBetween(start, end);
      const expected = referenceWeeksBetween(start, end);
      expect(actual, `${start} -> ${end}`).toBe(expected);
      expect(Number.isInteger(actual), `${start} -> ${end}`).toBe(true);
    }
  });

  it('is antisymmetric up to the floor of the remainder', () => {
    const dates = ['2026-01-01', '2026-12-06', '2027-06-20', '2028-02-29', '2030-07-04'];
    for (const start of dates) {
      for (const end of dates) {
        const forward = weeksBetween(start, end);
        const backward = weeksBetween(end, start);
        const days =
          daysFromCivil(parseLocalDateParts(end)) - daysFromCivil(parseLocalDateParts(start));
        expect(forward + backward, `${start} <-> ${end}`).toBeLessThanOrEqual(0);
        expect(Math.abs(forward + backward), `${start} <-> ${end}`).toBeLessThanOrEqual(1);
        expect(forward, `${start} -> ${end}`).toBe(Math.floor(days / 7));
      }
    }
  });

  it.each([
    ['2026-02-30', '2026-03-01', 'invalid start'],
    ['2026-03-01', '2026-02-30', 'invalid end'],
    ['2026-13-01', '2026-13-08', 'both invalid'],
    ['', '2026-03-01', 'empty start'],
    ['2026-03-01', '2026-03-01T00:00:00Z', 'end is an instant'],
  ])('throws RangeError for (%j, %j) (%s)', (start, end) => {
    expect(() => weeksBetween(asText(start), asText(end))).toThrow(RangeError);
  });

  it('throws RangeError for non-string input', () => {
    expect(() => weeksBetween(asText(undefined), '2026-03-01')).toThrow(RangeError);
    expect(() => weeksBetween('2026-03-01', asText(undefined))).toThrow(RangeError);
    expect(() => weeksBetween(asText(null), asText(null))).toThrow(RangeError);
  });
});

describe('AC-F02-9 — oversized or control-character input throws RangeError', () => {
  it('mondayOfWeek and weeksBetween refuse junk instead of guessing', () => {
    const junk = '9'.repeat(1_000_000);
    expect(() => mondayOfWeek(junk)).toThrow(RangeError);
    expect(() => mondayOfWeek('2026-12-06\u0000')).toThrow(RangeError);
    expect(() => weeksBetween(junk, '2026-03-01')).toThrow(RangeError);
    expect(() => weeksBetween('2026-03-01', junk)).toThrow(RangeError);
  });
});
