import { formatDuration, isValidLocalDate, parseDuration, type Weekday } from '@coach/shared';

import {
  durationPartsFromSeconds,
  emptyDurationParts,
  parseDurationParts,
  type DurationParts,
} from '../components/form/duration';
import { fitnessProfileInputSchema } from '../onboarding/schemas';
import type { FitnessProfileInput } from '../onboarding/types';

/**
 * The shared fitness-profile form model (REQ-F02-3, REQ-F02-10).
 *
 * Inputs hold strings while the user types; parsing and validation are pure and delegate every
 * range, weekday-uniqueness and enum rule to the shared `fitnessProfileSchema` (via
 * `fitnessProfileInputSchema`). Required fields start empty (no anchoring).
 */
export const WEEKDAYS: readonly Weekday[] = Object.freeze([
  'mon',
  'tue',
  'wed',
  'thu',
  'fri',
  'sat',
  'sun',
]);

export const RESULT_DISTANCE_PRESETS = Object.freeze([
  { value: '5000', key: 'fiveK' },
  { value: '10000', key: 'tenK' },
  { value: '21097.5', key: 'half' },
  { value: '42195', key: 'full' },
] as const);

export function distancePresetForMeters(meters: number): string {
  if (Math.abs(meters - 5000) < 0.5) {
    return '5000';
  }

  if (Math.abs(meters - 10000) < 0.5) {
    return '10000';
  }

  if (Math.abs(meters - 21097.5) < 0.5) {
    return '21097.5';
  }

  if (Math.abs(meters - 42195) < 0.5) {
    return '42195';
  }

  return 'custom';
}

export interface ResultRowValues {
  readonly distancePreset: string;
  readonly distance: string;
  readonly time: DurationParts;
  readonly date: string;
  readonly allOut: boolean;
}

export type InjuryHistoryValue = '' | 'none' | 'minor' | 'recurring';

export interface ProfileFormValues {
  readonly results: readonly ResultRowValues[];
  readonly longestRecentRunKm: string;
  readonly avgWeeklyKm4w: string;
  readonly experienceMonths: string;
  readonly injuryHistory: InjuryHistoryValue;
  readonly restingHr: string;
  readonly maxHr: string;
  readonly age: string;
  readonly runDays: readonly Weekday[];
  readonly strengthDays: readonly Weekday[];
}

export type ProfileErrorCode =
  | 'resultsRequired'
  | 'resultDistance'
  | 'resultTime'
  | 'resultDate'
  | 'longestRun'
  | 'weeklyKm'
  | 'experience'
  | 'injury'
  | 'heartRate'
  | 'age'
  | 'days'
  | 'profile';

export interface ProfileError {
  readonly code: ProfileErrorCode;
  readonly index?: number;
}

export type ProfileValidationResult =
  | { readonly ok: true; readonly input: FitnessProfileInput }
  | { readonly ok: false; readonly errors: readonly ProfileError[] };

export function emptyResultRow(): ResultRowValues {
  return {
    distancePreset: '',
    distance: '',
    time: emptyDurationParts(),
    date: '',
    allOut: false,
  };
}

export function emptyProfileForm(): ProfileFormValues {
  return {
    results: [emptyResultRow()],
    longestRecentRunKm: '',
    avgWeeklyKm4w: '',
    experienceMonths: '',
    injuryHistory: '',
    restingHr: '',
    maxHr: '',
    age: '',
    runDays: [],
    strengthDays: [],
  };
}

/** Format whole seconds as the `HH:MM:SS` value a time input expects. */
export function formatTimeInput(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) {
    return '';
  }

  const whole = Math.round(seconds);
  const hours = Math.floor(whole / 3600);
  const minutes = Math.floor((whole % 3600) / 60);
  const secs = whole % 60;

  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(
    secs,
  ).padStart(2, '0')}`;
}

/**
 * Parse a time-picker value into whole seconds. Accepts `H:MM:SS` (hours may be 1-3 digits) and
 * the `HH:MM` form a time input produces when seconds are zero. Returns `null` when invalid.
 */
export function parseTimeText(text: string): number | null {
  if (typeof text !== 'string') {
    return null;
  }

  const trimmed = text.trim();

  if (trimmed === '') {
    return null;
  }

  const hoursMinutesSeconds = /^(\d{1,3}):([0-5]\d):([0-5]\d)$/.exec(trimmed);

  if (hoursMinutesSeconds !== null) {
    const hours = Number(hoursMinutesSeconds[1]);
    const minutes = Number(hoursMinutesSeconds[2]);
    const seconds = Number(hoursMinutesSeconds[3]);

    return hours * 3600 + minutes * 60 + seconds;
  }

  const hoursMinutes = /^(\d{1,3}):([0-5]\d)$/.exec(trimmed);

  if (hoursMinutes !== null) {
    return Number(hoursMinutes[1]) * 3600 + Number(hoursMinutes[2]) * 60;
  }

  return parseDuration(trimmed);
}

/** A display string for an optional whole-second time value. */
export function formatTimeDisplay(seconds: number | null | undefined): string {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds) || seconds < 0) {
    return '—';
  }

  try {
    return formatDuration(seconds);
  } catch {
    return '—';
  }
}

function parseDecimalText(text: string): number | null {
  const trimmed = text.trim();

  if (trimmed === '' || !/^\d+(?:\.\d+)?$/.test(trimmed)) {
    return null;
  }

  const value = Number(trimmed);

  return Number.isFinite(value) ? value : null;
}

function parseWholeText(text: string): number | null {
  const trimmed = text.trim();

  if (trimmed === '' || !/^\d+$/.test(trimmed)) {
    return null;
  }

  const value = Number(trimmed);

  return Number.isSafeInteger(value) ? value : null;
}

function firstProfileErrorCode(path: readonly unknown[]): ProfileErrorCode {
  const head = path.length === 0 ? '' : String(path[0]);

  switch (head) {
    case 'results':
      return 'resultDistance';
    case 'longestRecentRunKm':
      return 'longestRun';
    case 'avgWeeklyKm4w':
      return 'weeklyKm';
    case 'experienceMonths':
      return 'experience';
    case 'injuryHistory':
      return 'injury';
    case 'restingHr':
    case 'maxHr':
      return 'heartRate';
    case 'age':
      return 'age';
    case 'runDays':
    case 'strengthDays':
    case 'runsPerWeek':
      return 'days';
    default:
      return 'profile';
  }
}

/**
 * Validate the form values and build the profile input.
 *
 * Every field error is reported with a stable code the screen maps to a translation string; the
 * final shape, ranges and weekday uniqueness are checked by the shared schema.
 */
export function validateProfileForm(
  values: ProfileFormValues,
  options: { readonly requireResults?: boolean } = {},
): ProfileValidationResult {
  const requireResults = options.requireResults ?? true;
  const errors: ProfileError[] = [];

  if (requireResults && values.results.length === 0) {
    errors.push({ code: 'resultsRequired' });
  }

  const results: FitnessProfileInput['results'] = [];

  values.results.forEach((row, index) => {
    const distance = parseDecimalText(row.distance);
    const time = parseDurationParts(row.time);

    if (distance === null || distance <= 0) {
      errors.push({ code: 'resultDistance', index });
    }

    if (time === null || time <= 0 || !Number.isInteger(time)) {
      errors.push({ code: 'resultTime', index });
    }

    if (!isValidLocalDate(row.date.trim())) {
      errors.push({ code: 'resultDate', index });
    }

    if (distance !== null && time !== null && isValidLocalDate(row.date.trim())) {
      results.push({
        distance_m: distance,
        time_s: time,
        date: row.date.trim(),
        allOut: row.allOut,
      });
    }
  });

  const longestRecentRunKm = parseDecimalText(values.longestRecentRunKm);

  if (longestRecentRunKm === null) {
    errors.push({ code: 'longestRun' });
  }

  const avgWeeklyKm4w = parseDecimalText(values.avgWeeklyKm4w);

  if (avgWeeklyKm4w === null) {
    errors.push({ code: 'weeklyKm' });
  }

  const monthsText = values.experienceMonths.trim();
  const months = monthsText === '' ? 0 : parseWholeText(monthsText);

  if (months === null) {
    errors.push({ code: 'experience' });
  }

  if (values.injuryHistory === '') {
    errors.push({ code: 'injury' });
  }

  const restingHr = values.restingHr.trim() === '' ? null : parseWholeText(values.restingHr);
  const maxHr = values.maxHr.trim() === '' ? null : parseWholeText(values.maxHr);
  const age = values.age.trim() === '' ? null : parseWholeText(values.age);

  if (restingHr === null && values.restingHr.trim() !== '') {
    errors.push({ code: 'heartRate' });
  }

  if (maxHr === null && values.maxHr.trim() !== '') {
    errors.push({ code: 'heartRate' });
  }

  if (age === null && values.age.trim() !== '') {
    errors.push({ code: 'age' });
  }

  if (
    errors.length > 0 ||
    longestRecentRunKm === null ||
    avgWeeklyKm4w === null ||
    months === null ||
    values.injuryHistory === ''
  ) {
    return { ok: false, errors: dedupeErrors(errors) };
  }

  const candidate = {
    results,
    longestRecentRunKm,
    avgWeeklyKm4w,
    runsPerWeek: values.runDays.length,
    runDays: [...values.runDays],
    strengthDays: [...values.strengthDays],
    experienceMonths: months,
    injuryHistory: values.injuryHistory,
    ...(restingHr === null ? {} : { restingHr }),
    ...(maxHr === null ? {} : { maxHr }),
    ...(age === null ? {} : { age }),
  };
  const parsed = fitnessProfileInputSchema.safeParse(candidate);

  if (!parsed.success) {
    const schemaErrors = parsed.error.issues.map((issue) => ({
      code: firstProfileErrorCode(issue.path),
    }));

    return { ok: false, errors: dedupeErrors(schemaErrors) };
  }

  return { ok: true, input: parsed.data };
}

function dedupeErrors(errors: readonly ProfileError[]): ProfileError[] {
  const seen = new Set<string>();
  const unique: ProfileError[] = [];

  for (const error of errors) {
    const key = `${error.code}:${error.index ?? ''}`;

    if (!seen.has(key)) {
      seen.add(key);
      unique.push(error);
    }
  }

  return unique;
}

/** Fill the form from a saved profile input (used by Fitness and a resumed wizard). */
export function profileFormFromInput(input: FitnessProfileInput): ProfileFormValues {
  return {
    results: input.results.map((result) => ({
      distancePreset: distancePresetForMeters(result.distance_m),
      distance: String(result.distance_m),
      time: durationPartsFromSeconds(result.time_s),
      date: result.date,
      allOut: result.allOut,
    })),
    longestRecentRunKm: String(input.longestRecentRunKm),
    avgWeeklyKm4w: String(input.avgWeeklyKm4w),
    experienceMonths: input.experienceMonths === 0 ? '' : String(input.experienceMonths),
    injuryHistory: input.injuryHistory,
    restingHr: input.restingHr === undefined ? '' : String(input.restingHr),
    maxHr: input.maxHr === undefined ? '' : String(input.maxHr),
    age: input.age === undefined ? '' : String(input.age),
    runDays: [...input.runDays],
    strengthDays: [...input.strengthDays],
  };
}

/** Toggle one weekday in a list without ever creating a duplicate. */
export function toggleWeekday(days: readonly Weekday[], day: Weekday): Weekday[] {
  return days.includes(day) ? days.filter((value) => value !== day) : [...days, day];
}
