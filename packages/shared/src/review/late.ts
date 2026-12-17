/**
 * The late-review clock (Review §1.4, §4, F08; DR-19).
 *
 * A review is late after more than `REVIEW_CONFIG.lateAfterHours` hours past the end of the
 * session it reviews. Both helpers are pure: the instants are arguments, the clock is never
 * read, and neither helper writes anything.
 */

import { REVIEW_CONFIG } from './config';
import type { ReviewConfig } from './config';

const MS_PER_HOUR = 3_600_000;
const ROUNDING_FACTOR = 100;

/**
 * A UTC ISO-8601 instant with an explicit designator: either `Z`, or a numeric offset such as
 * `+07:00`. Both forms name one unambiguous instant, so parsing them never depends on the host
 * timezone. A naive timestamp (no designator) is rejected instead of being read as local time.
 *
 * Capture groups: 1 year, 2 month, 3 day, 4 hour, 5 minute, 6 second (optional),
 * 7 designator.
 */
const ISO_INSTANT_PATTERN =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d{1,9})?)?(Z|[+-]\d{2}:\d{2})$/;

const INVALID_INSTANT_MESSAGE =
  'Expected a UTC ISO-8601 instant (for example 2026-12-06T05:30:00Z) or a Date';

/** The echoed value is truncated so a huge malformed string cannot yield a huge message. */
const MAX_ECHOED_LENGTH = 64;

/**
 * Bounds of a real Gregorian date and a real time of day (REQ-F08-3, DR-30 B). V8 rolls an
 * impossible component over to a *different* instant (`2026-02-30` becomes March 2) while other
 * engines return `NaN`, so the written components are checked before the instant is trusted.
 */
const FIRST_MONTH = 1;
const LAST_MONTH = 12;
const FIRST_DAY = 1;
const LAST_HOUR = 23;
const LAST_MINUTE = 59;
const LAST_SECOND = 59;
const FEBRUARY = 2;
const FEBRUARY_DAYS = 28;
const FEBRUARY_LEAP_DAYS = 29;
/** April, June, September and November have 30 days; every other month has 31. */
const SHORT_MONTHS: readonly number[] = [4, 6, 9, 11];
const SHORT_MONTH_DAYS = 30;
const LONG_MONTH_DAYS = 31;
const LEAP_YEAR_CYCLE = 4;
const CENTURY_CYCLE = 100;
const GREGORIAN_CYCLE = 400;

/** The date and time-of-day components exactly as written in the instant string. */
interface WrittenComponents {
  readonly year: number;
  readonly month: number;
  readonly day: number;
  readonly hour: number;
  readonly minute: number;
  readonly second: number;
}

/**
 * Hours between the end of the session and the review, rounded to two decimal places and
 * clamped at `0` when the review is not after the session end (so a review written before the
 * session end is never "late"). `Date.now()` is never used.
 *
 * @param sessionEnd when the reviewed session ended: a `Date` or a UTC ISO-8601 instant string.
 * @param reviewedAt when the review was written: a `Date` or a UTC ISO-8601 instant string.
 * @throws {RangeError} when either instant is not a valid, unambiguous instant.
 */
export function computeLateByHours(sessionEnd: string | Date, reviewedAt: string | Date): number {
  const sessionEndMs = toInstantMs(sessionEnd, 'sessionEnd');
  const reviewedAtMs = toInstantMs(reviewedAt, 'reviewedAt');

  if (reviewedAtMs <= sessionEndMs) {
    return 0;
  }

  const hours = (reviewedAtMs - sessionEndMs) / MS_PER_HOUR;
  return Math.round(hours * ROUNDING_FACTOR) / ROUNDING_FACTOR;
}

/**
 * Whether a review is late: strictly more than `config.lateAfterHours` (exactly 12 hours is not
 * late). A negative or `NaN` hour count is never late and never throws.
 */
export function isLateReview(lateByHours: number, config: ReviewConfig = REVIEW_CONFIG): boolean {
  return lateByHours > config.lateAfterHours;
}

function toInstantMs(value: string | Date, name: string): number {
  let ms: number;

  if (typeof value === 'string') {
    ms = parseUtcInstantMs(value, name);
  } else if (value instanceof Date) {
    ms = value.getTime();
  } else {
    // Typed callers pass string | Date; anything else is an invalid instant, not a crash.
    throw new RangeError(`${name}: ${INVALID_INSTANT_MESSAGE}, received ${JSON.stringify(value)}`);
  }

  if (!Number.isFinite(ms)) {
    throw new RangeError(`${name}: ${INVALID_INSTANT_MESSAGE}, received an invalid instant`);
  }

  return ms;
}

function parseUtcInstantMs(value: string, name: string): number {
  const match = ISO_INSTANT_PATTERN.exec(value);

  if (match === null) {
    throw invalidInstant(name, value);
  }

  // The optional group is `undefined` at runtime when the seconds are omitted; annotating it
  // keeps the `=== undefined` check type-safe under `strict`.
  const secondText: string | undefined = match[6];

  const components: WrittenComponents = {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
    hour: Number(match[4]),
    minute: Number(match[5]),
    second: secondText === undefined ? 0 : Number(secondText),
  };

  if (!isRealCalendarInstant(components) || !isRealUtcOffset(match[7])) {
    throw invalidInstant(name, value);
  }

  return Date.parse(value);
}

/**
 * Whether the written components name a day that exists in the Gregorian calendar and a time of
 * day that exists: month 1-12, day `1..daysInMonth(year, month)` with the leap-year rule,
 * hour <= 23, minute <= 59, second <= 59.
 */
function isRealCalendarInstant(components: WrittenComponents): boolean {
  return (
    components.month >= FIRST_MONTH &&
    components.month <= LAST_MONTH &&
    components.day >= FIRST_DAY &&
    components.day <= daysInMonth(components.year, components.month) &&
    components.hour <= LAST_HOUR &&
    components.minute <= LAST_MINUTE &&
    components.second <= LAST_SECOND
  );
}

/** Days in `month` of `year`: 28, 29 in a leap year, 30 or 31. */
function daysInMonth(year: number, month: number): number {
  if (month === FEBRUARY) {
    return isLeapYear(year) ? FEBRUARY_LEAP_DAYS : FEBRUARY_DAYS;
  }

  return SHORT_MONTHS.includes(month) ? SHORT_MONTH_DAYS : LONG_MONTH_DAYS;
}

/** The Gregorian leap-year rule: every 4th year, except centuries that are not multiples of 400. */
function isLeapYear(year: number): boolean {
  return (
    (year % LEAP_YEAR_CYCLE === 0 && year % CENTURY_CYCLE !== 0) || year % GREGORIAN_CYCLE === 0
  );
}

/**
 * Whether a designator is `Z` or a numeric offset whose written `±hh:mm` components exist.
 * The pattern already fixes the shape, so the two offsets are slice-addressed.
 */
function isRealUtcOffset(designator: string): boolean {
  if (designator === 'Z') {
    return true;
  }

  const offsetHour = Number(designator.slice(1, 3));
  const offsetMinute = Number(designator.slice(4, 6));

  return offsetHour <= LAST_HOUR && offsetMinute <= LAST_MINUTE;
}

function invalidInstant(name: string, value: string): RangeError {
  return new RangeError(
    `${name}: ${INVALID_INSTANT_MESSAGE}, received ${JSON.stringify(
      value.slice(0, MAX_ECHOED_LENGTH),
    )}`,
  );
}
