/**
 * Duration formatting and parsing helpers (F02).
 *
 * Durations are stored as whole seconds (AGENTS.md: meters, seconds, seconds per km). These
 * helpers are pure: no clock, no host timezone, no I/O, and they never build markup.
 */

const SECONDS_PER_MINUTE = 60;
const SECONDS_PER_HOUR = 3600;
const DURATION_WITH_MINUTES_PATTERN = /^(\d{1,2}):([0-5]\d)$/;
const DURATION_WITH_HOURS_PATTERN = /^(\d{1,3}):([0-5]\d):([0-5]\d)$/;

/**
 * Formats a duration after rounding to the nearest whole second: `"h:mm:ss"` from 3600 s
 * (`8542` -> `"2:22:22"`), otherwise `"mm:ss"` with minutes not zero-padded beyond two digits
 * (`30` -> `"0:30"`, `3492` -> `"58:12"`).
 *
 * @throws {RangeError} for a negative or non-finite value.
 */
export function formatDuration(seconds: number): string {
  const totalSeconds = toWholeSeconds(seconds);

  if (totalSeconds >= SECONDS_PER_HOUR) {
    const hours = Math.floor(totalSeconds / SECONDS_PER_HOUR);
    const minutes = Math.floor((totalSeconds % SECONDS_PER_HOUR) / SECONDS_PER_MINUTE);
    const secs = totalSeconds % SECONDS_PER_MINUTE;
    return `${hours}:${padTwoDigits(minutes)}:${padTwoDigits(secs)}`;
  }

  const minutes = Math.floor(totalSeconds / SECONDS_PER_MINUTE);
  const secs = totalSeconds % SECONDS_PER_MINUTE;
  return `${minutes}:${padTwoDigits(secs)}`;
}

/**
 * Parses `"H:MM:SS"` (`"2:22:22"` -> 8542) or `"MM:SS"` (`"58:12"` -> 3492, `"0:30"` -> 30) into
 * seconds, ignoring surrounding whitespace. Minutes and seconds are exactly two digits and
 * 00-59; hours are 1-3 digits and the two-part minute field is 1-2 digits.
 *
 * Returns `null` for anything else (including non-string input) and never throws.
 */
export function parseDuration(text: string): number | null {
  if (typeof text !== 'string') {
    return null;
  }

  const trimmed = text.trim();

  const hoursMatch = DURATION_WITH_HOURS_PATTERN.exec(trimmed);
  if (hoursMatch !== null) {
    return (
      Number(hoursMatch[1]) * SECONDS_PER_HOUR +
      Number(hoursMatch[2]) * SECONDS_PER_MINUTE +
      Number(hoursMatch[3])
    );
  }

  const minutesMatch = DURATION_WITH_MINUTES_PATTERN.exec(trimmed);
  if (minutesMatch !== null) {
    return Number(minutesMatch[1]) * SECONDS_PER_MINUTE + Number(minutesMatch[2]);
  }

  return null;
}

function toWholeSeconds(value: number): number {
  if (!Number.isFinite(value)) {
    throw new RangeError('Expected seconds to be a finite number');
  }
  if (value < 0) {
    throw new RangeError('Expected seconds to be 0 or more');
  }
  return Math.round(value);
}

function padTwoDigits(value: number): string {
  return String(value).padStart(2, '0');
}
