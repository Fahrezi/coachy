import type { Rule } from '../types';
import {
  emptyResult,
  finalizeResult,
  hasMatchingActivity,
  isLongSession,
  isPastWithinDays,
  isReviewedAsSkipped,
  makeAdvice,
  makeDraft,
  nextFutureWeekNo,
  parseNow,
  plannedSessionEntries,
  RULE_THRESHOLDS,
  sortedActivities,
  sortedRunReviews,
} from './rule-helpers';

/** R03 missed_long: a planned long run in the last 7 days had no matching run. */
export const R03: Rule = {
  id: 'R03',
  code: 'missed_long',
  why: 'The long run builds endurance; after a missed long run, repeat the previous long-run distance before growing it again.',
  evaluate(context) {
    const { localDate: nowDate } = parseNow(context);
    const activities = sortedActivities(context, nowDate);
    const reviews = sortedRunReviews(context, nowDate);
    const longEntries = plannedSessionEntries(context).filter(({ session }) =>
      isLongSession(session),
    );
    const missed = longEntries.filter(
      ({ session }) =>
        isPastWithinDays(session.date, nowDate, RULE_THRESHOLDS.recentWindowDays) &&
        !hasMatchingActivity(session, activities) &&
        !isReviewedAsSkipped(session, reviews),
    );
    if (missed.length === 0) {
      return emptyResult();
    }

    const advice = missed.map(({ session }) =>
      makeAdvice(
        R03,
        'warn',
        `A planned long run on ${session.date} was missed. Repeat your previous long-run distance before building it again.`,
        session.date,
        session.id,
        null,
      ),
    );
    const latest = missed[missed.length - 1];
    const previousLong = [...longEntries]
      .filter(({ session }) => session.date < latest.session.date)
      .at(-1);
    const sourceMeters =
      previousLong === undefined
        ? latest.session.plannedDistanceM
        : previousLong.session.plannedDistanceM;
    const distanceKm = Math.max(0, Math.round((sourceMeters / 1000) * 10) / 10);
    const adjustment = makeDraft(
      R03,
      'repeat_week',
      { scope: 'long', distanceKm },
      `Long run on ${latest.session.date} was missed; repeat the previous long-run distance of ${distanceKm} km.`,
      nextFutureWeekNo(context, nowDate),
    );
    return finalizeResult(advice, [adjustment]);
  },
};
