import { derivePainLevel } from '@coach/shared';

import type { Rule } from '../types';
import {
  emptyResult,
  finalizeResult,
  makeAdvice,
  makeDraft,
  nextFutureWeekNo,
  parseNow,
  RULE_THRESHOLDS,
  sortedActivities,
  sortedRunReviews,
} from './rule-helpers';

/** R08 pain: an activity pain flag or a derived pain review level emits an alert and volume cut. */
export const R08: Rule = {
  id: 'R08',
  code: 'pain',
  why: 'Training through pain raises the risk of injury; rest and a qualified professional if it repeats protect the rest of the plan.',
  evaluate(context) {
    const { localDate: nowDate } = parseNow(context);
    const events: Array<{
      date: string;
      day: number;
      activityId: string | null;
      plannedSessionId: string | null;
      order: string;
    }> = [];

    for (const item of sortedActivities(context, nowDate)) {
      if (item.activity.painFlag === true) {
        events.push({
          date: item.date,
          day: item.day,
          activityId: item.activity.id,
          plannedSessionId: item.activity.plannedSessionId ?? null,
          order: `${item.date}#a#${item.activity.id}`,
        });
      }
    }
    for (const item of sortedRunReviews(context, nowDate)) {
      const pain = Array.isArray(item.review.pain) ? item.review.pain : [];
      if (derivePainLevel(pain) === 'pain' || item.review.painLevel === 'pain') {
        events.push({
          date: item.date,
          day: item.day,
          activityId: item.review.activityId ?? null,
          plannedSessionId: item.review.plannedSessionId ?? null,
          order: `${item.date}#r#${item.review.id}`,
        });
      }
    }
    if (events.length === 0) {
      return emptyResult();
    }
    events.sort((left, right) => left.day - right.day || (left.order < right.order ? -1 : 1));
    const latest = events[events.length - 1];

    const advice = makeAdvice(
      R08,
      'alert',
      `Pain was recorded on a recent session. Rest, do not increase volume for ${RULE_THRESHOLDS.recentWindowDays} days, and see a qualified professional if the pain persists or repeats.`,
      latest.date,
      latest.plannedSessionId,
      latest.activityId,
    );
    const adjustment = makeDraft(
      R08,
      'reduce_volume',
      { pct: RULE_THRESHOLDS.reduceVolumeDefaultPct },
      `Pain was recorded; reduce the next week's volume by ${RULE_THRESHOLDS.reduceVolumeDefaultPct}%.`,
      nextFutureWeekNo(context, nowDate),
    );
    return finalizeResult([advice], [adjustment]);
  },
};
