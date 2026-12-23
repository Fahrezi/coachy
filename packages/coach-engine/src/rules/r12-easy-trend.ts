import type { Rule } from '../types';
import {
  activityPaceSecPerKm,
  classifyActivity,
  daysBetween,
  emptyResult,
  finalizeResult,
  formatPace,
  makeAdvice,
  parseNow,
  plannedSessionEntries,
  RULE_THRESHOLDS,
  sortedActivities,
} from './rule-helpers';

interface TrendBucket {
  timeS: number;
  distanceKm: number;
  hrSum: number;
  hrCount: number;
}

function bucketOf(
  items: readonly { timeS: number; distanceKm: number; hr: number | null }[],
): TrendBucket {
  return items.reduce<TrendBucket>(
    (bucket, item) => ({
      timeS: bucket.timeS + item.timeS,
      distanceKm: bucket.distanceKm + item.distanceKm,
      hrSum: bucket.hrSum + (item.hr ?? 0),
      hrCount: bucket.hrCount + (item.hr === null ? 0 : 1),
    }),
    { timeS: 0, distanceKm: 0, hrSum: 0, hrCount: 0 },
  );
}

/** R12 easy_trend: weekly info comparing the recent 14 days of easy running with the prior 14. */
export const R12: Rule = {
  id: 'R12',
  code: 'easy_trend',
  why: 'Watching easy-run pace and heart rate over four weeks shows whether aerobic fitness is improving without changing the plan.',
  evaluate(context) {
    const { localDate: nowDate } = parseNow(context);
    const entries = plannedSessionEntries(context);
    const window = RULE_THRESHOLDS.easyTrendWindowDays;
    const recent: Array<{ timeS: number; distanceKm: number; hr: number | null }> = [];
    const prior: Array<{ timeS: number; distanceKm: number; hr: number | null }> = [];

    for (const { activity, date } of sortedActivities(context, nowDate)) {
      if (classifyActivity(activity, entries) !== 'easy') {
        continue;
      }
      if (activityPaceSecPerKm(activity) === null) {
        continue;
      }
      const age = daysBetween(date, nowDate);
      const item = {
        timeS: activity.movingTimeS,
        distanceKm: activity.distanceM / 1000,
        hr:
          typeof activity.avgHr === 'number' && Number.isFinite(activity.avgHr)
            ? activity.avgHr
            : null,
      };
      if (age >= 0 && age < window) {
        recent.push(item);
      } else if (age >= window && age < window * 2) {
        prior.push(item);
      }
    }
    if (recent.length === 0 || prior.length === 0) {
      return emptyResult();
    }
    const recentBucket = bucketOf(recent);
    const priorBucket = bucketOf(prior);
    if (recentBucket.distanceKm <= 0 || priorBucket.distanceKm <= 0) {
      return emptyResult();
    }
    const recentPace = recentBucket.timeS / recentBucket.distanceKm;
    const priorPace = priorBucket.timeS / priorBucket.distanceKm;
    const difference = priorPace - recentPace;
    const direction = Math.abs(difference) < 1 ? 'steady' : difference > 0 ? 'faster' : 'slower';
    let message = `Weekly easy-run trend: the last ${window} days averaged ${formatPace(recentPace)} versus ${formatPace(priorPace)} in the previous ${window} days (${direction}).`;
    if (recentBucket.hrCount > 0 && priorBucket.hrCount > 0) {
      const recentHr = Math.round(recentBucket.hrSum / recentBucket.hrCount);
      const priorHr = Math.round(priorBucket.hrSum / priorBucket.hrCount);
      message += ` Average easy HR ${recentHr} bpm versus ${priorHr} bpm.`;
    }
    const advice = makeAdvice(R12, 'info', message, nowDate);
    return finalizeResult([advice], []);
  },
};
