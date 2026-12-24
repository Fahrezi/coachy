import { isValidLocalDate, mondayOfWeek, toLocalDate, weeksBetween } from '@coach/shared';

import type { AppServices } from '../app/services';

/**
 * Local-date helpers for the wizard (REQ-F02-1, REQ-F02-7).
 *
 * Every date is a local calendar date `YYYY-MM-DD`; the clock and the IANA zone come from
 * `AppServices`, so no render body reads the wall clock or the host zone. Calendar arithmetic is
 * UTC-only, so the host `TZ` never moves a date.
 */
export function localToday(services: AppServices): string {
  return toLocalDate(services.now(), services.timeZone);
}

/** Add whole days to a local calendar date; returns the input unchanged when it is invalid. */
export function addDaysLocalDate(localDate: string, days: number): string {
  if (!isValidLocalDate(localDate)) {
    return localDate;
  }

  const year = Number(localDate.slice(0, 4));
  const month = Number(localDate.slice(5, 7));
  const day = Number(localDate.slice(8, 10));
  const shifted = new Date(Date.UTC(year, month - 1, day + days));

  return [
    String(shifted.getUTCFullYear()).padStart(4, '0'),
    String(shifted.getUTCMonth() + 1).padStart(2, '0'),
    String(shifted.getUTCDate()).padStart(2, '0'),
  ].join('-');
}

/** 0 = Monday .. 6 = Sunday; `null` for an invalid local date. */
export function weekdayIndexMondayFirst(localDate: string): number | null {
  if (!isValidLocalDate(localDate)) {
    return null;
  }

  const year = Number(localDate.slice(0, 4));
  const month = Number(localDate.slice(5, 7));
  const day = Number(localDate.slice(8, 10));
  const utcDay = new Date(Date.UTC(year, month - 1, day)).getUTCDay();

  return (utcDay + 6) % 7;
}

/**
 * The plan start the wizard defaults to: the next Monday on the local date, or today when the
 * local date is already a Monday.
 */
export function defaultStartDate(today: string): string {
  if (!isValidLocalDate(today)) {
    return today;
  }

  const monday = mondayOfWeek(today);

  return today === monday ? today : addDaysLocalDate(monday, 7);
}

/**
 * Whole weeks available from the plan start to the race week, matching `generatePlan`'s own
 * first-Monday rule (`weekdayIndex === 0 ? date : next Monday`, then `weeksBetween + 1`).
 * Returns 0 when the race falls before that first week or when either date is invalid.
 */
export function weeksAvailableFor(startDate: string, raceDate: string): number {
  if (!isValidLocalDate(startDate) || !isValidLocalDate(raceDate)) {
    return 0;
  }

  const weekday = weekdayIndexMondayFirst(startDate);

  if (weekday === null) {
    return 0;
  }

  const firstMonday = weekday === 0 ? startDate : addDaysLocalDate(mondayOfWeek(startDate), 7);
  const raceWeekMonday = mondayOfWeek(raceDate);
  const weeks = weeksBetween(firstMonday, raceWeekMonday) + 1;

  return weeks > 0 ? weeks : 0;
}
