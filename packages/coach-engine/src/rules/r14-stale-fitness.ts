import type { Rule } from '../types';
import {
  emptyResult,
  finalizeResult,
  localDateDayNumber,
  makeAdvice,
  parseNow,
  RULE_THRESHOLDS,
  tryLocalDateDayNumber,
} from './rule-helpers';

/** R14 stale_fitness: baseline is older than 8 weeks (or marked stale) and needs a time trial. */
export const R14: Rule = {
  id: 'R14',
  code: 'stale_fitness',
  why: 'Training paces built on an old race result drift away from current fitness; a time trial refreshes the baseline.',
  evaluate(context) {
    const { localDate: nowDate } = parseNow(context);
    const baseline = context.fitness?.baseline;
    if (baseline === undefined || baseline === null) {
      return emptyResult();
    }
    let stale = baseline.confidence === 'stale';
    if (!stale) {
      const nowDay = localDateDayNumber(nowDate, 'now');
      const resultDays: number[] = [];
      for (const result of context.profile?.results ?? []) {
        const day = tryLocalDateDayNumber(result.date);
        if (day !== null && day <= nowDay) {
          resultDays.push(day);
        }
      }
      if (resultDays.length === 0) {
        const baselineDay = tryLocalDateDayNumber(baseline.result?.date);
        if (baselineDay !== null && baselineDay <= nowDay) {
          resultDays.push(baselineDay);
        }
      }
      if (resultDays.length > 0) {
        const latestDay = Math.max(...resultDays);
        stale = nowDay - latestDay > RULE_THRESHOLDS.staleFitnessDays;
      }
    }
    if (!stale) {
      return emptyResult();
    }

    const advice = makeAdvice(
      R14,
      'info',
      'Your fitness baseline is older than 8 weeks. Do a 5K time trial to refresh your VDOT and training paces.',
      nowDate,
    );
    return finalizeResult([advice], []);
  },
};
