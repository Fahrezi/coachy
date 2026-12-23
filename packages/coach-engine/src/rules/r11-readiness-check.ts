import { equivalentTime, feasibility, vdotFromResult } from '@coach/fitness';

import type { Rule } from '../types';
import {
  emptyResult,
  finalizeResult,
  formatDuration,
  hasRaceOrTestMarker,
  isRaceOrTestSession,
  isWithinTrailingDays,
  makeAdvice,
  matchSessionForActivity,
  parseNow,
  plannedSessionEntries,
  RULE_THRESHOLDS,
  sortedActivities,
  tryLocalDateDayNumber,
} from './rule-helpers';

function labelForFeasibility(label: 'realistic' | 'ambitious' | 'unlikely'): string {
  if (label === 'realistic') {
    return 'on_track';
  }
  return label === 'ambitious' ? 'borderline' : 'off_track';
}

/** R11 readiness_check: a recent race/test result updates VDOT and checks the goal distance. */
export const R11: Rule = {
  id: 'R11',
  code: 'readiness_check',
  why: 'A race or time trial measures current fitness; comparing it with the goal shows whether the goal pace is on track.',
  evaluate(context) {
    const { localDate: nowDate } = parseNow(context);
    const entries = plannedSessionEntries(context);
    const results = sortedActivities(context, nowDate).filter(({ activity, date }) => {
      if (!isWithinTrailingDays(date, nowDate, RULE_THRESHOLDS.recentWindowDays)) {
        return false;
      }
      const matched = matchSessionForActivity(activity, entries);
      return (
        (matched !== null && isRaceOrTestSession(matched)) || hasRaceOrTestMarker(activity, matched)
      );
    });
    if (results.length === 0) {
      return emptyResult();
    }

    const planStarts = (context.plan?.weeks ?? [])
      .map((week) => tryLocalDateDayNumber(week.startDate))
      .filter((day): day is number => day !== null);
    const nowDay = tryLocalDateDayNumber(nowDate);
    const startDay = planStarts.length > 0 ? Math.min(...planStarts) : nowDay;
    const raceDay = tryLocalDateDayNumber(context.goal?.raceDate);
    if (nowDay === null || startDay === null || raceDay === null) {
      return emptyResult();
    }
    const weeksAvailable = Math.max(1, Math.ceil((raceDay - startDay) / 7));

    const advice = [];
    for (let index = results.length - 1; index >= 0; index -= 1) {
      const { activity, date } = results[index];
      const timeS =
        activity.movingTimeS > 0
          ? activity.movingTimeS
          : activity.elapsedTimeS !== undefined && activity.elapsedTimeS > 0
            ? activity.elapsedTimeS
            : null;
      if (timeS === null) {
        continue;
      }
      let vdot: number;
      let predicted: number;
      let label: string;
      try {
        vdot = vdotFromResult(activity.distanceM, timeS);
        predicted = equivalentTime(vdot, context.goal.distance_m);
        const status = feasibility(
          vdot,
          context.goal.distance_m,
          context.goal.time_s,
          weeksAvailable,
        );
        label = labelForFeasibility(status.label);
      } catch {
        continue;
      }
      const matched = matchSessionForActivity(activity, entries);
      advice.push(
        makeAdvice(
          R11,
          'info',
          `Recent race/test result checked: predicted goal time ${formatDuration(predicted)} (label: ${label}). Big fitness gains can be optimistic for newer runners, so treat this as a guide.`,
          date,
          matched === null ? null : matched.id,
          activity.id,
        ),
      );
      break;
    }

    return advice.length === 0 ? emptyResult() : finalizeResult(advice, []);
  },
};
