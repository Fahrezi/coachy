import type { Rule } from '../types';
import {
  emptyResult,
  finalizeResult,
  makeAdvice,
  matchSessionForActivity,
  parseNow,
  plannedSessionEntries,
  RULE_THRESHOLDS,
  sortedActivities,
} from './rule-helpers';

/** R09 fueling_reminder: a long run of at least 18 km prompts a fueling reminder. */
export const R09: Rule = {
  id: 'R09',
  code: 'fueling_reminder',
  why: 'Long runs of 18 km or more need practiced fueling and hydration so race day holds no surprises.',
  evaluate(context) {
    const { localDate: nowDate } = parseNow(context);
    const entries = plannedSessionEntries(context);
    const thresholdM = RULE_THRESHOLDS.fuelingLongRunKm * 1000;
    const longRuns = sortedActivities(context, nowDate)
      .filter(({ activity }) => activity.distanceM >= thresholdM)
      .slice(-1);
    if (longRuns.length === 0) {
      return emptyResult();
    }

    const latest = longRuns[0];
    const matched = matchSessionForActivity(latest.activity, entries);
    const km = latest.activity.distanceM / 1000;
    const advice = makeAdvice(
      R09,
      'info',
      `Your long run reached ${km.toFixed(1)} km. Practise fueling and hydration during runs of ${RULE_THRESHOLDS.fuelingLongRunKm} km or more, and avoid new foods before key runs.`,
      latest.activity.localDate,
      matched === null ? null : matched.id,
      latest.activity.id,
    );
    return finalizeResult([advice], []);
  },
};
