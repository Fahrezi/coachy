import type { Rule } from '../types';
import {
  activityPaceSecPerKm,
  addDays,
  emptyResult,
  fastestTargetPace,
  finalizeResult,
  isLongSession,
  isQualitySession,
  makeAdvice,
  matchSessionForActivity,
  parseNow,
  plannedSessionEntries,
  RULE_THRESHOLDS,
  sortedActivities,
  weekdayOf,
} from './rule-helpers';

/** R13 back_to_back: a slow Saturday quality run before a Sunday long run warns about fatigue. */
export const R13: Rule = {
  id: 'R13',
  code: 'back_to_back',
  why: 'A Saturday quality run slower than target already shows fatigue, and the Sunday long run right after it would stack more load on tired legs.',
  evaluate(context) {
    const { localDate: nowDate } = parseNow(context);
    const entries = plannedSessionEntries(context);
    const triggers: Array<{ activityId: string; plannedSessionId: string; date: string }> = [];

    for (const { activity } of sortedActivities(context, nowDate)) {
      if (weekdayOf(activity.localDate) !== 'sat') {
        continue;
      }
      const matched = matchSessionForActivity(activity, entries);
      if (matched === null || !isQualitySession(matched)) {
        continue;
      }
      const pace = activityPaceSecPerKm(activity);
      const target = fastestTargetPace(matched);
      if (pace === null || target === null) {
        continue;
      }
      if (!(pace - target > RULE_THRESHOLDS.backToBackMarginSecondsPerKm + 1e-9)) {
        continue;
      }
      const sundayDate = addDays(activity.localDate, 1);
      const sundayLong = entries.find(
        ({ session }) => session.date === sundayDate && isLongSession(session),
      );
      if (sundayLong === undefined) {
        continue;
      }
      triggers.push({
        activityId: activity.id,
        plannedSessionId: matched.id,
        date: activity.localDate,
      });
    }
    if (triggers.length === 0) {
      return emptyResult();
    }
    const latest = triggers[triggers.length - 1];
    const advice = makeAdvice(
      R13,
      'warn',
      `Saturday's quality run on ${latest.date} was slower than target by more than ${RULE_THRESHOLDS.backToBackMarginSecondsPerKm} s/km. Sunday's long run may feel harder, so keep it easy and consider shortening it.`,
      latest.date,
      latest.plannedSessionId,
      latest.activityId,
    );
    return finalizeResult([advice], []);
  },
};
