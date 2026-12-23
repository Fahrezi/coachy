import type { Rule } from '../types';
import {
  classifyActivity,
  easyHrCeiling,
  emptyResult,
  finalizeResult,
  isWithinTrailingDays,
  makeAdvice,
  matchSessionForActivity,
  parseNow,
  plannedSessionEntries,
  RULE_THRESHOLDS,
  sortedActivities,
} from './rule-helpers';

function averageHr(activity: { avgHr: number | null }): number | null {
  return typeof activity.avgHr === 'number' && Number.isFinite(activity.avgHr)
    ? activity.avgHr
    : null;
}

/** R04 easy_hr_high: easy-run average HR sits above the calibrated easy ceiling. */
export const R04: Rule = {
  id: 'R04',
  code: 'easy_hr_high',
  why: 'Easy runs above your calibrated easy heart-rate ceiling turn easy days into hidden hard days and blunt your recovery.',
  evaluate(context) {
    const ceiling = easyHrCeiling(context.profile);
    if (ceiling === null) {
      return emptyResult();
    }
    const { localDate: nowDate } = parseNow(context);
    const entries = plannedSessionEntries(context);
    const easyRuns = sortedActivities(context, nowDate).filter(
      ({ activity }) => classifyActivity(activity, entries) === 'easy',
    );
    if (easyRuns.length === 0) {
      return emptyResult();
    }

    const advice = [];
    const lastTwo = easyRuns.slice(-2);
    const concreteRuns = lastTwo.filter(({ activity }) => averageHr(activity) !== null);
    if (
      lastTwo.length === 2 &&
      concreteRuns.length === 2 &&
      lastTwo.every(({ activity }) => (averageHr(activity) as number) > ceiling)
    ) {
      const latest = lastTwo[lastTwo.length - 1];
      const matched = matchSessionForActivity(latest.activity, entries);
      advice.push(
        makeAdvice(
          R04,
          'warn',
          `Your average heart rate on the last 2 easy runs was above your calibrated easy ceiling of ${Math.round(ceiling)} bpm. Slow down until your breathing stays easy.`,
          nowDate,
          matched === null ? null : matched.id,
          latest.activity.id,
        ),
      );
    }

    const highRuns = easyRuns.filter(({ activity }) => {
      const hr = averageHr(activity);
      return hr !== null && hr > ceiling;
    });
    const recentHigh = highRuns.filter(({ date }) =>
      isWithinTrailingDays(date, nowDate, RULE_THRESHOLDS.easyHrRecoveryWindowDays),
    );
    if (recentHigh.length >= RULE_THRESHOLDS.easyHrRecoveryRunCount) {
      const latest = recentHigh[recentHigh.length - 1];
      const matched = matchSessionForActivity(latest.activity, entries);
      advice.push(
        makeAdvice(
          R04,
          'info',
          `Easy-run heart rate was high on ${recentHigh.length} easy runs in the last 3 weeks. Consider bringing your next recovery week forward.`,
          nowDate,
          matched === null ? null : matched.id,
          latest.activity.id,
        ),
      );
    }

    return advice.length === 0 ? emptyResult() : finalizeResult(advice, []);
  },
};
