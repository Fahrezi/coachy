import type { Rule } from '../types';
import {
  activityPaceSecPerKm,
  emptyResult,
  fastestTargetPace,
  finalizeResult,
  isQualitySession,
  makeAdvice,
  makeDraft,
  matchSessionForActivity,
  nextFutureWeekNo,
  parseNow,
  plannedSessionEntries,
  RULE_THRESHOLDS,
  sortedActivities,
} from './rule-helpers';

/** R05 quality_too_slow: two consecutive quality runs are more than 15 s/km slower than target. */
export const R05: Rule = {
  id: 'R05',
  code: 'quality_too_slow',
  why: 'Quality sessions consistently slower than their target mean the current paces are too aggressive, so a short slower block protects the workout purpose.',
  evaluate(context) {
    const { localDate: nowDate } = parseNow(context);
    const entries = plannedSessionEntries(context);
    const qualityRuns = sortedActivities(context, nowDate)
      .map(({ activity }) => {
        const session = matchSessionForActivity(activity, entries);
        if (session === null || !isQualitySession(session)) {
          return null;
        }
        return { activity, session };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);
    if (qualityRuns.length < 2) {
      return emptyResult();
    }

    const lastTwo = qualityRuns.slice(-2);
    const slow = lastTwo.map(({ activity, session }) => {
      const pace = activityPaceSecPerKm(activity);
      const target = fastestTargetPace(session);
      if (pace === null || target === null) {
        return null;
      }
      return { activity, session, pace, target, slowerBy: pace - target };
    });
    if (slow.some((item) => item === null)) {
      return emptyResult();
    }
    const concrete = slow as NonNullable<(typeof slow)[number]>[];
    const threshold = RULE_THRESHOLDS.qualitySlowSecondsPerKm;
    if (!concrete.every((item) => item.slowerBy > threshold + 1e-9)) {
      return emptyResult();
    }

    const latest = concrete[concrete.length - 1];
    const worst = Math.max(...concrete.map((item) => item.slowerBy));
    const advice = makeAdvice(
      R05,
      'warn',
      `The last 2 quality runs were slower than their target pace (up to ${Math.round(worst)} s/km too slow). Slow the quality target slightly and rebuild the pace gradually.`,
      latest.activity.localDate,
      latest.session.id,
      latest.activity.id,
    );
    const adjustment = makeDraft(
      R05,
      'adjust_pace',
      {
        slowBySecondsPerKm: RULE_THRESHOLDS.adjustPaceSlowBySecondsPerKm,
        weeks: RULE_THRESHOLDS.adjustPaceWeeks,
      },
      `Two consecutive quality runs were more than ${threshold} s/km slower than target; slow quality targets by ${RULE_THRESHOLDS.adjustPaceSlowBySecondsPerKm} s/km for ${RULE_THRESHOLDS.adjustPaceWeeks} weeks.`,
      nextFutureWeekNo(context, nowDate),
    );
    return finalizeResult([advice], [adjustment]);
  },
};
