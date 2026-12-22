import type { ActivityLap } from '@coach/shared';

import { AUTO_SPLIT_DISTANCE_M, MAX_DURATION_S, MAX_LAPS } from './limits';
import type { SplitSource } from './schema';

/**
 * The one place a parsed file's numbers are rounded, averaged and turned into laps
 * (REQ-F02-6, REQ-F02-7; DR-75 items 7-9).
 *
 * Everything here is pure and total: it never reads a clock, never touches the DOM and never
 * throws for a hostile number. Values that cannot be used come back as `null`, and the strict
 * output schema is the last gate that turns an unusable value into `ImportError('corrupt')`.
 *
 * Rounding is pinned: distance to the nearest integer meter, durations to the nearest integer
 * second, averages half-up. `Math.round` *is* half-up for the non-negative values a run produces
 * (`2.5 -> 3`, `0.5 -> 1`), so no second rounding rule exists.
 */

/** Mean radius of the Earth, in meters, for the GPX/TCX position fallback distance. */
const EARTH_RADIUS_M = 6_371_008.8;

const MS_PER_SECOND = 1_000;
const MS_PER_DAY = 86_400_000;

/** Signed milliseconds per minute, used for the optional UTC offset in an instant. */
const MS_PER_MINUTE = 60_000;

/**
 * An ISO-8601 instant with an explicit designator. Component ranges are checked separately, so
 * `2026-02-30T10:00:00Z` is rejected instead of being rolled into March.
 */
const INSTANT_PATTERN =
  /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,9}))?)?(?:Z|([+-])(\d{2}):?(\d{2}))$/;

const NUMBER_PATTERN = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;

/** One lap as a file reports it, before rounding and bounds checks. */
export interface RawLap {
  readonly distanceM: number;
  readonly durationS: number;
  readonly avgHr: number | null;
}

/** One cumulative-distance sample: meters from the start and seconds from the start. */
export interface SplitPoint {
  readonly distanceM: number;
  readonly timeS: number;
}

export interface ResolvedSplits {
  readonly laps: ActivityLap[];
  readonly splitSource: SplitSource;
}

/**
 * Round a finite number to the nearest integer (half-up for the non-negative values we round).
 * A non-finite input is not rounded — it stays non-finite and fails the output schema.
 */
export function roundToInteger(value: number): number {
  return Math.round(value);
}

/** Mean of the finite values, rounded half-up; `null` when there is nothing to average. */
export function averageRounded(values: readonly number[]): number | null {
  let total = 0;
  let count = 0;

  for (const value of values) {
    if (Number.isFinite(value)) {
      total += value;
      count += 1;
    }
  }

  return count === 0 ? null : roundToInteger(total / count);
}

/** Round a present value; a missing value stays missing (never `0`). */
export function roundOrNull(value: number | null): number | null {
  return value === null ? null : roundToInteger(value);
}

/** Largest finite value, or `null` when there is none. */
export function maxOrNull(values: readonly number[]): number | null {
  let max: number | null = null;

  for (const value of values) {
    if (!Number.isFinite(value)) {
      continue;
    }

    if (max === null || value > max) {
      max = value;
    }
  }

  return max === null ? null : max;
}

/**
 * Parse an ISO-8601 instant to epoch milliseconds. Accepts `T` or a space separator, optional
 * seconds and 1-9 fraction digits, and either `Z` or a numeric offset. Rejects impossible
 * components (`month 13`, `February 30`, `24:00`, `second 60`) and any trailing text.
 *
 * Written with integer arithmetic (`daysFromCivil`) instead of `Date`, so the result cannot depend
 * on the process timezone, the host locale or engine rollover leniency.
 */
export function parseInstant(text: string): number | null {
  const match = INSTANT_PATTERN.exec(text.trim());
  if (match === null) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const second = match[6] === undefined ? 0 : Number(match[6]);
  const fraction = match[7] === undefined ? 0 : Number(`0.${match[7]}`);
  const offsetSign = match[8];
  const offsetHours = match[9] === undefined ? 0 : Number(match[9]);
  const offsetMinutes = match[10] === undefined ? 0 : Number(match[10]);

  if (
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > daysInMonth(year, month) ||
    hour > 23 ||
    minute > 59 ||
    second > 59 ||
    offsetHours > 23 ||
    offsetMinutes > 59
  ) {
    return null;
  }

  const milliseconds = Math.round(fraction * 1000);
  const days = daysFromCivil(year, month, day);
  const offsetMs =
    offsetSign === undefined
      ? 0
      : (offsetSign === '-' ? -1 : 1) * (offsetHours * 60 + offsetMinutes) * MS_PER_MINUTE;

  return (
    days * MS_PER_DAY +
    hour * 3_600_000 +
    minute * MS_PER_MINUTE +
    second * MS_PER_SECOND +
    milliseconds -
    offsetMs
  );
}

/**
 * An instant from a value a parser produced: an ISO-8601 string, or a date-like object.
 *
 * `fit-file-parser` returns `Date` instances for its timestamps even though its typings say
 * `string`, so both forms are accepted. Nothing here reads a clock — only a value the file carried
 * — and the duck-typed `getTime()` keeps the module free of the `Date` constructor.
 */
export function instantOf(value: unknown): number | null {
  if (typeof value === 'string') {
    return parseInstant(value);
  }

  const getTime = (value as { getTime?: unknown } | null | undefined)?.getTime;
  if (typeof getTime !== 'function') {
    return null;
  }

  const milliseconds: unknown = getTime.call(value);

  return typeof milliseconds === 'number' && Number.isFinite(milliseconds) ? milliseconds : null;
}

/**
 * Format epoch milliseconds as a UTC ISO-8601 instant with milliseconds and a `Z` suffix — the
 * stored form `Activity.startTime` requires (REQ-F02-7). Pure integer arithmetic again, so the
 * output is identical under every process timezone.
 */
export function formatInstant(epochMs: number): string {
  const whole = Math.floor(epochMs);
  const days = Math.floor(whole / MS_PER_DAY);
  const timeOfDay = whole - days * MS_PER_DAY;
  const { year, month, day } = civilFromDays(days);

  const hour = Math.floor(timeOfDay / 3_600_000);
  const minute = Math.floor((timeOfDay - hour * 3_600_000) / MS_PER_MINUTE);
  const second = Math.floor((timeOfDay - hour * 3_600_000 - minute * MS_PER_MINUTE) / 1_000);
  const millisecond = timeOfDay - hour * 3_600_000 - minute * MS_PER_MINUTE - second * 1_000;

  return `${pad(year, 4)}-${pad(month, 2)}-${pad(day, 2)}T${pad(hour, 2)}:${pad(minute, 2)}:${pad(
    second,
    2,
  )}.${pad(millisecond, 3)}Z`;
}

/**
 * Great-circle distance between two positions, in meters (haversine). GPX carries no distance
 * field, so its distance is derived from consecutive track points; `null` for a non-finite or
 * out-of-range coordinate pair, which the caller treats as "this point adds no distance".
 */
export function haversineMetres(
  latitudeA: number | null,
  longitudeA: number | null,
  latitudeB: number | null,
  longitudeB: number | null,
): number | null {
  if (
    latitudeA === null ||
    longitudeA === null ||
    latitudeB === null ||
    longitudeB === null ||
    !Number.isFinite(latitudeA) ||
    !Number.isFinite(longitudeA) ||
    !Number.isFinite(latitudeB) ||
    !Number.isFinite(longitudeB)
  ) {
    return null;
  }

  if (
    Math.abs(latitudeA) > 90 ||
    Math.abs(latitudeB) > 90 ||
    Math.abs(longitudeA) > 180 ||
    Math.abs(longitudeB) > 180
  ) {
    return null;
  }

  const toRadians = (degrees: number): number => (degrees * Math.PI) / 180;
  const deltaLatitude = toRadians(latitudeB - latitudeA);
  const deltaLongitude = toRadians(longitudeB - longitudeA);
  const sinLatitude = Math.sin(deltaLatitude / 2);
  const sinLongitude = Math.sin(deltaLongitude / 2);
  const a =
    sinLatitude * sinLatitude +
    Math.cos(toRadians(latitudeA)) * Math.cos(toRadians(latitudeB)) * sinLongitude * sinLongitude;

  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(a)));
}

/**
 * Elevation gain from a sequence of altitudes: the sum of the positive deltas, rounded to the
 * nearest meter. `null` when fewer than two usable altitudes exist (no gain to report).
 */
export function elevationGainFromAltitudes(altitudes: readonly number[]): number | null {
  const usable = altitudes.filter((altitude) => Number.isFinite(altitude));
  if (usable.length < 2) {
    return null;
  }

  let gain = 0;
  for (let index = 1; index < usable.length; index += 1) {
    const delta = usable[index] - usable[index - 1];
    if (delta > 0) {
      gain += delta;
    }
  }

  return roundToInteger(gain);
}

/**
 * Laps for a parsed activity: the device's own laps when they are usable, otherwise 1 km
 * auto-splits from cumulative-distance points, otherwise no laps at all (REQ-F02-6).
 *
 * `splitSource` is recorded so the UI and QA can tell which path produced the laps instead of
 * guessing from the count.
 */
export function resolveSplits(
  deviceLaps: readonly RawLap[],
  points: readonly SplitPoint[],
): ResolvedSplits {
  const fromDevice = deviceLaps.length === 0 ? null : buildDeviceLaps(deviceLaps);
  if (fromDevice !== null) {
    return { laps: fromDevice, splitSource: 'laps' };
  }

  const fromDistance = buildAutoSplits(points);
  if (fromDistance !== null) {
    return { laps: fromDistance, splitSource: 'auto-1km' };
  }

  return { laps: [], splitSource: 'none' };
}

/**
 * Device laps, rounded and re-indexed from 1. Returns `null` when the set is unusable — no laps,
 * more than the cap, a missing/zero/negative distance or a bad duration — so the caller falls back
 * to auto-splits instead of storing a half-broken lap list.
 */
function buildDeviceLaps(rawLaps: readonly RawLap[]): ActivityLap[] | null {
  if (rawLaps.length < 1 || rawLaps.length > MAX_LAPS) {
    return null;
  }

  const laps: ActivityLap[] = [];

  for (const [position, raw] of rawLaps.entries()) {
    if (!Number.isFinite(raw.distanceM) || raw.distanceM <= 0) {
      return null;
    }

    if (!Number.isFinite(raw.durationS) || raw.durationS < 0) {
      return null;
    }

    const distanceM = roundToInteger(raw.distanceM);
    if (distanceM < 1) {
      return null;
    }

    const durationS = roundToInteger(raw.durationS);
    if (durationS > MAX_DURATION_S) {
      return null;
    }

    laps.push({
      index: position + 1,
      distanceM,
      durationS,
      avgHr: raw.avgHr !== null && Number.isFinite(raw.avgHr) ? roundToInteger(raw.avgHr) : null,
    });
  }

  return laps;
}

/**
 * 1 km auto-splits from cumulative-distance samples, including the final partial split.
 *
 * Each full split is 1000 m; a boundary's time is interpolated linearly between the two samples it
 * falls between, so a split's duration is the time actually spent inside it. A trailing remainder
 * becomes one last lap when it still rounds to at least 1 m (a sub-meter remainder cannot be a
 * lap: the shared lap schema requires a positive whole-meter distance).
 */
function buildAutoSplits(points: readonly SplitPoint[]): ActivityLap[] | null {
  const monotonic: SplitPoint[] = [];

  for (const point of points) {
    if (!Number.isFinite(point.distanceM) || !Number.isFinite(point.timeS)) {
      continue;
    }

    const previous = monotonic[monotonic.length - 1];
    if (previous !== undefined && point.distanceM <= previous.distanceM) {
      continue;
    }

    monotonic.push(point);
  }

  if (monotonic.length < 2) {
    return null;
  }

  const totalDistanceM = monotonic[monotonic.length - 1].distanceM;
  if (totalDistanceM <= 0) {
    return null;
  }

  const startTimeS = monotonic[0].timeS;
  const laps: ActivityLap[] = [];
  let segment = 0;

  const timeAt = (targetDistanceM: number): number => {
    while (segment < monotonic.length - 2 && monotonic[segment + 1].distanceM < targetDistanceM) {
      segment += 1;
    }

    const from = monotonic[segment];
    const to = monotonic[segment + 1];
    if (targetDistanceM <= from.distanceM) {
      return from.timeS;
    }

    if (targetDistanceM >= to.distanceM) {
      return to.timeS;
    }

    const span = to.distanceM - from.distanceM;
    if (span <= 0) {
      return to.timeS;
    }

    return from.timeS + ((targetDistanceM - from.distanceM) / span) * (to.timeS - from.timeS);
  };

  let splitStartDistanceM = 0;
  let splitStartTimeS = startTimeS;

  for (
    let boundary = AUTO_SPLIT_DISTANCE_M;
    boundary < totalDistanceM && laps.length < MAX_LAPS;
    boundary += AUTO_SPLIT_DISTANCE_M
  ) {
    const boundaryTimeS = timeAt(boundary);
    laps.push({
      index: laps.length + 1,
      distanceM: AUTO_SPLIT_DISTANCE_M,
      durationS: clampDuration(boundaryTimeS - splitStartTimeS),
      avgHr: null,
    });
    splitStartDistanceM = boundary;
    splitStartTimeS = boundaryTimeS;
  }

  const remainderM = totalDistanceM - splitStartDistanceM;
  const remainderDistanceM = roundToInteger(remainderM);
  if (remainderM > 0 && remainderDistanceM >= 1 && laps.length < MAX_LAPS) {
    laps.push({
      index: laps.length + 1,
      distanceM: remainderDistanceM,
      durationS: clampDuration(monotonic[monotonic.length - 1].timeS - splitStartTimeS),
      avgHr: null,
    });
  }

  return laps.length === 0 ? null : laps;
}

/** A lap duration is a whole second inside `0..604 800`; interpolation can overshoot at the edges. */
function clampDuration(seconds: number): number {
  if (!Number.isFinite(seconds)) {
    return 0;
  }

  return Math.min(MAX_DURATION_S, Math.max(0, roundToInteger(seconds)));
}

/** Convert a document text value to a finite number, or `null` when it is not one. */
export function numberFromText(value: unknown): number | null {
  if (typeof value !== 'string') {
    return null;
  }

  const trimmed = value.trim();
  if (trimmed === '' || !NUMBER_PATTERN.test(trimmed)) {
    return null;
  }

  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

function pad(value: number, width: number): string {
  const digits = String(Math.abs(value)).padStart(width, '0');

  return value < 0 ? `-${digits}` : digits;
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

/**
 * Days since 1970-01-01 for a civil date (Howard Hinnant's `days_from_civil`). Integer-only, so
 * the result never depends on the host calendar settings.
 */
function daysFromCivil(year: number, month: number, day: number): number {
  const adjustedYear = month <= 2 ? year - 1 : year;
  const era = Math.floor(adjustedYear / 400);
  const yearOfEra = adjustedYear - era * 400;
  const monthPrime = (month + 9) % 12;
  const dayOfYear = Math.floor((153 * monthPrime + 2) / 5) + day - 1;
  const dayOfEra =
    yearOfEra * 365 + Math.floor(yearOfEra / 4) - Math.floor(yearOfEra / 100) + dayOfYear;

  return era * 146_097 + dayOfEra - 719_468;
}

/** Civil date for a day count since 1970-01-01 (Howard Hinnant's `civil_from_days`). */
function civilFromDays(days: number): { year: number; month: number; day: number } {
  const shifted = days + 719_468;
  const era = Math.floor(shifted / 146_097);
  const dayOfEra = shifted - era * 146_097;
  const yearOfEra = Math.floor(
    (dayOfEra -
      Math.floor(dayOfEra / 1_460) +
      Math.floor(dayOfEra / 36_524) -
      Math.floor(dayOfEra / 146_096)) /
      365,
  );
  const year = yearOfEra + era * 400;
  const dayOfYear =
    dayOfEra - (365 * yearOfEra + Math.floor(yearOfEra / 4) - Math.floor(yearOfEra / 100));
  const monthPrime = Math.floor((5 * dayOfYear + 2) / 153);
  const day = dayOfYear - Math.floor((153 * monthPrime + 2) / 5) + 1;
  const month = monthPrime + (monthPrime < 10 ? 3 : -9);

  return { year: month <= 2 ? year + 1 : year, month, day };
}
