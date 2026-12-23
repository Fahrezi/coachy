import { ENGINE_CONFIG } from '../config';
import type { StrengthReview } from '@coach/shared';

import type { Rule } from '../types';
import {
  classifySession,
  compareStrings,
  daysBetween,
  emptyResult,
  finalizeResult,
  localDateDayNumber,
  localDateEpochMs,
  makeAdvice,
  makeDraft,
  parseNow,
  plannedSessionEntries,
  RULE_THRESHOLDS,
  tryLocalDateDayNumber,
} from './rule-helpers';
import type { PlannedSessionEntry } from './rule-helpers';
import {
  isLowerBodyStrengthReview,
  nextStrengthSession,
  STRENGTH_THRESHOLDS,
} from './strength-helpers';

const HOUR_MS = 3_600_000;

interface ConflictIncident {
  readonly review: StrengthReview;
  readonly date: string;
  readonly day: number;
  readonly soreness: number;
  readonly session: PlannedSessionEntry;
}

function liveStrengthReviews(
  strengthReviews: readonly StrengthReview[],
  nowDate: string,
): StrengthReview[] {
  const nowDay = localDateDayNumber(nowDate, 'now');
  const items: Array<{ review: StrengthReview; day: number }> = [];
  for (const review of strengthReviews) {
    if (review.deletedAt !== null && review.deletedAt !== undefined) {
      continue;
    }
    const day = tryLocalDateDayNumber(review.date);
    if (day === null || day > nowDay) {
      continue;
    }
    items.push({ review, day });
  }
  items.sort(
    (left, right) =>
      left.day - right.day ||
      compareStrings(left.review.date, right.review.date) ||
      compareStrings(left.review.id, right.review.id),
  );
  return items.map((item) => item.review);
}

/**
 * R21 strength_to_run_conflict: next-day leg soreness of 2 or more after lower-body strength
 * warns when a quality or long run sits within 48 hours; a second occurrence proposes moving
 * the strength session earlier (or a lighter version when it is already on the first weekday).
 */
export const R21: Rule = {
  id: 'R21',
  code: 'strength_to_run_conflict',
  why: 'Sore legs after heavy lower-body work blunt the next quality session; moving the strength day earlier or lightening it keeps both sessions useful.',
  evaluate(context) {
    const { localDate: nowDate } = parseNow(context);
    const runSessions = plannedSessionEntries(context)
      .filter(({ session }) => {
        const sessionClass = classifySession(session);
        return sessionClass === 'quality' || sessionClass === 'long';
      })
      .sort(
        (left, right) =>
          localDateDayNumber(left.session.date, 'session.date') -
            localDateDayNumber(right.session.date, 'session.date') ||
          compareStrings(left.session.id, right.session.id),
      );
    if (runSessions.length === 0) {
      return emptyResult();
    }

    const followUps = context.strength?.followUps ?? [];
    const conflictMs = RULE_THRESHOLDS.strengthConflictHours * HOUR_MS;
    const incidents: ConflictIncident[] = [];

    for (const review of liveStrengthReviews(context.strength?.reviews ?? [], nowDate)) {
      if (!isLowerBodyStrengthReview(review)) {
        continue;
      }
      const soreness = followUps
        .filter((followUp) => {
          if (followUp.deletedAt !== null && followUp.deletedAt !== undefined) {
            return false;
          }
          if (followUp.strengthReviewId !== review.id) {
            return false;
          }
          const day = tryLocalDateDayNumber(followUp.date);
          return day !== null && day <= localDateDayNumber(nowDate, 'now');
        })
        .map((followUp) => followUp.legSoreness)
        .sort((left, right) => right - left);
      if (soreness.length === 0 || soreness[0] < ENGINE_CONFIG.soreAmberMin) {
        continue;
      }

      const reviewEpoch = localDateEpochMs(review.date);
      const conflict = runSessions.find(
        ({ session }) => Math.abs(localDateEpochMs(session.date) - reviewEpoch) <= conflictMs,
      );
      if (conflict === undefined) {
        continue;
      }

      incidents.push({
        review,
        date: review.date,
        day: localDateDayNumber(review.date, 'review.date'),
        soreness: soreness[0],
        session: conflict,
      });
    }

    if (incidents.length === 0) {
      return emptyResult();
    }

    const advice = incidents.map((incident) =>
      makeAdvice(
        R21,
        'warn',
        `Next-day leg soreness was ${incident.soreness}/3 after lower-body strength on ${incident.date}, and a ${classifySession(incident.session.session)} run is planned on ${incident.session.session.date} within ${RULE_THRESHOLDS.strengthConflictHours} hours. Move the strength work earlier or lighten it.`,
        incident.session.session.date,
        incident.session.session.id,
        null,
      ),
    );

    const adjustments = [];
    if (incidents.length >= STRENGTH_THRESHOLDS.conflictOccurrencesForMove) {
      const target = nextStrengthSession(context, nowDate);
      if (target !== null) {
        const daysEarlier = daysBetween(target.week.startDate, target.session.date);
        if (daysEarlier >= 1) {
          adjustments.push(
            makeDraft(
              R21,
              'strength_move_earlier',
              {
                sessionId: target.session.id,
                daysEarlier,
                earliestWeekday: 'mon',
              },
              `Lower-body strength keeps leaving sore legs before quality days; move it ${daysEarlier} day(s) earlier, to the start of week ${target.week.weekNo}.`,
              target.week.weekNo,
              target.session.id,
            ),
          );
        } else {
          const reducePct = ENGINE_CONFIG.reduceWeightPctMin;
          adjustments.push(
            makeDraft(
              R21,
              'strength_reduce',
              { reducePct },
              `Lower-body strength already sits on the first weekday of week ${target.week.weekNo}; make it a lighter session and cut the weight by ${reducePct}% before quality days.`,
              target.week.weekNo,
              target.session.id,
            ),
          );
        }
      }
    }

    return finalizeResult(advice, adjustments);
  },
};
