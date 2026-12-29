import { RULES, type RuleSeverity } from '@coach/coach-engine';
import type { Adjustment, PlannedTarget } from '@coach/shared';

import { formatDistanceKm, formatNumber, formatPace, type DistanceUnits } from '../ui/formatters';
import { formatUiText, UI_TRANSLATION_EN } from '../ui/translation';
import type { DiffValue } from './diff';

/**
 * Display formatting for advice, adjustments and their diffs (REQ-F03-6, REQ-F03-9).
 *
 * Every string lives in `ui/translation.ts`; the rule's plain-English `why` comes read-only from
 * the engine's `RULES` registry, so the UI never re-implements a rule message. Every function is
 * total: a missing or unexpected param falls back to the adjustment type label, never throws.
 */
const TEXT = UI_TRANSLATION_EN;

type ParamValue = string | number | boolean | null;
type Params = Readonly<Record<string, ParamValue>>;

/** The plain-English `why` of a rule id, or `null` when the registry does not know the id. */
export function ruleWhy(ruleId: string | null): string | null {
  if (ruleId === null) {
    return null;
  }

  return RULES.find((rule) => rule.id === ruleId)?.why ?? null;
}

/** The severity as a word (never colour alone). */
export function severityWord(severity: RuleSeverity): string {
  return TEXT.engine.severities[severity];
}

/** The severity icon, paired with the severity word in every rendering. */
export function severityIcon(severity: RuleSeverity): string {
  return TEXT.engine.severityIcons[severity];
}

/** The human label of an adjustment type. */
export function adjustmentTypeLabel(type: string): string {
  const labels = TEXT.engine.adjustmentTypes as Readonly<Record<string, string | undefined>>;

  return labels[type] ?? type;
}

function numberParam(params: Params, keys: readonly string[]): number | null {
  for (const key of keys) {
    const value = params[key];

    if (typeof value === 'number' && Number.isFinite(value)) {
      return value;
    }
  }

  return null;
}

function stringParam(params: Params, keys: readonly string[]): string | null {
  for (const key of keys) {
    const value = params[key];

    if (typeof value === 'string' && value !== '') {
      return value;
    }
  }

  return null;
}

/** A one-line human summary of an adjustment: its type plus the params that matter. */
export function adjustmentSummary(adjustment: Adjustment): string {
  const params = adjustment.params as Params;
  const summaries = TEXT.engine.summaries;
  const week = adjustment.targetWeekNo === null ? null : String(adjustment.targetWeekNo);

  switch (adjustment.type) {
    case 'repeat_week':
      return week === null ? summaries.repeatWeekAny : formatUiText(summaries.repeatWeek, { week });

    case 'adjust_pace': {
      const seconds = numberParam(params, ['slowBySecondsPerKm']);
      if (seconds === null) {
        return adjustmentTypeLabel(adjustment.type);
      }
      const weeks = numberParam(params, ['weeks']);

      return weeks === null
        ? formatUiText(summaries.adjustPace, { seconds: String(seconds) })
        : formatUiText(summaries.adjustPaceWeeks, {
            seconds: String(seconds),
            weeks: String(weeks),
          });
    }

    case 'reduce_volume': {
      const pct = numberParam(params, ['pct', 'percentage', 'percent']);

      return pct === null
        ? adjustmentTypeLabel(adjustment.type)
        : formatUiText(summaries.reduceVolume, { pct: String(pct) });
    }

    case 'extend_recovery':
      return week === null
        ? summaries.extendRecoveryAny
        : formatUiText(summaries.extendRecovery, { week });

    case 'swap_days':
      return summaries.swapDays;

    case 'swap_quality_for_easy':
      return summaries.swapQuality;

    case 'add_rest_day':
      return summaries.addRestDay;

    case 'strength_increase_weight': {
      const exercise = stringParam(params, ['exerciseId', 'exercise_id', 'exercise']);
      const kg = numberParam(params, ['weightKg', 'weight_kg', 'kg']);

      return exercise !== null && kg !== null
        ? formatUiText(summaries.strengthIncrease, { exercise, kg: String(kg) })
        : summaries.strengthIncreaseAny;
    }

    case 'strength_add_set': {
      const exercise = stringParam(params, ['exerciseId', 'exercise_id', 'exercise']);

      return exercise === null
        ? summaries.strengthAddSetAny
        : formatUiText(summaries.strengthAddSet, { exercise });
    }

    case 'strength_hold': {
      const exercise = stringParam(params, ['exerciseId', 'exercise_id', 'exercise']);

      return exercise === null
        ? summaries.strengthHoldAny
        : formatUiText(summaries.strengthHold, { exercise });
    }

    case 'strength_reduce': {
      const exercise = stringParam(params, ['exerciseId', 'exercise_id', 'exercise']);
      const pct = numberParam(params, ['reducePct', 'pct', 'percentage', 'percent']);

      return exercise !== null && pct !== null
        ? formatUiText(summaries.strengthReduce, { exercise, pct: String(pct) })
        : summaries.strengthReduceAny;
    }

    case 'strength_move_earlier': {
      const days =
        numberParam(params, ['daysEarlier', 'days', 'shiftDays', 'earlierDays', 'byDays']) ?? 1;

      return formatUiText(summaries.strengthMove, { days: String(days) });
    }

    default:
      return adjustmentTypeLabel(adjustment.type);
  }
}

/** The flat params of an adjustment as `key: value` rows (every value rendered as text). */
export function adjustmentParamRows(
  adjustment: Adjustment,
): readonly { readonly key: string; readonly value: string }[] {
  const params = adjustment.params as Params;

  return Object.keys(params)
    .sort()
    .map((key) => ({ key, value: paramText(params[key] ?? null) }));
}

function paramText(value: ParamValue): string {
  if (value === null) {
    return TEXT.engine.none;
  }
  if (typeof value === 'boolean') {
    return value ? TEXT.engine.yes : TEXT.engine.no;
  }

  return String(value);
}

function isTargetList(value: DiffValue): value is readonly PlannedTarget[] {
  return Array.isArray(value);
}

/**
 * A plan token rendered for people: `current_race` reads `current race` (and `easy` stays
 * `easy`). Only the separators change; an all-separator label is returned unchanged.
 */
export function formatPlanLabel(label: string): string {
  const spaced = label.replace(/[_-]+/g, ' ').trim();

  return spaced === '' ? label : spaced;
}

function targetText(target: PlannedTarget): string {
  return target.paceSecPerKm === null
    ? formatPlanLabel(target.label)
    : formatUiText(TEXT.engine.paceValue, {
        label: formatPlanLabel(target.label),
        pace: formatPace(target.paceSecPerKm),
      });
}

/** One diff side as display text: distances, paces and booleans are formatted, text is text. */
export function formatDiffValue(
  field: string,
  value: DiffValue,
  units: DistanceUnits = 'metric',
): string {
  if (value === null) {
    return TEXT.engine.none;
  }

  if (isTargetList(value)) {
    if (value.length === 0) {
      return TEXT.engine.none;
    }

    return value.map(targetText).join(', ');
  }

  if (typeof value === 'boolean') {
    return value ? TEXT.engine.yes : TEXT.engine.no;
  }

  if (typeof value === 'number') {
    if (field === 'plannedDistanceM') {
      return formatDistanceKm(value, units);
    }
    if (field === 'plannedKm') {
      return formatUiText(TEXT.engine.kmValue, { value: formatNumber(value, 1) });
    }

    return formatNumber(value, 2);
  }

  return value === '' ? TEXT.engine.none : value;
}

/** The translated label of a diff field (`plannedKm`, `targets`, …); unknown fields stay raw. */
export function diffFieldLabel(field: string): string {
  const labels = TEXT.engine.diffFields as Readonly<Record<string, string | undefined>>;

  return labels[field] ?? field;
}
