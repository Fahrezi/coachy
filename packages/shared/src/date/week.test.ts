import { describe, expect, it } from 'vitest';

import { mondayOfWeek, weeksBetween } from './week';

const DAY_MS = 86_400_000;

function padTwoDigits(value: number): string {
  return String(value).padStart(2, '0');
}

describe('mondayOfWeek', () => {
  it.each([
    ['2026-12-06', '2026-11-30'], // Sunday -> previous Monday (owner review date)
    ['2026-11-30', '2026-11-30'], // Monday -> itself
    ['2026-12-02', '2026-11-30'], // Wednesday
    ['2026-12-07', '2026-12-07'], // Monday
    ['2027-01-01', '2026-12-28'], // year boundary, Friday
    ['2026-01-01', '2025-12-29'], // year boundary, Thursday
    ['2028-02-29', '2028-02-28'], // leap day, Tuesday
    ['2028-03-01', '2028-02-28'], // day after leap day, Wednesday
  ])('maps %s to %s', (localDate, expected) => {
    expect(mondayOfWeek(localDate)).toBe(expected);
  });

  it('returns a Monday 0-6 days before every date in 2026', () => {
    const startMs = Date.UTC(2026, 0, 1);

    for (let index = 0; index < 365; index += 1) {
      const ms = startMs + index * DAY_MS;
      const date = new Date(ms);
      const localDate = `${date.getUTCFullYear()}-${padTwoDigits(
        date.getUTCMonth() + 1,
      )}-${padTwoDigits(date.getUTCDate())}`;

      const monday = mondayOfWeek(localDate);
      const mondayMs = Date.parse(`${monday}T00:00:00Z`);

      expect(new Date(mondayMs).getUTCDay()).toBe(1);
      const daysSinceMonday = (ms - mondayMs) / DAY_MS;
      expect(Number.isInteger(daysSinceMonday)).toBe(true);
      expect(daysSinceMonday).toBeGreaterThanOrEqual(0);
      expect(daysSinceMonday).toBeLessThanOrEqual(6);
    }
  });

  it('throws RangeError for an invalid local date', () => {
    for (const value of [
      '2026-02-29',
      '2026-13-01',
      '2026-2-3',
      '',
      'not-a-date',
      20_261_206,
      null,
    ]) {
      expect(() => mondayOfWeek(value as string)).toThrow(RangeError);
    }
  });
});

describe('weeksBetween', () => {
  it.each([
    ['2026-11-30', '2027-06-20', 28], // owner plan window, 202 days
    ['2026-11-30', '2026-11-30', 0],
    ['2026-12-06', '2026-12-12', 0], // 6-day span
    ['2026-11-30', '2026-12-07', 1], // 7-day span
    ['2026-12-06', '2026-12-19', 1], // 13-day span
    ['2026-11-30', '2026-12-14', 2], // 14-day span
    ['2026-11-30', '2027-01-04', 5], // 35-day span
    ['2026-12-06', '2026-11-30', -1], // end 6 days before start
    ['2027-06-20', '2026-11-30', -29], // reverse owner window: floor(-202 / 7)
    ['0099-12-31', '0100-01-01', 0], // years below 100 use the same UTC calendar math
  ])('counts %s -> %s as %s whole weeks', (startLocalDate, endLocalDate, expected) => {
    expect(weeksBetween(startLocalDate, endLocalDate)).toBe(expected);
  });

  it('floors a negative span', () => {
    expect(weeksBetween('2026-12-06', '2026-12-12')).toBe(0);
    expect(weeksBetween('2026-12-12', '2026-12-06')).toBe(-1);
  });

  it('throws RangeError when either date is invalid', () => {
    expect(() => weeksBetween('2026-02-30', '2026-12-06')).toThrow(RangeError);
    expect(() => weeksBetween('2026-12-06', '2026-02-30')).toThrow(RangeError);
    expect(() => weeksBetween('not-a-date', '2026-12-06')).toThrow(RangeError);
    expect(() => weeksBetween('2026-12-06', '')).toThrow(RangeError);
    expect(() => weeksBetween(null as unknown as string, '2026-12-06')).toThrow(RangeError);
  });
});
