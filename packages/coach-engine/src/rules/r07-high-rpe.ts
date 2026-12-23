import type { Rule } from '../types';
import {
  compareStrings,
  emptyResult,
  finalizeResult,
  makeAdvice,
  parseNow,
  RULE_THRESHOLDS,
  sortedActivities,
  sortedRunReviews,
} from './rule-helpers';

interface RpeEntry {
  readonly date: string;
  readonly day: number;
  readonly rpe: number;
  readonly activityId: string | null;
  readonly plannedSessionId: string | null;
  readonly sortKey: string;
}

/** R07 high_rpe: RPE 9 once, or RPE 8 on two sessions within 5 days. */
export const R07: Rule = {
  id: 'R07',
  code: 'high_rpe',
  why: 'A very high perceived effort means the body is carrying fatigue, so the next session should be easier.',
  evaluate(context) {
    const { localDate: nowDate } = parseNow(context);
    const entries: RpeEntry[] = [];
    const activityWithRpe = new Set<string>();
    const activityRpeDates = new Set<string>();
    for (const item of sortedActivities(context, nowDate)) {
      const rpe = item.activity.rpe;
      if (typeof rpe !== 'number' || !Number.isFinite(rpe)) {
        continue;
      }
      activityWithRpe.add(item.activity.id);
      activityRpeDates.add(item.date);
      entries.push({
        date: item.date,
        day: item.day,
        rpe,
        activityId: item.activity.id,
        plannedSessionId: item.activity.plannedSessionId ?? null,
        sortKey: `${item.activity.startTime ?? ''}#${item.activity.id}`,
      });
    }
    for (const item of sortedRunReviews(context, nowDate)) {
      const rpe = item.review.rpe;
      if (typeof rpe !== 'number' || !Number.isFinite(rpe)) {
        continue;
      }
      if (
        item.review.activityId !== null &&
        item.review.activityId !== undefined &&
        activityWithRpe.has(item.review.activityId)
      ) {
        continue;
      }
      if (
        (item.review.activityId === null || item.review.activityId === undefined) &&
        activityRpeDates.has(item.date)
      ) {
        continue;
      }
      entries.push({
        date: item.date,
        day: item.day,
        rpe,
        activityId: item.review.activityId ?? null,
        plannedSessionId: item.review.plannedSessionId ?? null,
        sortKey: `${item.review.reviewedAt ?? ''}#${item.review.id}`,
      });
    }
    entries.sort(
      (left, right) => left.day - right.day || compareStrings(left.sortKey, right.sortKey),
    );

    const veryHard = entries.filter((entry) => entry.rpe >= RULE_THRESHOLDS.highRpeOnce);
    let trigger: RpeEntry | null = veryHard.length > 0 ? veryHard[veryHard.length - 1] : null;
    let message = '';
    if (trigger !== null) {
      message = `RPE ${trigger.rpe} was recorded on a recent session. Make your next session easier and keep it short if needed.`;
    } else {
      const high = entries.filter((entry) => entry.rpe >= RULE_THRESHOLDS.highRpePair);
      for (let index = 1; index < high.length; index += 1) {
        if (high[index].day - high[index - 1].day <= RULE_THRESHOLDS.highRpePairWindowDays) {
          trigger = high[index];
          message = `RPE ${RULE_THRESHOLDS.highRpePair} or higher was recorded on two sessions within ${RULE_THRESHOLDS.highRpePairWindowDays} days. Make your next session easier.`;
        }
      }
    }
    if (trigger === null) {
      return emptyResult();
    }

    const advice = makeAdvice(
      R07,
      'warn',
      message,
      trigger.date,
      trigger.plannedSessionId,
      trigger.activityId,
    );
    return finalizeResult([advice], []);
  },
};
