import { REVIEW_TRANSLATION_EN } from '@coach/shared';

import {
  collectReadinessReviews,
  matchedSessionForReview,
  REVIEW_SERIES_THRESHOLDS,
} from '../readiness';
import type { ReadinessReview } from '../readiness';
import type { Rule } from '../types';
import {
  classifySession,
  compareStrings,
  emptyResult,
  finalizeResult,
  isWithinTrailingDays,
  makeAdvice,
  makeDraft,
  nextFutureWeekNo,
  parseNow,
  plannedSessionEntries,
} from './rule-helpers';
import type { PlannedSessionEntry } from './rule-helpers';

const SKIP_COMPLETIONS = new Set(['skipped', 'shortened']);

function reasonLabel(reason: string): string {
  const table = REVIEW_TRANSLATION_EN.completionReasons as Record<string, string | undefined>;
  return table[reason] ?? reason;
}

function isKeySession(review: ReadinessReview, entries: readonly PlannedSessionEntry[]): boolean {
  const matched = matchedSessionForReview(review, entries);
  if (matched === null) {
    return false;
  }
  const sessionClass = classifySession(matched);
  return sessionClass === 'quality' || sessionClass === 'long';
}

/**
 * R17 skip_pattern: the same completion reason on 3 skipped or shortened sessions in 4 weeks
 * earns a plain suggestion to move the session or shorten the plan, and a `repeat_week` draft
 * only when 2 key sessions (quality or long) were missed.
 */
export const R17: Rule = {
  id: 'R17',
  code: 'skip_pattern',
  why: 'The same reason blocking sessions week after week means the plan, not the willpower, needs to change.',
  evaluate(context) {
    const { localDate: nowDate } = parseNow(context);
    const entries = plannedSessionEntries(context);
    const recent = collectReadinessReviews(context, nowDate).filter(
      (review) =>
        review.source === 'run' &&
        review.completion !== null &&
        SKIP_COMPLETIONS.has(review.completion) &&
        review.completionReason !== null &&
        isWithinTrailingDays(review.date, nowDate, REVIEW_SERIES_THRESHOLDS.skipWindowDays),
    );

    const groups = new Map<string, ReadinessReview[]>();
    for (const review of recent) {
      const key = review.completionReason ?? '';
      const group = groups.get(key);
      if (group === undefined) {
        groups.set(key, [review]);
      } else {
        group.push(review);
      }
    }

    const qualifying = [...groups.entries()]
      .filter(([, group]) => group.length >= REVIEW_SERIES_THRESHOLDS.skipCount)
      .sort((left, right) => right[1].length - left[1].length || compareStrings(left[0], right[0]));
    if (qualifying.length === 0) {
      return emptyResult();
    }

    const weeks = Math.round(REVIEW_SERIES_THRESHOLDS.skipWindowDays / 7);
    const advice = qualifying.map(([reason, group]) => {
      const latest = group[group.length - 1];
      return makeAdvice(
        R17,
        'info',
        `${group.length} sessions in the last ${weeks} weeks were skipped or shortened because of "${reasonLabel(reason)}". Consider moving the session to another day or shortening the plan.`,
        latest.date,
        latest.plannedSessionId,
        null,
      );
    });

    const keySessionsMissed = qualifying
      .flatMap(([, group]) => group)
      .filter((review) => isKeySession(review, entries)).length;
    const adjustments =
      keySessionsMissed >= REVIEW_SERIES_THRESHOLDS.missedKeySessions
        ? [
            makeDraft(
              R17,
              'repeat_week',
              { scope: 'missed_key_sessions' },
              `${keySessionsMissed} key sessions (quality or long) were missed; repeat the week instead of skipping them forward.`,
              nextFutureWeekNo(context, nowDate),
            ),
          ]
        : [];

    return finalizeResult(advice, adjustments);
  },
};
