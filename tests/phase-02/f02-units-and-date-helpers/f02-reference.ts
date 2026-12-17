/**
 * F02 — independent reference oracles for the QA acceptance tests.
 *
 * Everything here is derived from the feature card / `COACH_APP_BUILD_PLAN_V2.md`
 * contract, never copied from the implementation:
 *
 *  - calendar day numbers use Howard Hinnant's `days_from_civil` /
 *    `civil_from_days` algorithms (pure integer arithmetic, no `Date` objects),
 *    so `mondayOfWeek` and `weeksBetween` are checked against an implementation
 *    the code under test cannot share;
 *  - `localDateOracle` uses a different Intl entry point (`format` with the
 *    `sv-SE` locale, which prints ISO `YYYY-MM-DD`) than a `formatToParts`
 *    implementation, so host-timezone independence is cross-checked;
 *  - randomness is a seeded `mulberry32` PRNG: deterministic, no clock, no
 *    `crypto`, no network.
 */

/** Civil date in the proleptic Gregorian calendar. */
export interface CivilDate {
  year: number;
  month: number;
  day: number;
}

export const LOCAL_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

export function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

/** Format a civil date as the `YYYY-MM-DD` local-date string. */
export function formatCivilDate({ year, month, day }: CivilDate): string {
  return `${String(year).padStart(4, '0')}-${pad2(month)}-${pad2(day)}`;
}

/** Parse a `YYYY-MM-DD` local-date string into its civil parts (no validation). */
export function parseLocalDateParts(text: string): CivilDate {
  const match = LOCAL_DATE_PATTERN.exec(text);
  if (match === null) {
    throw new Error(`not a local date: ${text}`);
  }
  return { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
}

/** Days since 1970-01-01 for a civil date (Hinnant `days_from_civil`). */
export function daysFromCivil({ year, month, day }: CivilDate): number {
  const y = month <= 2 ? year - 1 : year;
  const era = Math.floor(y / 400);
  const yoe = y - era * 400;
  const doy = Math.floor((153 * (month + (month > 2 ? -3 : 9)) + 2) / 5) + day - 1;
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
  return era * 146097 + doe - 719468;
}

/** Civil date for a day number since 1970-01-01 (Hinnant `civil_from_days`). */
export function civilFromDays(dayNumber: number): CivilDate {
  const z = dayNumber + 719468;
  const era = Math.floor(z / 146097);
  const doe = z - era * 146097;
  const yoe = Math.floor(
    (doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365,
  );
  const y = yoe + era * 400;
  const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
  const mp = Math.floor((5 * doy + 2) / 153);
  const day = doy - Math.floor((153 * mp + 2) / 5) + 1;
  const month = mp + (mp < 10 ? 3 : -9);
  return { year: month <= 2 ? y + 1 : y, month, day };
}

/** Monday-based weekday index (Monday = 0 … Sunday = 6) for a day number. */
export function weekdayIndexMondayBased(dayNumber: number): number {
  return (((dayNumber + 3) % 7) + 7) % 7;
}

/** Days in a Gregorian month (leap-year aware). */
export function daysInMonth(year: number, month: number): number {
  const lengths = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  if (month === 2) {
    const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
    return leap ? 29 : 28;
  }
  return lengths[month - 1];
}

/** Reference `mondayOfWeek` built from the day-number oracle. */
export function referenceMondayOfWeek(localDate: string): string {
  const dayNumber = daysFromCivil(parseLocalDateParts(localDate));
  const monday = dayNumber - weekdayIndexMondayBased(dayNumber);
  return formatCivilDate(civilFromDays(monday));
}

/** Reference `weeksBetween` per REQ-F02-8: `Math.floor(daysBetween / 7)`. */
export function referenceWeeksBetween(startLocalDate: string, endLocalDate: string): number {
  const start = daysFromCivil(parseLocalDateParts(startLocalDate));
  const end = daysFromCivil(parseLocalDateParts(endLocalDate));
  return Math.floor((end - start) / 7);
}

/** Reference `paceSecPerKm` formula from REQ-F02-1. */
export function referencePaceSecPerKm(distanceM: number, durationS: number): number {
  return Math.round(durationS / (distanceM / 1000));
}

/** Reference `formatPace` from REQ-F02-2 (minutes are never wrapped at 60). */
export function referenceFormatPace(secPerKm: number): string {
  const rounded = Math.round(secPerKm);
  return `${Math.floor(rounded / 60)}:${pad2(rounded % 60)}`;
}

/** Reference `formatDuration` from REQ-F02-4 (`h:mm:ss` at ≥ 3600 s, else `mm:ss`). */
export function referenceFormatDuration(seconds: number): string {
  const rounded = Math.round(seconds);
  if (rounded >= 3600) {
    const hours = Math.floor(rounded / 3600);
    const minutes = Math.floor((rounded % 3600) / 60);
    return `${hours}:${pad2(minutes)}:${pad2(rounded % 60)}`;
  }
  return `${Math.floor(rounded / 60)}:${pad2(rounded % 60)}`;
}

const oracleFormatters = new Map<string, Intl.DateTimeFormat>();

function oracleFormatter(timeZone: string): Intl.DateTimeFormat {
  let formatter = oracleFormatters.get(timeZone);
  if (formatter === undefined) {
    formatter = new Intl.DateTimeFormat('sv-SE', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    oracleFormatters.set(timeZone, formatter);
  }
  return formatter;
}

/**
 * Independent local-date oracle: the `sv-SE` locale prints the Gregorian date
 * as `YYYY-MM-DD`, and the `format` entry point differs from `formatToParts`.
 */
export function localDateOracle(instant: string | Date, timeZone: string): string {
  const date = instant instanceof Date ? instant : new Date(instant);
  return oracleFormatter(timeZone).format(date);
}

/** Deterministic PRNG (mulberry32): every "random" vector is reproducible. */
export function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Integer in `[min, max]` from a seeded PRNG. */
export function randomInt(next: () => number, min: number, max: number): number {
  return min + Math.floor(next() * (max - min + 1));
}

/** Every local date from `start` to `end` inclusive (UTC calendar walk). */
export function localDateRange(startLocalDate: string, endLocalDate: string): string[] {
  const start = daysFromCivil(parseLocalDateParts(startLocalDate));
  const end = daysFromCivil(parseLocalDateParts(endLocalDate));
  const dates: string[] = [];
  for (let dayNumber = start; dayNumber <= end; dayNumber += 1) {
    dates.push(formatCivilDate(civilFromDays(dayNumber)));
  }
  return dates;
}

/** Cast an arbitrary value to `string` to probe runtime robustness. */
export function asText(value: unknown): string {
  return value as string;
}
