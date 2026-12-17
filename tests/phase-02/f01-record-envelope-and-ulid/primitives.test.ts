/**
 * F01 — Primitives acceptance tests (REQ-F01-5 .. REQ-F01-8, AC-F01-5..7).
 *
 * Written from the feature card only. Deterministic: fixed vectors plus a
 * seeded property loop over synthetic instants built with `Date.UTC` (a pure
 * calendar function, never a clock read).
 */
import { describe, expect, it } from 'vitest';

import {
  hhmmSchema,
  isoDateTimeSchema,
  localDateSchema,
  weekdaySchema,
} from '../../../packages/shared/src/primitives';

import { mulberry32 } from './helpers';

const NON_STRINGS: unknown[] = [42, 0, null, undefined, {}, [], true, ['2026-12-06'], 10n];

describe('AC-F01-5 — isoDateTimeSchema accepts UTC ISO-8601 instants ending in Z', () => {
  const accepted = [
    '2026-12-06T05:30:00.000Z',
    '2026-12-06T05:30:00Z',
    '2026-12-06T05:30:00.1Z',
    '2026-12-06T05:30:00.12Z',
    '2026-12-06T05:30:00.123456Z',
    '1970-01-01T00:00:00.000Z',
    '2028-02-29T23:59:59.999Z',
    '2026-01-01T00:00:00.000Z',
    '2026-12-31T23:59:59.999Z',
  ];

  it.each(accepted)('accepts %s', (value) => {
    const parsed = isoDateTimeSchema.safeParse(value);
    expect(parsed.success, value).toBe(true);
    expect(parsed.data).toBe(value);
  });

  it('accepts 500 seeded real instants rendered as UTC ISO-8601', () => {
    const next = mulberry32(5150);
    for (let index = 0; index < 500; index += 1) {
      const ms =
        Date.UTC(2000, 0, 1) + Math.floor(next() * (Date.UTC(2099, 11, 31) - Date.UTC(2000, 0, 1)));
      const instant = new Date(ms).toISOString();
      expect(instant.endsWith('Z')).toBe(true);
      expect(isoDateTimeSchema.safeParse(instant).success, instant).toBe(true);
    }
  });
});

describe('AC-F01-5 — isoDateTimeSchema rejection vectors', () => {
  const rejected: Array<[string, string]> = [
    ['local offset +07:00', '2026-12-06T05:30:00+07:00'],
    ['local offset -05:00', '2026-12-06T05:30:00-05:00'],
    ['offset with milliseconds', '2026-12-06T05:30:00.000+07:00'],
    ['date only', '2026-12-06'],
    ['no Z suffix', '2026-12-06T05:30:00'],
    ['space separator', '2026-12-06 05:30:00Z'],
    ['not-a-date', 'not-a-date'],
    ['month 13', '2026-13-01T00:00:00Z'],
    ['day 30 in February', '2026-02-30T00:00:00Z'],
    ['February 29 in a non-leap year', '2026-02-29T00:00:00Z'],
    ['hour 24', '2026-12-06T24:00:00Z'],
    ['minute 60', '2026-12-06T05:60:00Z'],
    ['second 60', '2026-12-06T05:30:60Z'],
    ['trailing dot', '2026-12-06T05:30:00.Z'],
    ['lowercase z', '2026-12-06T05:30:00z'],
    ['trailing text', '2026-12-06T05:30:00Zx'],
    ['leading space', ' 2026-12-06T05:30:00Z'],
    ['trailing newline', '2026-12-06T05:30:00Z\n'],
    ['empty', ''],
  ];

  it.each(rejected)('rejects %s', (_label, value) => {
    expect(isoDateTimeSchema.safeParse(value).success, value).toBe(false);
  });

  it('rejects every non-string input', () => {
    for (const value of NON_STRINGS) {
      expect(isoDateTimeSchema.safeParse(value).success, String(value)).toBe(false);
    }
  });
});

describe('AC-F01-6 — localDateSchema: exact YYYY-MM-DD and a real calendar date', () => {
  const accepted = [
    '2026-12-06',
    '2028-02-29',
    '2000-02-29',
    '2026-01-01',
    '2026-12-31',
    '1970-01-01',
    '2026-04-30',
    '2026-07-31',
  ];

  it.each(accepted)('accepts %s', (value) => {
    const parsed = localDateSchema.safeParse(value);
    expect(parsed.success, value).toBe(true);
    expect(parsed.data).toBe(value);
  });

  const rejected: Array<[string, string]> = [
    ['February 30', '2026-02-30'],
    ['February 29 in a non-leap year', '2026-02-29'],
    ['February 29 in a century non-leap year', '2100-02-29'],
    ['month 13', '2026-13-01'],
    ['month 00', '2026-00-10'],
    ['day 00', '2026-12-00'],
    ['day 32', '2026-12-32'],
    ['April 31', '2026-04-31'],
    ['unpadded month/day', '2026-2-3'],
    ['unpadded month only', '2026-2-06'],
    ['unpadded day only', '2026-12-6'],
    ['ISO instant', '2026-12-06T00:00:00Z'],
    ['trailing space', '2026-12-06 '],
    ['leading space', ' 2026-12-06'],
    ['slashes', '2026/12/06'],
    ['compact', '20261206'],
    ['empty', ''],
  ];

  it.each(rejected)('rejects %s', (_label, value) => {
    expect(localDateSchema.safeParse(value).success, value).toBe(false);
  });

  it('rejects every non-string input', () => {
    for (const value of NON_STRINGS) {
      expect(localDateSchema.safeParse(value).success, String(value)).toBe(false);
    }
  });

  it('accepts 400 seeded real calendar dates and rejects every Feb 29 of a non-leap year', () => {
    const next = mulberry32(24680);
    for (let index = 0; index < 400; index += 1) {
      const year = 2000 + Math.floor(next() * 100);
      const month = 1 + Math.floor(next() * 12);
      const day = 1 + Math.floor(next() * 31);
      const candidate = `${String(year)}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const real = new Date(Date.UTC(year, month - 1, day));
      const isReal =
        real.getUTCFullYear() === year &&
        real.getUTCMonth() === month - 1 &&
        real.getUTCDate() === day;
      expect(localDateSchema.safeParse(candidate).success, candidate).toBe(isReal);
    }

    for (const year of [2001, 2026, 2100, 2200]) {
      expect(localDateSchema.safeParse(`${year}-02-29`).success, `${year}-02-29`).toBe(false);
    }
    for (const year of [2000, 2024, 2028, 2040]) {
      expect(localDateSchema.safeParse(`${year}-02-29`).success, `${year}-02-29`).toBe(true);
    }
  });
});

describe('AC-F01-7 — weekdaySchema', () => {
  const WEEKDAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

  it.each(WEEKDAYS)('accepts %s', (value) => {
    const parsed = weekdaySchema.safeParse(value);
    expect(parsed.success, value).toBe(true);
    expect(parsed.data).toBe(value);
  });

  it('exposes exactly the seven lowercase three-letter ids in order', () => {
    expect(weekdaySchema.options).toEqual(WEEKDAYS);
  });

  const rejected: Array<[string, string]> = [
    ['capitalised', 'Mon'],
    ['uppercase', 'MON'],
    ['full name', 'monday'],
    ['two letters', 'mo'],
    ['four letters', 'mon.'],
    ['trailing space', 'mon '],
    ['leading space', ' mon'],
    ['empty', ''],
    ['numeric', '1'],
  ];

  it.each(rejected)('rejects %s', (_label, value) => {
    expect(weekdaySchema.safeParse(value).success, value).toBe(false);
  });

  it('rejects every non-string input', () => {
    for (const value of NON_STRINGS) {
      expect(weekdaySchema.safeParse(value).success, String(value)).toBe(false);
    }
  });
});

describe('AC-F01-7 — hhmmSchema', () => {
  const accepted = ['00:00', '05:30', '18:00', '23:59', '09:05', '12:34', '20:00', '00:59'];

  it.each(accepted)('accepts %s', (value) => {
    const parsed = hhmmSchema.safeParse(value);
    expect(parsed.success, value).toBe(true);
    expect(parsed.data).toBe(value);
  });

  it('accepts every minute of every hour (1,440 cases)', () => {
    for (let hour = 0; hour < 24; hour += 1) {
      for (let minute = 0; minute < 60; minute += 1) {
        const value = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
        expect(hhmmSchema.safeParse(value).success, value).toBe(true);
      }
    }
  });

  const rejected: Array<[string, string]> = [
    ['24:00', '24:00'],
    ['25:00', '25:00'],
    ['unpadded hour', '7:30'],
    ['minute 60', '07:60'],
    ['minute 99', '07:99'],
    ['compact digits', '0730'],
    ['seconds', '07:30:00'],
    ['hour 23 minute 60', '23:60'],
    ['negative', '-1:00'],
    ['letters', 'ab:cd'],
    ['single digit minute', '07:5'],
    ['dot separator', '07.30'],
    ['trailing space', '07:30 '],
    ['leading space', ' 07:30'],
    ['empty', ''],
  ];

  it.each(rejected)('rejects %s', (_label, value) => {
    expect(hhmmSchema.safeParse(value).success, value).toBe(false);
  });

  it('rejects every non-string input', () => {
    for (const value of NON_STRINGS) {
      expect(hhmmSchema.safeParse(value).success, String(value)).toBe(false);
    }
  });
});
