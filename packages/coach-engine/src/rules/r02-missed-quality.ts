import type { Rule } from '../types';
import {
  emptyResult,
  finalizeResult,
  hasMatchingActivity,
  isPastWithinDays,
  isQualitySession,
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

/** R02 missed_quality: a planned quality session in the last 7 days had no matching run. */
export const R02: Rule = {
  id: 'R02',
  code: 'missed_quality',
  why: 'A missed quality session is best repeated next week rather than skipped forward, so the training stimulus is not lost.',
  evaluate(context) {
    const { localDate: nowDate } = parseNow(context);
    const activities = sortedActivities(context, nowDate);
    const reviews = sortedRunReviews(context, nowDate);
    const missed = plannedSessionEntries(context).filter(
      ({ session }) =>
        isQualitySession(session) &&
        isPastWithinDays(session.date, nowDate, RULE_THRESHOLDS.recentWindowDays) &&
        !hasMatchingActivity(session, activities) &&
        !isReviewedAsSkipped(session, reviews),
    );
    if (missed.length === 0) {
      return emptyResult();
    }

    const advice = missed.map(({ session }) =>
      makeAdvice(
        R02,
        'warn',
        `A planned quality session on ${session.date} was missed. Repeat the week instead of skipping the session forward.`,
        session.date,
        session.id,
        null,
      ),
    );
    const latest = missed[missed.length - 1];
    const adjustment = makeDraft(
      R02,
      'repeat_week',
      { scope: 'quality' },
      `Quality session on ${latest.session.date} was missed; repeat the week in the next future week.`,
      nextFutureWeekNo(context, nowDate),
    );
    return finalizeResult(advice, [adjustment]);
  },
};
