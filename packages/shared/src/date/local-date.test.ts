import { describe, expect, it } from 'vitest';

import { isValidLocalDate, toLocalDate } from './local-date';

const VALID_LOCAL_DATES = [
  '2026-12-06',
  '2028-02-29',
  '2000-02-29',
  '2026-01-31',
  '2026-12-31',
  '0100-01-01',
];

const INVALID_LOCAL_DATE_VALUES: unknown[] = [
  '2026-02-29', // 2026 is not a leap year
  '2100-02-29', // century that is not a leap year
  '2026-02-30',
  '2026-04-31',
  '2026-13-01',
  '2026-00-10',
  '2026-12-00',
  '2026-2-3',
  '2026-12-6',
  '26-12-06',
  '2026-12-06T00:00:00Z',
  '2026-12-06 ',
  ' 2026-12-06',
  '',
  'not-a-date',
  20_261_206,
  null,
  undefined,
  {},
  [],
  true,
];

describe('isValidLocalDate', () => {
  it.each(VALID_LOCAL_DATES)('accepts %s', (value) => {
    expect(isValidLocalDate(value)).toBe(true);
  });

  it.each(INVALID_LOCAL_DATE_VALUES)('rejects %j', (value) => {
    expect(isValidLocalDate(value as string)).toBe(false);
  });

  it('rejects bigint input', () => {
    expect(isValidLocalDate(7n as unknown as string)).toBe(false);
  });
});

describe('toLocalDate', () => {
  it.each([
    ['2026-12-06T20:00:00Z', 'UTC', '2026-12-06'],
    ['2026-12-06T00:00:00.000Z', 'UTC', '2026-12-06'],
    ['2026-12-31T23:59:59.999Z', 'UTC', '2026-12-31'],
    // Asia/Jakarta is UTC+7 with no DST.
    ['2026-12-06T16:59:59Z', 'Asia/Jakarta', '2026-12-06'],
    ['2026-12-06T17:00:00Z', 'Asia/Jakarta', '2026-12-07'],
    ['2026-12-06T20:00:00Z', 'Asia/Jakarta', '2026-12-07'],
    // America/New_York: DST starts 2026-03-08 and ends 2026-11-01.
    ['2026-03-08T04:59:00Z', 'America/New_York', '2026-03-07'],
    ['2026-03-08T05:00:00Z', 'America/New_York', '2026-03-08'],
    ['2026-03-09T03:59:00Z', 'America/New_York', '2026-03-08'],
    ['2026-11-01T03:59:00Z', 'America/New_York', '2026-10-31'],
    ['2026-11-01T04:00:00Z', 'America/New_York', '2026-11-01'],
    ['2026-12-06T04:59:00Z', 'America/New_York', '2026-12-05'],
    ['2026-12-06T05:00:00Z', 'America/New_York', '2026-12-06'],
    // Pacific/Kiritimati is UTC+14.
    ['2026-12-06T09:59:59Z', 'Pacific/Kiritimati', '2026-12-06'],
    ['2026-12-06T10:00:00Z', 'Pacific/Kiritimati', '2026-12-07'],
    // Etc/GMT+12 is UTC-12 (the POSIX sign is inverted).
    ['2026-12-06T11:59:59Z', 'Etc/GMT+12', '2026-12-05'],
    ['2026-12-06T12:00:00Z', 'Etc/GMT+12', '2026-12-06'],
  ])('maps %s in %s to %s', (instant, timeZone, expected) => {
    expect(toLocalDate(instant, timeZone)).toBe(expected);
  });

  it('accepts a Date instant', () => {
    expect(toLocalDate(new Date('2026-12-06T20:00:00Z'), 'Asia/Jakarta')).toBe('2026-12-07');
    expect(toLocalDate(new Date('2026-12-06T20:00:00Z'), 'UTC')).toBe('2026-12-06');
  });

  it('uses the requested timezone rather than a fixed UTC answer', () => {
    const instant = '2026-12-06T20:00:00Z';
    expect(toLocalDate(instant, 'Asia/Jakarta')).not.toBe(toLocalDate(instant, 'UTC'));
    expect(toLocalDate(instant, 'Pacific/Kiritimati')).not.toBe(toLocalDate(instant, 'Etc/GMT+12'));
  });

  it('accepts fractional seconds within the stored UTC instant format', () => {
    expect(toLocalDate('2026-12-06T16:59:59.999999999Z', 'Asia/Jakarta')).toBe('2026-12-06');
  });

  it('throws RangeError for an invalid instant', () => {
    const invalidInstants: unknown[] = [
      '',
      'not-an-instant',
      '2026-12-06',
      '2026-12-06T20:00:00',
      '2026-12-06 20:00:00Z',
      '2026-13-01T00:00:00Z',
      '2026-02-30T00:00:00Z',
      '2026-02-29T00:00:00Z',
      '2026-12-06T24:00:00Z',
      '2026-12-06T00:60:00Z',
      '2026-12-06T00:00:60Z',
      '2026-12-06T20:00:00+07:00', // stored instants are UTC `Z` only
      '2026-12-06T20:00:00z',
      new Date(Number.NaN),
      42,
      null,
      undefined,
      {},
    ];

    for (const instant of invalidInstants) {
      expect(() => toLocalDate(instant as string, 'UTC')).toThrow(RangeError);
    }
  });

  it('throws RangeError for an unknown, empty or non-string timezone', () => {
    const instant = '2026-12-06T20:00:00Z';

    for (const timeZone of ['Not/AZone', 'Europe/Atlantis', '', '   ', 'Asia/Jakarta ']) {
      expect(() => toLocalDate(instant, timeZone)).toThrow(RangeError);
    }

    for (const timeZone of [42, null, undefined, {}]) {
      expect(() => toLocalDate(instant, timeZone as unknown as string)).toThrow(RangeError);
    }
  });
});
