import { isValidLocalDate } from './local-date';

/**
 * Monday-start week arithmetic over local calendar dates (F02).
 *
 * Calendar arithmetic only: every calculation goes through `Date.UTC(...)` and UTC getters, so
 * the host timezone never affects a result and no clock is read.
 */

const DAY_MS = 86_400_000;
const FOUR_HUNDRED_YEARS_MS = 146_097 * DAY_MS;
const INVALID_LOCAL_DATE_MESSAGE =
  'Expected a real calendar date as YYYY-MM-DD, for example 2026-12-06';

/**
 * The Monday of the Monday-start week that contains `localDate`.
 *
 * @throws {RangeError} when `localDate` is not a real `YYYY-MM-DD` calendar date.
 */
export function mondayOfWeek(localDate: string): string {
  const utcMs = localDateToUtcMs(localDate);
  const daysSinceMonday = (new Date(utcMs).getUTCDay() + 6) % 7;
  return formatUtcDate(utcMs - daysSinceMonday * DAY_MS);
}

/**
 * Whole weeks between two local dates: `Math.floor(daysBetween / 7)`. The result is negative
 * when `endLocalDate` precedes `startLocalDate`.
 *
 * @throws {RangeError} when either date is not a real `YYYY-MM-DD` calendar date.
 */
export function weeksBetween(startLocalDate: string, endLocalDate: string): number {
  const startMs = localDateToUtcMs(startLocalDate);
  const endMs = localDateToUtcMs(endLocalDate);
  const daysBetween = (endMs - startMs) / DAY_MS;
  return Math.floor(daysBetween / 7);
}

function localDateToUtcMs(localDate: string): number {
  if (!isValidLocalDate(localDate)) {
    throw new RangeError(`${INVALID_LOCAL_DATE_MESSAGE}, received ${JSON.stringify(localDate)}`);
  }

  const year = Number(localDate.slice(0, 4));
  const month = Number(localDate.slice(5, 7));
  const day = Number(localDate.slice(8, 10));

  // `Date.UTC` maps years 0-99 to 1900-1999. A proleptic Gregorian 400-year cycle is exactly
  // 146 097 days, so shifting by one cycle keeps every year on the same calendar math.
  if (year < 100) {
    return Date.UTC(year + 400, month - 1, day) - FOUR_HUNDRED_YEARS_MS;
  }

  return Date.UTC(year, month - 1, day);
}

function formatUtcDate(utcMs: number): string {
  const date = new Date(utcMs);
  const year = String(date.getUTCFullYear()).padStart(4, '0');
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
