/**
 * Phase 11 F01 — R15–R22 pattern coverage at the dataset level (AC-F01-6,
 * AC-F01-7; REQ-F01-6 items 4, 7, 8, 9; DR-131 F).
 *
 * The R16 heat+stomach pattern is asserted in the scenario suite. Here the
 * remaining patterns are checked against the dataset facts the rules read:
 * R15 pain escalation, R17 skip pattern, R18 progressive strength, R19 extra
 * sets, R20 overreach, R21 strength-to-run conflict and R22 low-feel streak.
 * Thresholds come from `ENGINE_CONFIG`, `REVIEW_SERIES_THRESHOLDS` and the
 * strength helpers — never local guesses. Actual `evaluate` firing is F03.
 */
import { describe, expect, it } from 'vitest';

import type { StrengthExerciseReview } from '@coach/shared';

import { ENGINE_CONFIG } from '../../../packages/coach-engine/src/config';
import {
  collectReadinessReviews,
  REVIEW_SERIES_THRESHOLDS,
} from '../../../packages/coach-engine/src/readiness';
import {
  classifySession,
  isWithinTrailingDays,
  plannedSessionEntries,
} from '../../../packages/coach-engine/src/rules/rule-helpers';
import {
  anyWorkingSetBelowPlanned,
  entriesForExercise,
  exerciseIds,
  exerciseLogEntries,
  isLowerBodyStrengthReview,
  reachedPlannedReps,
} from '../../../packages/coach-engine/src/rules/strength-helpers';
import { daysBetween, fullContext, lastPlanDate, reviewDataset } from './f01-fixtures';

describe('R15 — pain escalation', () => {
  it('has a derived pain review and the left calf reported on at least two reviews', () => {
    const data = reviewDataset();
    const context = fullContext(data);
    const reviews = collectReadinessReviews(context, lastPlanDate(data));

    const painReviews = reviews.filter((review) => review.painLevel === 'pain');
    expect(painReviews.length, 'R15 alert input: a pain review').toBeGreaterThanOrEqual(1);

    const calfReviews = reviews.filter((review) =>
      review.painEntries.some((entry) => entry.area === 'calf' && entry.side === 'left'),
    );
    expect(calfReviews.length, 'R15 same-area calf pattern').toBeGreaterThanOrEqual(2);
  });
});

describe('R17 — skip pattern', () => {
  it('has three skipped or shortened reviews with the same reason inside the 4-week window', () => {
    const data = reviewDataset();
    const skipReviews = data.runReviews.filter(
      (review) =>
        (review.completion === 'skipped' || review.completion === 'shortened') &&
        review.completionReason !== undefined,
    );
    const byReason = new Map<string, typeof skipReviews>();
    for (const review of skipReviews) {
      const reason = review.completionReason as string;
      const group = byReason.get(reason);
      if (group === undefined) {
        byReason.set(reason, [review]);
      } else {
        group.push(review);
      }
    }

    const qualifying = [...byReason.values()].filter((group) => {
      const dates = group.map((review) => review.sessionDate).sort();
      const nowDate = dates[dates.length - 1];
      const withinWindow = group.filter((review) =>
        isWithinTrailingDays(review.sessionDate, nowDate, REVIEW_SERIES_THRESHOLDS.skipWindowDays),
      );
      return withinWindow.length >= REVIEW_SERIES_THRESHOLDS.skipCount;
    });

    expect(qualifying.length, 'R17 same-reason skip group reachable').toBeGreaterThanOrEqual(1);
  });
});

describe('R18 — strength progress qualification', () => {
  it('has two consecutive sessions of an exercise at planned reps with >= 2 RIR and clean form', () => {
    const data = reviewDataset();
    const context = fullContext(data);
    const log = exerciseLogEntries(context, lastPlanDate(data));
    const qualifies = (exercise: StrengthExerciseReview): boolean =>
      reachedPlannedReps(exercise) &&
      typeof exercise.repsInReserve === 'number' &&
      exercise.repsInReserve >= ENGINE_CONFIG.review.strength.rirProgressMin &&
      exercise.form !== 'breaking_down';

    let reachable = false;
    for (const exerciseId of exerciseIds(log)) {
      const entries = entriesForExercise(log, exerciseId);
      for (let index = 1; index < entries.length; index += 1) {
        if (qualifies(entries[index - 1].exercise) && qualifies(entries[index].exercise)) {
          reachable = true;
        }
      }
    }

    expect(reachable, 'R18 RIR progress pair').toBe(true);
  });
});

describe('R19 — strength add-set qualification', () => {
  it('has two consecutive sessions of an exercise with >= 2 spare sets and >= 3 RIR', () => {
    const data = reviewDataset();
    const context = fullContext(data);
    const log = exerciseLogEntries(context, lastPlanDate(data));
    const qualifies = (exercise: StrengthExerciseReview): boolean =>
      typeof exercise.extraSetsPossible === 'number' &&
      exercise.extraSetsPossible >= ENGINE_CONFIG.review.strength.extraSetsMin &&
      typeof exercise.repsInReserve === 'number' &&
      exercise.repsInReserve >= ENGINE_CONFIG.review.strength.rirAddSetMin;

    let reachable = false;
    for (const exerciseId of exerciseIds(log)) {
      const entries = entriesForExercise(log, exerciseId);
      for (let index = 1; index < entries.length; index += 1) {
        if (qualifies(entries[index - 1].exercise) && qualifies(entries[index].exercise)) {
          reachable = true;
        }
      }
    }

    expect(reachable, 'R19 add-set pair').toBe(true);
  });
});

describe('R20 — strength overreach signal', () => {
  it('has two consecutive overreach sessions of an exercise or a form-breaking-down session', () => {
    const data = reviewDataset();
    const context = fullContext(data);
    const log = exerciseLogEntries(context, lastPlanDate(data));
    const overreachSignal = (exercise: StrengthExerciseReview): boolean =>
      exercise.repsInReserve === 0 ||
      anyWorkingSetBelowPlanned(exercise) ||
      exercise.form === 'breaking_down' ||
      exercise.difficulty === 'harder';

    let reachable = false;
    for (const exerciseId of exerciseIds(log)) {
      const entries = entriesForExercise(log, exerciseId);
      if (entries.some((entry) => entry.exercise.form === 'breaking_down')) {
        reachable = true;
      }
      for (let index = 1; index < entries.length; index += 1) {
        if (
          overreachSignal(entries[index - 1].exercise) &&
          overreachSignal(entries[index].exercise)
        ) {
          reachable = true;
        }
      }
    }

    expect(reachable, 'R20 overreach pair or form breakdown').toBe(true);
  });
});

describe('R21 — strength-to-run conflict', () => {
  it('has a lower-body strength review with next-day soreness >= 2 within 48 hours of a quality or long run', () => {
    const data = reviewDataset();
    const context = fullContext(data);
    const lastDate = lastPlanDate(data);
    const runSessions = plannedSessionEntries(context).filter(({ session }) => {
      const sessionClass = classifySession(session);
      return sessionClass === 'quality' || sessionClass === 'long';
    });

    let reachable = false;
    for (const review of data.strengthReviews) {
      if (!isLowerBodyStrengthReview(review)) {
        continue;
      }
      const soreness = data.followUps
        .filter((followUp) => followUp.strengthReviewId === review.id && followUp.date <= lastDate)
        .map((followUp) => followUp.legSoreness)
        .sort((left, right) => right - left);
      if (soreness.length === 0 || soreness[0] < ENGINE_CONFIG.soreAmberMin) {
        continue;
      }
      const conflict = runSessions.find(
        ({ session }) => Math.abs(daysBetween(review.date, session.date)) <= 2,
      );
      if (conflict !== undefined) {
        reachable = true;
        break;
      }
    }

    expect(reachable, 'R21 soreness + run within 48 h').toBe(true);
  });
});

describe('R22 — low-feel streak', () => {
  it('has three consecutive rated reviews with feltStrength at or below the low-feel line', () => {
    const data = reviewDataset();
    const context = fullContext(data);
    const rated = collectReadinessReviews(context, lastPlanDate(data)).filter(
      (review) => review.feltStrength !== null,
    );
    const lowFeel = ENGINE_CONFIG.review.readiness.lowFeel;
    const needed = REVIEW_SERIES_THRESHOLDS.lowFeelConsecutive;

    let reachable = false;
    for (let end = needed - 1; end < rated.length; end += 1) {
      let allLow = true;
      for (let index = end - needed + 1; index <= end; index += 1) {
        if ((rated[index].feltStrength as number) > lowFeel) {
          allLow = false;
          break;
        }
      }
      if (allLow) {
        reachable = true;
        break;
      }
    }

    expect(reachable, `R22 ${needed}-review low-feel streak`).toBe(true);
  });
});
