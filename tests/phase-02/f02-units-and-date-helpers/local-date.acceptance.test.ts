/**
 * F02 — Local-date acceptance tests (REQ-F02-6, REQ-F02-7, REQ-F02-9,
 * AC-F02-6, AC-F02-7, AC-F02-9).
 *
 * Written from the feature card only. Every expected local date below is
 * derived by hand from the zone's UTC offset (or a DST transition) for that
 * instant, and the seeded sweep is cross-checked against the independent
 * `localDateOracle` in `f02-reference.ts`. Host-`TZ` independence is proved by
 * `f02-timezone-sweep.test.mjs`, which re-runs this file under other `TZ`
 * values.
 */
import { describe, expect, it } from 'vitest';

import { isValidLocalDate, toLocalDate } from '../../../packages/shared/src/date/local-date';
import {
  asText,
  localDateOracle,
  LOCAL_DATE_PATTERN,
  mulberry32,
  randomInt,
} from './f02-reference';

describe('AC-F02-6 — isValidLocalDate', () => {
  it.each([
    ['2026-12-06', 'owner review date'],
    ['2028-02-29', 'leap day (divisible by 4)'],
    ['2000-02-29', 'leap day in a 400-year year'],
    ['2026-01-31', '31-day month end'],
    ['2026-04-30', '30-day month end'],
    ['1999-12-31', 'year end'],
    ['0100-01-01', 'four-digit year 0100'],
  ])('accepts %s (%s)', (value) => {
    expect(isValidLocalDate(value)).toBe(true);
  });

  it.each([
    ['2026-02-29', 'not a leap year'],
    ['2026-02-30', 'day 30 of February'],
    ['2026-02-31', 'day 31 of February'],
    ['2026-04-31', 'day 31 of April'],
    ['2026-13-01', 'month 13'],
    ['2026-00-10', 'month 0'],
    ['2026-12-00', 'day 0'],
    ['2026-12-32', 'day 32'],
    ['2100-02-29', 'century year that is not a leap year'],
    ['1900-02-29', 'century year that is not a leap year'],
    ['2026-2-3', 'unpadded month and day'],
    ['2026-12-6', 'unpadded day'],
    ['26-12-06', 'two-digit year'],
    ['2026-12-06T00:00:00Z', 'ISO instant'],
    ['2026-12-06 ', 'trailing space'],
    [' 2026-12-06', 'leading space'],
    ['', 'empty string'],
    ['   ', 'whitespace only'],
    ['not-a-date', 'letters'],
    ['2026/12/06', 'slash separators'],
    ['2026-12', 'month precision'],
    ['20261206', 'no separators'],
    ['2026-12-06\n', 'trailing newline'],
    ['2026-12-06-01', 'extra field'],
  ])('rejects %j (%s)', (value) => {
    expect(isValidLocalDate(value)).toBe(false);
  });

  it('rejects non-string input without throwing', () => {
    const inputs: unknown[] = [
      undefined,
      null,
      20261206,
      Number.NaN,
      true,
      {},
      [],
      ['2026-12-06'],
      20261206n,
      new Date('2026-12-06T00:00:00Z'),
    ];
    for (const input of inputs) {
      expect(() => isValidLocalDate(asText(input))).not.toThrow();
      expect(isValidLocalDate(asText(input))).toBe(false);
    }
  });
});

describe('AC-F02-7 — toLocalDate maps a UTC instant to the local calendar date', () => {
  it.each([
    // UTC
    ['2026-12-06T00:00:00Z', 'UTC', '2026-12-06', 'UTC midnight'],
    ['2026-12-06T23:59:59Z', 'UTC', '2026-12-06', 'UTC end of day'],
    ['2026-12-07T00:00:00Z', 'UTC', '2026-12-07', 'UTC next midnight'],
    // Asia/Jakarta (UTC+7, the owner's timezone)
    ['2026-12-06T05:30:00Z', 'Asia/Jakarta', '2026-12-06', 'midday in Jakarta'],
    ['2026-12-05T16:59:59Z', 'Asia/Jakarta', '2026-12-05', 'one second before local midnight'],
    ['2026-12-05T17:00:00Z', 'Asia/Jakarta', '2026-12-06', 'local midnight'],
    ['2026-12-05T16:59:59.999Z', 'Asia/Jakarta', '2026-12-05', 'fractional second before midnight'],
    // Pacific/Kiritimati (UTC+14, the extreme east)
    [
      '2026-12-05T09:59:59Z',
      'Pacific/Kiritimati',
      '2026-12-05',
      'one second before UTC+14 midnight',
    ],
    ['2026-12-05T10:00:00Z', 'Pacific/Kiritimati', '2026-12-06', 'UTC+14 midnight'],
    // Etc/GMT+12 (UTC-12, the extreme west)
    ['2026-12-06T11:59:59Z', 'Etc/GMT+12', '2026-12-05', 'one second before UTC-12 midnight'],
    ['2026-12-06T12:00:00Z', 'Etc/GMT+12', '2026-12-06', 'UTC-12 midnight'],
    // America/New_York — DST starts 2026-03-08 02:00 local (07:00Z), EST (UTC-5) before
    ['2026-03-08T04:59:59Z', 'America/New_York', '2026-03-07', 'EST end of day before DST start'],
    ['2026-03-08T05:00:00Z', 'America/New_York', '2026-03-08', 'EST midnight before DST start'],
    ['2026-03-09T03:59:59Z', 'America/New_York', '2026-03-08', 'EDT (UTC-4) end of 2026-03-08'],
    ['2026-03-09T04:00:00Z', 'America/New_York', '2026-03-09', 'EDT midnight'],
    // America/New_York — DST ends 2026-11-01 02:00 local (06:00Z), EST (UTC-5) after
    ['2026-11-01T04:00:00Z', 'America/New_York', '2026-11-01', 'EDT midnight before DST end'],
    ['2026-11-02T04:59:59Z', 'America/New_York', '2026-11-01', 'EST (UTC-5) end of 2026-11-01'],
    ['2026-11-02T05:00:00Z', 'America/New_York', '2026-11-02', 'EST midnight'],
    // America/New_York — December, standard time (UTC-5)
    ['2026-12-06T04:59:59Z', 'America/New_York', '2026-12-05', 'EST end of day'],
    ['2026-12-06T05:00:00Z', 'America/New_York', '2026-12-06', 'EST midnight'],
    // Half-hour and 45-minute offsets
    ['2026-12-05T18:29:59Z', 'Asia/Kolkata', '2026-12-05', 'UTC+5:30 before local midnight'],
    ['2026-12-05T18:30:00Z', 'Asia/Kolkata', '2026-12-06', 'UTC+5:30 local midnight'],
    ['2026-12-05T18:14:59Z', 'Asia/Kathmandu', '2026-12-05', 'UTC+5:45 before local midnight'],
    ['2026-12-05T18:15:00Z', 'Asia/Kathmandu', '2026-12-06', 'UTC+5:45 local midnight'],
    // Leap day
    ['2028-02-29T12:00:00Z', 'UTC', '2028-02-29', 'leap day'],
    ['2028-02-29T23:30:00Z', 'Asia/Jakarta', '2028-03-01', 'leap day rolls into March in UTC+7'],
  ])('toLocalDate(%s, %s) === %s (%s)', (instant, timeZone, expected) => {
    expect(toLocalDate(instant, timeZone)).toBe(expected);
  });

  it('accepts a Date object and agrees with the string form', () => {
    const instant = new Date('2026-12-05T17:00:00.000Z');
    expect(toLocalDate(instant, 'Asia/Jakarta')).toBe('2026-12-06');
    expect(toLocalDate(instant, 'UTC')).toBe('2026-12-05');
    expect(toLocalDate(new Date(Date.UTC(2026, 11, 6, 5, 30, 0)), 'UTC')).toBe('2026-12-06');
  });

  it('agrees with the independent oracle across zones and a seeded instant sweep', () => {
    const zones = [
      'UTC',
      'Asia/Jakarta',
      'America/New_York',
      'America/Los_Angeles',
      'Pacific/Kiritimati',
      'Etc/GMT+12',
      'Asia/Kolkata',
      'Europe/Berlin',
      'Australia/Lord_Howe',
      'Pacific/Auckland',
    ];
    const next = mulberry32(20261206);
    const startMs = Date.UTC(2024, 0, 1);
    const spanMs = Date.UTC(2031, 0, 1) - startMs;
    for (let index = 0; index < 600; index += 1) {
      const instant = new Date(startMs + randomInt(next, 0, spanMs)).toISOString();
      for (const zone of zones) {
        const actual = toLocalDate(instant, zone);
        expect(actual, `${instant} @ ${zone}`).toBe(localDateOracle(instant, zone));
        expect(actual, `${instant} @ ${zone}`).toMatch(LOCAL_DATE_PATTERN);
      }
    }
  });

  it('always returns a valid local date for a valid instant', () => {
    const next = mulberry32(777);
    for (let index = 0; index < 500; index += 1) {
      const ms = Date.UTC(2026, 0, 1) + randomInt(next, 0, 365 * 86_400_000);
      const iso = new Date(ms).toISOString();
      for (const zone of ['UTC', 'Asia/Jakarta', 'Pacific/Kiritimati', 'Etc/GMT+12']) {
        const actual = toLocalDate(iso, zone);
        expect(isValidLocalDate(actual), `${iso} @ ${zone} -> ${actual}`).toBe(true);
      }
    }
  });
});

describe('AC-F02-9 — toLocalDate throws RangeError instead of guessing', () => {
  it.each([
    ['2026-12-06', 'date-only string'],
    ['2026-12-06T05:30:00', 'zone-less instant'],
    ['2026-12-06 05:30:00Z', 'space separator'],
    ['2026-02-30T00:00:00Z', 'impossible calendar date'],
    ['2026-12-06T25:00:00Z', 'hour 25'],
    ['2026-12-06T05:60:00Z', 'minute 60'],
    ['2026-13-01T00:00:00Z', 'month 13'],
    ['2026-12-06T05:30:00z', 'lowercase z'],
    ['', 'empty string'],
    ['not-an-instant', 'letters'],
    [new Date(Number.NaN), 'Invalid Date object'],
  ])('throws RangeError for %s (%s)', (instant) => {
    expect(() => toLocalDate(instant as string | Date, 'UTC')).toThrow(RangeError);
  });

  it('throws RangeError for a non-string, non-Date instant', () => {
    const inputs: unknown[] = [undefined, null, 0, {}, []];
    for (const input of inputs) {
      expect(() => toLocalDate(input as string, 'UTC')).toThrow(RangeError);
    }
  });

  it.each([
    ['Mars/Olympus', 'unknown zone'],
    ['', 'empty zone'],
    ['   ', 'whitespace zone'],
    [' Asia/Jakarta', 'leading space'],
    ['Asia/Jakarta ', 'trailing space'],
    ['UTC+14', 'offset label, not an IANA zone'],
    ['GMT+7', 'offset label, not an IANA zone'],
  ])('throws RangeError for timeZone %j (%s)', (timeZone) => {
    expect(() => toLocalDate('2026-12-06T05:30:00Z', timeZone)).toThrow(RangeError);
  });

  it('throws RangeError for a non-string timezone', () => {
    const inputs: unknown[] = [undefined, null, 7, {}, ['UTC']];
    for (const input of inputs) {
      expect(() => toLocalDate('2026-12-06T05:30:00Z', input as string)).toThrow(RangeError);
    }
  });

  it('throws RangeError for oversized junk instead of parsing it', () => {
    const junk = '9'.repeat(1_000_000);
    expect(() => toLocalDate(junk, 'UTC')).toThrow(RangeError);
    expect(() => toLocalDate('2026-12-06T05:30:00Z', junk)).toThrow(RangeError);
    expect(() => toLocalDate('2026-12-06T05:30:00Z\u0000', 'UTC')).toThrow(RangeError);
  });
});

describe('AC-F02-6 — oversized or control-character local dates are rejected', () => {
  it('isValidLocalDate returns false without throwing', () => {
    const vectors = [
      '2026-12-06\u0000',
      '2026-12-06'.padEnd(1_000_000, '0'),
      '9'.repeat(1_000_000),
      '\u001b[31m2026-12-06',
    ];
    for (const input of vectors) {
      expect(() => isValidLocalDate(input)).not.toThrow();
      expect(isValidLocalDate(input), `input length ${input.length}`).toBe(false);
    }
  });
});
