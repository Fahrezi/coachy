/**
 * Timezone-safe local calendar dates (F02).
 *
 * A local date is a calendar day `YYYY-MM-DD` in an explicit IANA timezone. Conversion uses
 * `Intl.DateTimeFormat` with the timezone passed in, so the host timezone (`TZ`) never affects
 * the result. Nothing here reads the clock or performs I/O.
 */

const LOCAL_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const UTC_INSTANT_PATTERN = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,9}))?Z$/;

const INSTANT_MESSAGE =
  'Expected a UTC ISO-8601 instant ending in Z, for example 2026-12-06T05:30:00.000Z';

/** True only for a `YYYY-MM-DD` string that names a real calendar date. Non-strings are false. */
export function isValidLocalDate(value: string): boolean {
  if (typeof value !== 'string') {
    return false;
  }

  const match = LOCAL_DATE_PATTERN.exec(value);
  if (match === null) {
    return false;
  }

  return isRealCalendarDate(Number(match[1]), Number(match[2]), Number(match[3]));
}

/**
 * The calendar date `YYYY-MM-DD` of `instant` in the given IANA `timeZone`.
 *
 * `instant` is a stored UTC ISO-8601 `Z` instant or a `Date`. The conversion uses
 * `Intl.DateTimeFormat` with the explicit timezone, so the process `TZ` never changes the answer.
 *
 * @throws {RangeError} for an invalid instant or an unknown timezone.
 */
export function toLocalDate(instant: string | Date, timeZone: string): string {
  const instantMs = toInstantMs(instant);
  const formatter = createDateFormatter(timeZone);
  const parts = formatter.formatToParts(new Date(instantMs));

  const year = findPart(parts, 'year');
  const month = findPart(parts, 'month');
  const day = findPart(parts, 'day');

  return `${year.padStart(4, '0')}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
}

function toInstantMs(instant: string | Date): number {
  if (instant instanceof Date) {
    const ms = instant.getTime();
    if (!Number.isFinite(ms)) {
      throw new RangeError('Expected a valid Date instant');
    }
    return ms;
  }

  if (typeof instant !== 'string') {
    throw new RangeError(INSTANT_MESSAGE);
  }

  const match = UTC_INSTANT_PATTERN.exec(instant);
  if (match === null) {
    throw new RangeError(INSTANT_MESSAGE);
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const second = Number(match[6]);

  if (!isRealCalendarDate(year, month, day) || hour > 23 || minute > 59 || second > 59) {
    throw new RangeError(INSTANT_MESSAGE);
  }

  // The pattern already requires a `Z` suffix, so parsing is UTC-only and host-TZ independent.
  const ms = Date.parse(instant);
  if (!Number.isFinite(ms)) {
    throw new RangeError(INSTANT_MESSAGE);
  }
  return ms;
}

function createDateFormatter(timeZone: string): Intl.DateTimeFormat {
  if (typeof timeZone !== 'string' || timeZone.trim() === '') {
    throw new RangeError('Expected an IANA timezone name, for example Asia/Jakarta');
  }

  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone,
      calendar: 'gregory',
      numberingSystem: 'latn',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
  } catch {
    throw new RangeError(`Unknown IANA timezone: ${timeZone}`);
  }
}

function findPart(parts: Intl.DateTimeFormatPart[], type: 'year' | 'month' | 'day'): string {
  const part = parts.find((candidate) => candidate.type === type);
  if (part === undefined) {
    throw new RangeError(`The date formatter did not produce a ${type} part`);
  }
  return part.value;
}

function isRealCalendarDate(year: number, month: number, day: number): boolean {
  if (month < 1 || month > 12) {
    return false;
  }

  if (day < 1) {
    return false;
  }

  return day <= daysInMonth(year, month);
}

function daysInMonth(year: number, month: number): number {
  if (month === 2) {
    return isLeapYear(year) ? 29 : 28;
  }

  return month === 4 || month === 6 || month === 9 || month === 11 ? 30 : 31;
}

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}
