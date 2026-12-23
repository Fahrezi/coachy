import type { Rule } from '../types';
import {
  activityPaceSecPerKm,
  classifyActivity,
  emptyResult,
  finalizeResult,
  formatPace,
  makeAdvice,
  matchSessionForActivity,
  parseNow,
  plannedSessionEntries,
  RULE_THRESHOLDS,
  sortedActivities,
} from './rule-helpers';

/** R06 easy_too_fast: an easy or long run was faster than the fast end of the easy range. */
export const R06: Rule = {
  id: 'R06',
  code: 'easy_too_fast',
  why: 'Running easy days faster than your derived easy range adds fatigue without the benefit the easy day is meant to give.',
  evaluate(context) {
    const easyFast = context.fitness?.paces?.easyFast;
    if (typeof easyFast !== 'number' || !Number.isFinite(easyFast) || easyFast <= 0) {
      return emptyResult();
    }
    const { localDate: nowDate } = parseNow(context);
    const entries = plannedSessionEntries(context);
    const limit = easyFast - RULE_THRESHOLDS.easyTooFastMarginSecondsPerKm;
    const fastRuns = sortedActivities(context, nowDate)
      .filter(({ activity }) => {
        const kind = classifyActivity(activity, entries);
        if (kind !== 'easy' && kind !== 'long') {
          return false;
        }
        const pace = activityPaceSecPerKm(activity);
        return pace !== null && pace < limit;
      })
      .slice(-1);
    if (fastRuns.length === 0) {
      return emptyResult();
    }

    const latest = fastRuns[0];
    const pace = activityPaceSecPerKm(latest.activity) as number;
    const matched = matchSessionForActivity(latest.activity, entries);
    const advice = makeAdvice(
      R06,
      'warn',
      `Your easy/long run pace (${formatPace(pace)}) was faster than the easy-range limit of ${formatPace(limit)}. Slow down so easy days stay easy.`,
      latest.activity.localDate,
      matched === null ? null : matched.id,
      latest.activity.id,
    );
    return finalizeResult([advice], []);
  },
};
