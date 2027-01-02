import {
  durationPartsFromSeconds,
  emptyDurationParts,
  isDurationPartsBlank,
  parseDurationParts,
  type DurationParts,
} from '../components/form/duration';
import { goalInputSchema } from './schemas';
import type { GoalInput } from './types';

/**
 * The step 1 goal form model (REQ-F02-2).
 *
 * Values live as strings while typing (duration fields as hours / minutes / seconds parts);
 * parsing builds a `GoalInput` and validation delegates every bound to the shared `goalSchema`
 * (via `goalInputSchema`). The saved record still stores seconds only.
 */
export type DistancePreset = '' | '5000' | '10000' | '21097.5' | '42195' | 'custom';

export const GOAL_DISTANCE_PRESETS: readonly {
  readonly value: DistancePreset;
  readonly key: 'fiveK' | 'tenK' | 'half' | 'marathon';
}[] = Object.freeze([
  { value: '5000', key: 'fiveK' },
  { value: '10000', key: 'tenK' },
  { value: '21097.5', key: 'half' },
  { value: '42195', key: 'marathon' },
]);

export interface GoalFormValues {
  readonly distancePreset: DistancePreset;
  readonly customDistance: string;
  readonly time: DurationParts;
  readonly raceDate: string;
  readonly bGoalTime: DurationParts;
}

export type GoalErrorCode = 'distance' | 'time' | 'raceDate' | 'bGoal' | 'bGoalSlower' | 'goal';

export type GoalValidationResult =
  | { readonly ok: true; readonly input: GoalInput }
  | { readonly ok: false; readonly errors: readonly GoalErrorCode[] };

export function emptyGoalForm(): GoalFormValues {
  return {
    distancePreset: '',
    customDistance: '',
    time: emptyDurationParts(),
    raceDate: '',
    bGoalTime: emptyDurationParts(),
  };
}

export function goalFormFromInput(input: GoalInput): GoalFormValues {
  const preset = GOAL_DISTANCE_PRESETS.find(
    (candidate) => Math.abs(Number(candidate.value) - input.distance_m) < 0.01,
  );

  return {
    distancePreset: preset === undefined ? 'custom' : preset.value,
    customDistance: preset === undefined ? String(input.distance_m) : '',
    time: durationPartsFromSeconds(input.time_s),
    raceDate: input.raceDate,
    bGoalTime:
      input.bGoalTimeS === undefined
        ? emptyDurationParts()
        : durationPartsFromSeconds(input.bGoalTimeS),
  };
}

function parseCustomDistance(text: string): number | null {
  const trimmed = text.trim();

  if (trimmed === '' || !/^\d+(?:\.\d+)?$/.test(trimmed)) {
    return null;
  }

  const value = Number(trimmed);

  return Number.isFinite(value) ? value : null;
}

function firstGoalError(path: readonly unknown[]): GoalErrorCode {
  const head = path.length === 0 ? '' : String(path[0]);

  switch (head) {
    case 'distance_m':
      return 'distance';
    case 'time_s':
      return 'time';
    case 'raceDate':
      return 'raceDate';
    case 'bGoalTimeS':
      return 'bGoal';
    default:
      return 'goal';
  }
}

export function validateGoalForm(values: GoalFormValues): GoalValidationResult {
  const errors: GoalErrorCode[] = [];
  const distance_m =
    values.distancePreset === 'custom'
      ? parseCustomDistance(values.customDistance)
      : values.distancePreset === ''
        ? null
        : Number(values.distancePreset);
  const time_s = parseDurationParts(values.time);
  const raceDate = values.raceDate.trim();
  const bGoalBlank = isDurationPartsBlank(values.bGoalTime);
  const bGoalTimeS = bGoalBlank ? undefined : parseDurationParts(values.bGoalTime);

  if (distance_m === null) {
    errors.push('distance');
  }

  if (time_s === null) {
    errors.push('time');
  }

  if (raceDate === '') {
    errors.push('raceDate');
  }

  if (!bGoalBlank && bGoalTimeS === null) {
    errors.push('bGoal');
  }

  if (time_s !== null && bGoalTimeS !== null && bGoalTimeS !== undefined && bGoalTimeS <= time_s) {
    errors.push('bGoalSlower');
  }

  if (errors.length > 0 || distance_m === null || time_s === null || bGoalTimeS === null) {
    return { ok: false, errors };
  }

  const candidate = {
    distance_m,
    time_s,
    raceDate,
    ...(bGoalTimeS === undefined ? {} : { bGoalTimeS }),
  };
  const parsed = goalInputSchema.safeParse(candidate);

  if (!parsed.success) {
    return {
      ok: false,
      errors: [...new Set(parsed.error.issues.map((issue) => firstGoalError(issue.path)))],
    };
  }

  return { ok: true, input: parsed.data };
}
