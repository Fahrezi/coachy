import type { Rule } from '../types';
import {
  emptyResult,
  finalizeResult,
  isWithinTrailingDays,
  makeAdvice,
  makeDraft,
  nextFutureWeekNo,
  parseNow,
  previousNonRecoveryPlanWeeks,
  RULE_THRESHOLDS,
  sortedActivities,
} from './rule-helpers';

/**
 * R01 volume_jump: the last 7 days of running are more than 110% of the average planned volume
 * of the previous four non-recovery plan weeks.
 */
export const R01: Rule = {
  id: 'R01',
  code: 'volume_jump',
  why: 'Weekly distance jumped by more than 10% over your recent four-week average, which is where most overuse injuries start.',
  evaluate(context) {
    const { localDate: nowDate } = parseNow(context);
    const weeks = previousNonRecoveryPlanWeeks(context, nowDate, 4);
    if (weeks.length < 4) {
      return emptyResult();
    }
    const averageKm =
      weeks.reduce((sum, week) => sum + (Number.isFinite(week.plannedKm) ? week.plannedKm : 0), 0) /
      weeks.length;
    if (averageKm <= 0) {
      return emptyResult();
    }

    const distanceKm =
      sortedActivities(context, nowDate)
        .filter(({ date }) => isWithinTrailingDays(date, nowDate, RULE_THRESHOLDS.recentWindowDays))
        .reduce((sum, { activity }) => sum + activity.distanceM, 0) / 1000;
    const thresholdKm = averageKm * RULE_THRESHOLDS.volumeJumpRatio;
    if (!(distanceKm > thresholdKm + 1e-9)) {
      return emptyResult();
    }

    const pct = Math.round((RULE_THRESHOLDS.volumeJumpRatio - 1) * 100);
    const advice = makeAdvice(
      R01,
      'warn',
      `The last 7 days covered ${distanceKm.toFixed(1)} km, more than ${pct}% above your recent weekly average of ${averageKm.toFixed(1)} km. Reduce volume next week and keep the easy runs easy.`,
      nowDate,
    );
    const adjustment = makeDraft(
      R01,
      'reduce_volume',
      { pct: RULE_THRESHOLDS.reduceVolumeDefaultPct },
      `Volume is above ${pct}% of the recent four-week average; reduce next week's volume by ${RULE_THRESHOLDS.reduceVolumeDefaultPct}%.`,
      nextFutureWeekNo(context, nowDate),
    );
    return finalizeResult([advice], [adjustment]);
  },
};
