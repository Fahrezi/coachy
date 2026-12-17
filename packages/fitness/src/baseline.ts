/**
 * Which race result describes the athlete today, and how a later measurement moves that number
 * (F04, `COACH_APP_BUILD_PLAN_V2.md` §3.2).
 *
 * §3.2: "take the highest VDOT among results from the last 8 weeks that were all-out efforts. If
 * none, use the most recent result but mark `confidence: 'stale'` and ask the user to do a 5K time
 * trial in week 1 of the plan. Smooth later updates (Section 4 of the planner):
 * `new = 0.7 * old + 0.3 * measured`, except after a race or time trial, which replaces the value."
 *
 * `selectBaselineVdot` answers the first half in one pure call. A **candidate** is an all-out
 * result inside the inclusive `baselineWindowWeeks`-week window that ends at `now`; the winner is
 * the candidate with the highest `vdotFromResult` and is reported with `confidence: 'measured'`.
 * Without a candidate the most recent result of **any** kind is reported with
 * `confidence: 'stale'` (DR-38 item 5), so the planner (Phase 4) can schedule the week-1 5K time
 * trial. No usable result at all is `null`: there is no fitness estimate to report.
 *
 * `smoothVdot` answers the second half: after a race or a time trial the measured VDOT replaces the
 * old one, otherwise the two are blended with the configured weights.
 *
 * Dates are local calendar dates (`YYYY-MM-DD`), never instants: `now` is passed in, so the package
 * stays clock- and timezone-free. Every date is checked component by component (year range, month
 * range, day length with the Gregorian leap rule) and the distance between two dates is plain
 * integer civil-calendar arithmetic, so a non-existent date is rejected instead of rolling over to
 * the next month and no host timezone or locale can move a result by a day.
 *
 * Units: meters and seconds in, an **unrounded** VDOT out (the UI rounds; DR-37). Pure: no clock, no
 * randomness, no I/O, no storage, no ambient environment read, no `any`; the only strings are the
 * fixed-format dates, which are validated and never rendered, parsed or executed.
 */
import { FITNESS_CONFIG } from './config';
import { vdotFromResult } from './vdot';

/**
 * The structural input of the baseline rule (REQ-F04-1, DR-37): the fields §3.1 collects for a
 * result, so the real `RunResult` from `packages/shared` satisfies this interface without a cast.
 */
export interface RunResultLike {
  /** Result distance in meters (the DR-18 bounds are enforced by `vdotFromResult`). */
  distance_m: number;
  /** Finish time in seconds. */
  time_s: number;
  /** Local calendar date `YYYY-MM-DD` — a date, not an instant. */
  date: string;
  /** §3.1's "was it an all-out effort?": only an all-out result is a baseline candidate. */
  allOut: boolean;
}

/** How much the reported VDOT can be trusted (REQ-F04-1). */
export type BaselineConfidence = 'measured' | 'stale';

/** The chosen baseline result and its VDOT (REQ-F04-1). */
export interface BaselineVdot {
  /** The chosen result's VDOT, returned unrounded (DR-37). */
  vdot: number;
  /** `'measured'` for an in-window all-out winner, `'stale'` for the fallback (DR-38 item 5). */
  confidence: BaselineConfidence;
  /** The chosen result itself, values verbatim — not a copy and not a re-derivation. */
  result: RunResultLike;
}

/** Local calendar date grammar: four year digits, two month digits, two day digits, nothing else. */
const LOCAL_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

/** REQ-F04-3 calendar bounds: the proleptic Gregorian years a local date may name. */
const MIN_YEAR = 1;
const MAX_YEAR = 9999;
const MONTHS_PER_YEAR = 12;
const FIRST_DAY_OF_MONTH = 1;

/** February, the one month whose length depends on the leap rule (REQ-F04-3). */
const FEBRUARY = 2;
const FEBRUARY_DAYS = 28;
const FEBRUARY_DAYS_IN_LEAP_YEAR = 29;

/** Length of every month in a common year, January first. */
const DAYS_IN_MONTH: readonly number[] = [
  31,
  FEBRUARY_DAYS,
  31,
  30,
  31,
  30,
  31,
  31,
  30,
  31,
  30,
  31,
];

/** Days before the first of each month in a common year, January first. */
const DAYS_BEFORE_MONTH: readonly number[] = [
  0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334,
];

/** The Gregorian leap rule: every fourth year, except every hundredth, but every four-hundredth. */
const OLYMPIAD_YEARS = 4;
const CENTURY_YEARS = 100;
const LEAP_CYCLE_YEARS = 400;

/** Civil-calendar arithmetic: a common year is this many days and a week is this many. */
const DAYS_PER_COMMON_YEAR = 365;
const DAYS_PER_WEEK = 7;

/** One result of the input, with its local date resolved to a day number and its position. */
interface DatedResult {
  readonly index: number;
  readonly day: number;
  readonly result: RunResultLike;
}

/** A result that is not dated after `now`, so its VDOT participates in the rule. */
interface MeasuredResult extends DatedResult {
  readonly vdot: number;
}

/**
 * The baseline VDOT of the athlete at `now` — the §3.2 rule (REQ-F04-2).
 *
 * 1. A candidate is an `allOut` result whose date lies in `now - baselineWindowWeeks * 7` days
 *    `<= date <= now` (inclusive on both ends, DR-38 item 3).
 * 2. The winner is the candidate with the highest `vdotFromResult(distance_m, time_s)`; an exact
 *    VDOT tie prefers the later date and then the earlier array index.
 * 3. Without a candidate the most recent result of any kind is returned with
 *    `confidence: 'stale'`; an equal date prefers the higher VDOT and then the earlier index.
 * 4. An empty input, or an input whose every result is dated after `now`, returns `null`.
 * 5. A result dated after `now` is ignored entirely — never a candidate, never the fallback
 *    (DR-38 item 5): a future result is corrupt data, not a measurement.
 *
 * The chosen `result` is the input object itself (verbatim, by reference); the input array and its
 * results are never mutated, and the output is never aliased to the input array. Every result not
 * dated after `now` is measured once through `vdotFromResult`, so corrupt numbers inside such a
 * result surface as that function's `RangeError` instead of being silently skipped.
 *
 * @throws {RangeError} when `now` or any `result.date` is not a real `YYYY-MM-DD` calendar date —
 * naming the offending string — or when `vdotFromResult` rejects a result's distance or time.
 */
export function selectBaselineVdot(
  results: readonly RunResultLike[],
  now: string,
): BaselineVdot | null {
  const nowDay = dayNumberOf(now);

  const dated: readonly DatedResult[] = results.map((result, index) => ({
    index,
    day: dayNumberOf(result.date),
    result,
  }));

  const measured: readonly MeasuredResult[] = dated
    .filter((entry) => entry.day <= nowDay)
    .map((entry) => ({
      ...entry,
      vdot: vdotFromResult(entry.result.distance_m, entry.result.time_s),
    }));

  const windowStartDay = nowDay - FITNESS_CONFIG.baselineWindowWeeks * DAYS_PER_WEEK;
  const winner = measured
    .filter((entry) => entry.result.allOut && entry.day >= windowStartDay)
    .reduce<MeasuredResult | null>(keepHigherVdot, null);

  if (winner !== null) {
    return { vdot: winner.vdot, confidence: 'measured', result: winner.result };
  }

  const fallback = measured.reduce<MeasuredResult | null>(keepMoreRecent, null);

  if (fallback === null) {
    return null;
  }

  return { vdot: fallback.vdot, confidence: 'stale', result: fallback.result };
}

/**
 * Smooth a later measurement into the old VDOT (§3.2, REQ-F04-4).
 *
 * A race or a time trial **replaces** the value (`isRace === true` returns `measuredVdot`
 * exactly); every other measurement is blended as
 * `smoothingOldWeight * oldVdot + smoothingMeasuredWeight * measuredVdot` with the weights from
 * `FITNESS_CONFIG` (0.7 / 0.3), unrounded (DR-37). The result is never rounded, clamped or
 * silently coerced.
 *
 * Deciding *what* counts as a race or a qualifying hard effort is Phase 4/6/8 work: this function
 * takes the flag and the measured number as given.
 *
 * @throws {RangeError} when either VDOT is not a finite number or is not positive — naming the
 * argument and the offending value — including when `isRace` is true (a replace still takes a real
 * measurement).
 */
export function smoothVdot(oldVdot: number, measuredVdot: number, isRace: boolean): number {
  assertPositiveFinite('oldVdot', oldVdot);
  assertPositiveFinite('measuredVdot', measuredVdot);

  if (isRace === true) {
    return measuredVdot;
  }

  return (
    FITNESS_CONFIG.smoothingOldWeight * oldVdot +
    FITNESS_CONFIG.smoothingMeasuredWeight * measuredVdot
  );
}

/** REQ-F04-2 step 2/3: highest VDOT, then the later date, then the earlier index. */
function keepHigherVdot(best: MeasuredResult | null, candidate: MeasuredResult): MeasuredResult {
  if (best === null) {
    return candidate;
  }
  if (candidate.vdot !== best.vdot) {
    return candidate.vdot > best.vdot ? candidate : best;
  }
  if (candidate.day !== best.day) {
    return candidate.day > best.day ? candidate : best;
  }
  return candidate.index < best.index ? candidate : best;
}

/** REQ-F04-2 step 4: the later date, then the higher VDOT, then the earlier index. */
function keepMoreRecent(best: MeasuredResult | null, candidate: MeasuredResult): MeasuredResult {
  if (best === null) {
    return candidate;
  }
  if (candidate.day !== best.day) {
    return candidate.day > best.day ? candidate : best;
  }
  if (candidate.vdot !== best.vdot) {
    return candidate.vdot > best.vdot ? candidate : best;
  }
  return candidate.index < best.index ? candidate : best;
}

/** REQ-F04-4: a smoothing input is a finite, positive VDOT on both sides. */
function assertPositiveFinite(name: string, value: number): void {
  if (!Number.isFinite(value)) {
    throw new RangeError(`Expected ${name} to be a finite number, received ${value}`);
  }
  if (value <= 0) {
    throw new RangeError(`Expected ${name} to be greater than 0, received ${value}`);
  }
}

/**
 * The day number of a local calendar date (REQ-F04-3), validated component by component.
 *
 * The string must match the grammar exactly (two-digit month and day, no time part), the year must
 * be in `[MIN_YEAR, MAX_YEAR]`, the month in `[1, MONTHS_PER_YEAR]` and the day in the length of
 * that month for that year — so `2026-02-30` is rejected instead of becoming March 2, and
 * `2024-02-29` is accepted. The number returned is the count of days since `0001-01-01`, which
 * makes a comparison or a difference a single subtraction.
 */
function dayNumberOf(value: string): number {
  const match = LOCAL_DATE_PATTERN.exec(value);

  if (match === null) {
    throw new RangeError(`Expected a local calendar date as YYYY-MM-DD, received ${value}`);
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (year < MIN_YEAR || year > MAX_YEAR) {
    throw new RangeError(
      `Expected a local calendar date as YYYY-MM-DD with a year from ${MIN_YEAR} to ` +
        `${MAX_YEAR}, received ${value}`,
    );
  }

  if (month < 1 || month > MONTHS_PER_YEAR) {
    throw new RangeError(
      `Expected a local calendar date as YYYY-MM-DD with a month from 1 to ` +
        `${MONTHS_PER_YEAR}, received ${value}`,
    );
  }

  const monthLength = lengthOfMonth(year, month);
  if (day < FIRST_DAY_OF_MONTH || day > monthLength) {
    throw new RangeError(
      `Expected a local calendar date as YYYY-MM-DD with a day from 1 to ${monthLength} ` +
        `for month ${month} of ${year}, received ${value}`,
    );
  }

  return (
    daysBeforeYear(year) +
    DAYS_BEFORE_MONTH[month - 1] +
    (month > FEBRUARY && isLeapYear(year) ? 1 : 0) +
    (day - FIRST_DAY_OF_MONTH)
  );
}

/** The Gregorian leap rule (REQ-F04-3): divisible by four, unless by a hundred, unless by 400. */
function isLeapYear(year: number): boolean {
  const divisibleByFour = year % OLYMPIAD_YEARS === 0;
  const divisibleByHundred = year % CENTURY_YEARS === 0;
  const divisibleByFourHundred = year % LEAP_CYCLE_YEARS === 0;

  return divisibleByFour && (!divisibleByHundred || divisibleByFourHundred);
}

/** Days in `month` of `year`, February included. */
function lengthOfMonth(year: number, month: number): number {
  if (month === FEBRUARY) {
    return isLeapYear(year) ? FEBRUARY_DAYS_IN_LEAP_YEAR : FEBRUARY_DAYS;
  }

  return DAYS_IN_MONTH[month - 1];
}

/** Days in every complete year before `year`, with the leap rule applied to each. */
function daysBeforeYear(year: number): number {
  const completeYears = year - 1;

  return (
    completeYears * DAYS_PER_COMMON_YEAR +
    Math.floor(completeYears / OLYMPIAD_YEARS) -
    Math.floor(completeYears / CENTURY_YEARS) +
    Math.floor(completeYears / LEAP_CYCLE_YEARS)
  );
}
