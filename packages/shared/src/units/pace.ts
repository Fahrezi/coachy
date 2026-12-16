/**
 * Running pace helpers (F02).
 *
 * Pace is stored as whole seconds per kilometre (AGENTS.md: meters, seconds, seconds per km).
 * These helpers are pure formatting and parsing: they read no clock, no host timezone and no
 * I/O, and they never build markup.
 */

const METERS_PER_KM = 1000;
const SECONDS_PER_MINUTE = 60;
const PACE_WITH_MINUTES_PATTERN = /^(\d{1,3}):([0-5]\d)$/;
const PACE_WITH_HOURS_PATTERN = /^(\d{1,3}):([0-5]\d):([0-5]\d)$/;

/**
 * Seconds per kilometre for a distance and a duration, rounded to the nearest whole second:
 * `Math.round(durationS / (distanceM / 1000))`.
 *
 * @throws {RangeError} when an argument is not a finite number, when `distanceM <= 0`, when
 * `durationS < 0`, or when the rounded pace overflows.
 */
export function paceSecPerKm(distanceM: number, durationS: number): number {
  if (!Number.isFinite(distanceM) || !Number.isFinite(durationS)) {
    throw new RangeError('Expected finite numbers for distanceM (meters) and durationS (seconds)');
  }
  if (distanceM <= 0) {
    throw new RangeError('Expected distanceM to be greater than 0 meters');
  }
  if (durationS < 0) {
    throw new RangeError('Expected durationS to be 0 seconds or more');
  }

  const secPerKm = Math.round(durationS / (distanceM / METERS_PER_KM));
  if (!Number.isFinite(secPerKm)) {
    throw new RangeError('Pace overflowed for the given distanceM and durationS');
  }
  return secPerKm;
}

/**
 * Formats a pace as `"m:ss"` after rounding to the nearest whole second. Minutes are never
 * wrapped at 60 (`3900` becomes `"65:00"`).
 *
 * @throws {RangeError} for a negative or non-finite value.
 */
export function formatPace(secPerKm: number): string {
  const totalSeconds = toWholeSeconds(secPerKm, 'secPerKm');
  const minutes = Math.floor(totalSeconds / SECONDS_PER_MINUTE);
  const seconds = totalSeconds % SECONDS_PER_MINUTE;
  return `${minutes}:${padTwoDigits(seconds)}`;
}

/**
 * Parses `"M:SS"` (`"7:23"` -> 443) or `"H:MM:SS"` (`"1:07:23"` -> 4043) into seconds per
 * kilometre, ignoring surrounding whitespace. Minutes and seconds are exactly two digits and
 * 00-59; minutes may exceed 59 (minutes are not wrapped), hours are 1-3 digits.
 *
 * Returns `null` for anything else (including non-string input) and never throws.
 */
export function parsePace(text: string): number | null {
  if (typeof text !== 'string') {
    return null;
  }

  const trimmed = text.trim();

  const hoursMatch = PACE_WITH_HOURS_PATTERN.exec(trimmed);
  if (hoursMatch !== null) {
    return (
      Number(hoursMatch[1]) * 3600 +
      Number(hoursMatch[2]) * SECONDS_PER_MINUTE +
      Number(hoursMatch[3])
    );
  }

  const minutesMatch = PACE_WITH_MINUTES_PATTERN.exec(trimmed);
  if (minutesMatch !== null) {
    return Number(minutesMatch[1]) * SECONDS_PER_MINUTE + Number(minutesMatch[2]);
  }

  return null;
}

function toWholeSeconds(value: number, name: string): number {
  if (!Number.isFinite(value)) {
    throw new RangeError(`Expected ${name} to be a finite number of seconds`);
  }
  if (value < 0) {
    throw new RangeError(`Expected ${name} to be 0 seconds or more`);
  }
  return Math.round(value);
}

function padTwoDigits(value: number): string {
  return String(value).padStart(2, '0');
}
