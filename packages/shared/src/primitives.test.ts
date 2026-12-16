import { describe, expect, it } from 'vitest';

import {
  hhmmSchema,
  isoDateTimeSchema,
  localDateSchema,
  weekdaySchema,
  type Weekday,
} from './primitives';

const NON_STRINGS: unknown[] = [42, null, undefined, {}, [], true];

describe('isoDateTimeSchema', () => {
  it.each([
    '2026-12-06T05:30:00.000Z',
    '2026-12-06T05:30:00Z',
    '2026-12-06T05:30:00.1Z',
    '2026-12-06T05:30:00.123456Z',
    '2028-02-29T23:59:59Z',
    '1970-01-01T00:00:00.000Z',
    '2000-02-29T00:00:00Z',
  ])('accepts the UTC instant %s', (value) => {
    expect(isoDateTimeSchema.safeParse(value).success).toBe(true);
  });

  it.each([
    '2026-12-06T05:30:00+07:00', // local offset, not UTC
    '2026-12-06T05:30:00-05:00',
    '2026-12-06',
    '2026-12-06T05:30:00',
    '2026-12-06 05:30:00Z',
    'not-a-date',
    '2026-13-01T00:00:00Z',
    '2026-02-30T00:00:00Z',
    '2026-12-06T24:00:00Z',
    '2026-12-06T05:60:00Z',
    '2026-12-06T05:30:60Z',
    '2026-12-06T05:30:00.Z',
    '',
  ])('rejects %j', (value) => {
    expect(isoDateTimeSchema.safeParse(value).success).toBe(false);
  });

  it('rejects every non-string value', () => {
    for (const value of NON_STRINGS) {
      expect(isoDateTimeSchema.safeParse(value).success).toBe(false);
    }
  });

  it('reports a readable message on failure', () => {
    const result = isoDateTimeSchema.safeParse('not-a-date');
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message.length ?? 0).toBeGreaterThan(0);
    }
  });
});

describe('localDateSchema', () => {
  it.each(['2026-12-06', '2028-02-29', '2000-02-29', '2026-01-31', '1999-12-31'])(
    'accepts the calendar date %s',
    (value) => {
      expect(localDateSchema.safeParse(value).success).toBe(true);
    },
  );

  it.each([
    '2026-02-30',
    '2026-02-29', // 2026 is not a leap year
    '2100-02-29', // century that is not a leap year
    '2026-13-01',
    '2026-00-10',
    '2026-12-00',
    '2026-12-32',
    '2026-2-3',
    '26-12-06',
    '2026-12-06T00:00:00Z',
    ' 2026-12-06',
    '2026-12-06 ',
    '',
  ])('rejects %j', (value) => {
    expect(localDateSchema.safeParse(value).success).toBe(false);
  });

  it('rejects every non-string value', () => {
    for (const value of NON_STRINGS) {
      expect(localDateSchema.safeParse(value).success).toBe(false);
    }
  });
});

describe('weekdaySchema', () => {
  const WEEKDAYS: Weekday[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

  it('accepts exactly the seven lowercase ids', () => {
    for (const day of WEEKDAYS) {
      expect(weekdaySchema.safeParse(day).success).toBe(true);
    }
    expect(weekdaySchema.options).toEqual(WEEKDAYS);
  });

  it.each(['Mon', 'MON', 'monday', 'mo', 'mon ', ' mon', '', 'sunday'])('rejects %j', (value) => {
    expect(weekdaySchema.safeParse(value).success).toBe(false);
  });

  it('rejects every non-string value', () => {
    for (const value of NON_STRINGS) {
      expect(weekdaySchema.safeParse(value).success).toBe(false);
    }
  });
});

describe('hhmmSchema', () => {
  it.each(['00:00', '05:30', '09:05', '12:00', '18:00', '23:59'])('accepts %s', (value) => {
    expect(hhmmSchema.safeParse(value).success).toBe(true);
  });

  it.each(['24:00', '7:30', '07:60', '0730', '07:30:00', '23:60', '-1:00', '07:30 ', '', 'ab:cd'])(
    'rejects %j',
    (value) => {
      expect(hhmmSchema.safeParse(value).success).toBe(false);
    },
  );

  it('rejects every non-string value', () => {
    for (const value of NON_STRINGS) {
      expect(hhmmSchema.safeParse(value).success).toBe(false);
    }
  });
});
