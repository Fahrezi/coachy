import { z } from 'zod';

/**
 * Small shared primitives: UTC instants, local calendar dates, weekdays and wall-clock times.
 *
 * Every value is a string in its stored form. Formatting and timezone conversion belong to the
 * UI and to the date helpers (F02); these schemas only validate the stored representation.
 */

const ISO_DATE_TIME_PATTERN = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(\.\d{1,9})?Z$/;
const LOCAL_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const HHMM_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

const ISO_DATE_TIME_MESSAGE =
  'Expected a UTC ISO-8601 instant ending in Z, for example 2026-12-06T05:30:00.000Z';
const LOCAL_DATE_MESSAGE = 'Expected a real calendar date as YYYY-MM-DD, for example 2026-12-06';
const HHMM_MESSAGE = 'Expected a 24-hour wall-clock time as HH:MM, for example 05:30';

/** A UTC ISO-8601 instant string: `Z` suffix only, real calendar date and real time of day. */
export const isoDateTimeSchema: z.ZodString = z
  .string()
  .refine(isUtcIsoDateTime, ISO_DATE_TIME_MESSAGE);

/** A local calendar date `YYYY-MM-DD` that exists in the proleptic Gregorian calendar. */
export const localDateSchema: z.ZodString = z.string().refine(isRealLocalDate, LOCAL_DATE_MESSAGE);

/** Weekday ids, Monday first. */
export const weekdaySchema = z.enum(['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']);

/** One of the seven lowercase three-letter weekday ids. */
export type Weekday = z.infer<typeof weekdaySchema>;

/** A 24-hour wall-clock time `HH:MM` (`00:00` to `23:59`). */
export const hhmmSchema: z.ZodString = z.string().regex(HHMM_PATTERN, HHMM_MESSAGE);

function isUtcIsoDateTime(value: string): boolean {
  const match = ISO_DATE_TIME_PATTERN.exec(value);
  if (match === null) {
    return false;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const second = Number(match[6]);

  if (!isRealCalendarDate(year, month, day)) {
    return false;
  }

  if (hour > 23 || minute > 59 || second > 59) {
    return false;
  }

  // The pattern and the component checks above already pin a real instant; parsing it keeps
  // the contract honest if the pattern ever widens.
  return Number.isFinite(Date.parse(value));
}

function isRealLocalDate(value: string): boolean {
  const match = LOCAL_DATE_PATTERN.exec(value);
  if (match === null) {
    return false;
  }

  return isRealCalendarDate(Number(match[1]), Number(match[2]), Number(match[3]));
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
