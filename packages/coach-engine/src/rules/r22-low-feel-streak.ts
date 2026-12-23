import { ENGINE_CONFIG } from '../config';
import { collectReadinessReviews, REVIEW_SERIES_THRESHOLDS } from '../readiness';
import type { Rule } from '../types';
import {
  emptyResult,
  finalizeResult,
  makeAdvice,
  makeDraft,
  nextFutureWeekNo,
  parseNow,
} from './rule-helpers';
import { trailingMatches } from './strength-helpers';

/**
 * R22 low_feel_streak: felt strength at or below the low-feel line on 3 consecutive reviews
 * (runs or strength, ordered by session date then id) warns and proposes an early recovery week.
 */
export const R22: Rule = {
  id: 'R22',
  code: 'low_feel_streak',
  why: 'Three low-strength reviews in a row mean the body is carrying fatigue; an early recovery week brings the feel back before the hard weeks.',
  evaluate(context) {
    const { localDate: nowDate } = parseNow(context);
    const lowFeel = ENGINE_CONFIG.review.readiness.lowFeel;
    const rated = collectReadinessReviews(context, nowDate).filter(
      (review) => review.feltStrength !== null,
    );
    const streak = trailingMatches(
      rated,
      (review) => review.feltStrength !== null && review.feltStrength <= lowFeel,
    );
    if (streak.length < REVIEW_SERIES_THRESHOLDS.lowFeelConsecutive) {
      return emptyResult();
    }

    const latest = streak[streak.length - 1];
    const advice = makeAdvice(
      R22,
      'warn',
      `Felt strength was ${lowFeel} or lower on ${streak.length} reviews in a row, up to ${latest.date}. Take a recovery week before the next hard block.`,
      latest.date,
      latest.plannedSessionId,
      latest.activityId,
    );
    const adjustment = makeDraft(
      R22,
      'extend_recovery',
      { factor: ENGINE_CONFIG.recoveryWeekFactorDefault },
      `Felt strength stayed low for ${streak.length} reviews; make the next week a recovery week.`,
      nextFutureWeekNo(context, nowDate),
    );
    return finalizeResult([advice], [adjustment]);
  },
};
