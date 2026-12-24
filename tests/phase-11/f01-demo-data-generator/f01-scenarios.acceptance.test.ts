/**
 * Phase 11 F01 — scenario markers for the 12-week dataset (AC-F01-6, AC-F01-8;
 * REQ-F01-6, REQ-F01-9, REQ-F01-10; DR-131 F).
 *
 * One test per required scenario: normal block, missed long run, two low-
 * strength/high-RPE weeks, left-calf niggle -> pain + follow-up, recovery week
 * (~70 %), heat-and-stomach challenge pattern, skipped sessions with reasons,
 * strength RIR/extra sets/form + reviews + follow-ups, next-day soreness
 * answers, and the 104-week volume thresholds.
 */
import { describe, expect, it } from 'vitest';

import { COMPLETION_REASONS, demoDatasetCounts, derivePainLevel } from '@coach/shared';
import type { DemoData, PlanWeek } from '@coach/shared';

import { computeReadiness } from '../../../packages/coach-engine/src/readiness';
import {
  classifySession,
  isLongSession,
} from '../../../packages/coach-engine/src/rules/rule-helpers';
import {
  addDays,
  activityForSession,
  daysBetween,
  endOfDayIso,
  followUpsForReview,
  makeContext,
  reviewDataset,
  reviewForSession,
  runReviewsInOrder,
  strengthReviewsForSession,
  strengthSessionForSession,
  twoYearDataset,
  weekNoOf,
  weekdayOf,
  weeksInOrder,
} from './f01-fixtures';

/**
 * A clean normal-block week (scenario 1): every planned run and strength
 * session is done, mid RPE, felt strength okay, no pain, no challenge, no
 * skip, no soreness above 1 and no empty tank.
 */
function isCleanWeek(data: DemoData, week: PlanWeek): boolean {
  if (week.isRecovery) {
    return false;
  }
  const runSessions = week.sessions.filter((session) => classifySession(session) !== 'strength');
  if (runSessions.length === 0) {
    return false;
  }

  for (const session of runSessions) {
    if (activityForSession(data, session) === undefined) {
      return false;
    }
    const review = reviewForSession(data, session);
    if (review === undefined) {
      return false;
    }
    if (review.feltStrength === null || review.feltStrength < 3) {
      return false;
    }
    if (review.rpe === null || review.rpe < 3 || review.rpe > 7) {
      return false;
    }
    if (
      review.painLabel !== 'none' ||
      review.pain.length > 0 ||
      derivePainLevel(review.pain) !== 'none'
    ) {
      return false;
    }
    if (review.challenges.length > 0) {
      return false;
    }
    if (review.completion !== undefined && review.completion !== 'as_planned') {
      return false;
    }
    if (review.completionReason !== undefined) {
      return false;
    }
    if (review.legSoreness !== undefined && review.legSoreness > 1) {
      return false;
    }
    if (review.tank === 'empty') {
      return false;
    }
  }

  const strengthSessions = week.sessions.filter(
    (session) => classifySession(session) === 'strength',
  );
  if (strengthSessions.length === 0) {
    return false;
  }
  for (const session of strengthSessions) {
    const logged = strengthSessionForSession(data, session);
    if (logged === undefined) {
      return false;
    }
    const reviews = strengthReviewsForSession(data, logged);
    if (reviews.length === 0) {
      return false;
    }
    for (const review of reviews) {
      if (review.strengthFeel < 3) {
        return false;
      }
      if (review.painLabel !== 'none' || review.pain.length > 0) {
        return false;
      }
      if (review.challenges.length > 0) {
        return false;
      }
      for (const followUp of followUpsForReview(data, review)) {
        if (followUp.legSoreness > 1) {
          return false;
        }
      }
    }
  }
  return true;
}

describe('REQ-F01-6 scenario 1 — normal block (two clean weeks)', () => {
  it('contains two consecutive clean, non-recovery weeks with no red/amber readiness blocker', () => {
    const data = reviewDataset();
    const weeks = weeksInOrder(data);
    const cleanWeeks = weeks.filter((week) => isCleanWeek(data, week));
    expect(cleanWeeks.length).toBeGreaterThanOrEqual(2);

    let pairExists = false;
    let readinessInputsGreen = false;
    for (let index = 1; index < weeks.length; index += 1) {
      const previous = weeks[index - 1];
      const current = weeks[index];
      if (current.weekNo !== previous.weekNo + 1) {
        continue;
      }
      if (!isCleanWeek(data, previous) || !isCleanWeek(data, current)) {
        continue;
      }
      pairExists = true;
      const context = makeContext(data, endOfDayIso(addDays(current.startDate, 6)));
      const readiness = computeReadiness(context);
      const blockers = readiness.reasons.filter((reason) => reason.code !== 'load_ratio_high');
      if (readiness.status !== 'red' && blockers.length === 0) {
        readinessInputsGreen = true;
      }
    }

    expect(pairExists, 'expected two consecutive clean weeks').toBe(true);
    expect(readinessInputsGreen, 'clean weeks must not show a red/amber readiness signal').toBe(
      true,
    );
  });
});

describe('REQ-F01-6 scenario 2 — missed long run', () => {
  it('has a Sunday long run with no activity and no RunReview', () => {
    const data = reviewDataset();
    const missedLongSundays = data.plan.weeks
      .flatMap((week) => week.sessions)
      .filter(
        (session) =>
          isLongSession(session) &&
          weekdayOf(session.date) === 'sun' &&
          activityForSession(data, session) === undefined &&
          reviewForSession(data, session) === undefined,
      );

    expect(missedLongSundays.length).toBeGreaterThanOrEqual(1);
    for (const session of missedLongSundays) {
      expect(data.runReviews.some((review) => review.sessionDate === session.date)).toBe(false);
    }
  });
});

describe('REQ-F01-6 scenario 3 — two low-strength high-RPE weeks', () => {
  it('contains two weeks whose run reviews all show feltStrength 1–2 with RPE 8–9', () => {
    const data = reviewDataset();
    const byWeek = new Map<number, number>();
    const failing = new Set<number>();

    for (const review of runReviewsInOrder(data)) {
      const weekNo = weekNoOf(data, review.sessionDate);
      byWeek.set(weekNo, (byWeek.get(weekNo) ?? 0) + 1);
      const lowStrength =
        review.feltStrength !== null && review.feltStrength >= 1 && review.feltStrength <= 2;
      const highRpe = review.rpe !== null && review.rpe >= 8 && review.rpe <= 9;
      if (!lowStrength || !highRpe) {
        failing.add(weekNo);
      }
    }

    const lowWeeks = [...byWeek.keys()].filter((weekNo) => !failing.has(weekNo));
    expect(lowWeeks.length).toBeGreaterThanOrEqual(2);
  });
});

describe('REQ-F01-6 scenario 4 — left-calf niggle then pain + follow-up', () => {
  it('has a left-calf niggle review, a later left-calf pain review (severity >= 4, stopped) and a later follow-up', () => {
    const data = reviewDataset();
    const ordered = runReviewsInOrder(data);

    const niggleReviews = ordered.filter(
      (review) =>
        derivePainLevel(review.pain) === 'niggle' &&
        review.painLevel === 'niggle' &&
        review.pain.some(
          (entry) => entry.area === 'calf' && entry.side === 'left' && entry.severity <= 3,
        ),
    );
    expect(niggleReviews.length).toBeGreaterThanOrEqual(1);
    const niggle = niggleReviews[0];

    const painReviews = ordered.filter(
      (review) =>
        review.sessionDate > niggle.sessionDate &&
        derivePainLevel(review.pain) === 'pain' &&
        review.painLevel === 'pain' &&
        review.pain.some(
          (entry) =>
            entry.area === 'calf' &&
            entry.side === 'left' &&
            entry.severity >= 4 &&
            entry.effect === 'stopped',
        ),
    );
    expect(painReviews.length).toBeGreaterThanOrEqual(1);
    const painReview = painReviews[0];

    expect(
      data.followUps.some((followUp) => followUp.date > painReview.sessionDate),
      'expected a follow-up after the pain run review',
    ).toBe(true);
  });
});

describe('REQ-F01-6 scenario 5 — recovery week at ~70 %', () => {
  it('marks every 4th week as recovery and scales planned volume to about 70 % of the previous week', () => {
    const data = reviewDataset();
    const weeks = weeksInOrder(data);
    const recoveryWeeks = weeks.filter((week) => week.weekNo % 4 === 0);
    expect(recoveryWeeks.length).toBeGreaterThanOrEqual(3);

    for (const week of weeks) {
      expect(week.isRecovery, `week ${week.weekNo} recovery flag`).toBe(week.weekNo % 4 === 0);
    }

    for (const week of recoveryWeeks) {
      const previous = weeks.find((candidate) => candidate.weekNo === week.weekNo - 1);
      expect(previous, `week ${week.weekNo} previous week`).toBeDefined();
      expect(previous!.plannedKm).toBeGreaterThan(0);
      const ratio = week.plannedKm / previous!.plannedKm;
      expect(ratio, `week ${week.weekNo} recovery ratio`).toBeGreaterThanOrEqual(0.6);
      expect(ratio, `week ${week.weekNo} recovery ratio`).toBeLessThanOrEqual(0.8);
    }
  });
});

describe('REQ-F01-6 scenario 6 — heat-and-stomach challenge pattern', () => {
  it('reports heat_humidity and stomach on at least 3 of the last 6 run reviews', () => {
    const data = reviewDataset();
    const lastSix = runReviewsInOrder(data).slice(-6);
    expect(lastSix).toHaveLength(6);

    const heatCount = lastSix.filter((review) =>
      review.challenges.includes('heat_humidity'),
    ).length;
    const stomachCount = lastSix.filter((review) => review.challenges.includes('stomach')).length;
    expect(heatCount).toBeGreaterThanOrEqual(3);
    expect(stomachCount).toBeGreaterThanOrEqual(3);
  });
});

describe('REQ-F01-6 scenario 7 — skipped sessions with a reason pattern', () => {
  it('records at least two planned sessions with a skip reason from the review-schema enum', () => {
    const data = reviewDataset();
    const skippedOrShortened = data.runReviews.filter(
      (review) => review.completion === 'skipped' || review.completion === 'shortened',
    );
    const withReason = skippedOrShortened.filter((review) => review.completionReason !== undefined);
    expect(withReason.length).toBeGreaterThanOrEqual(2);

    const plannedSessions = data.plan.weeks.flatMap((week) => week.sessions);
    const matchedSessions = new Set<string>();
    for (const review of withReason) {
      expect(
        (COMPLETION_REASONS as readonly string[]).includes(review.completionReason as string),
        `unknown completion reason ${String(review.completionReason)}`,
      ).toBe(true);
      const matched =
        review.plannedSessionId ??
        plannedSessions.find(
          (session) => session.slot !== 'strength' && session.date === review.sessionDate,
        )?.id;
      expect(matched, `skip review ${review.id} planned session`).toBeDefined();
      matchedSessions.add(matched as string);
      if (review.completion === 'skipped') {
        expect(review.feltStrength).toBeNull();
        expect(review.rpe).toBeNull();
      }
    }
    expect(matchedSessions.size).toBeGreaterThanOrEqual(2);
  });
});

describe('REQ-F01-6 scenario 8 — strength RIR, extra sets and next-day follow-ups', () => {
  it('logs sets with weight/reps, reviews every strength session, and carries RIR, extra sets and form fields', () => {
    const data = reviewDataset();
    expect(data.strengthSessions.length).toBeGreaterThan(0);

    for (const logged of data.strengthSessions) {
      expect(logged.exercises.length).toBeGreaterThan(0);
      const doneSets = logged.exercises
        .flatMap((exercise) => exercise.sets)
        .filter((set) => set.done);
      expect(doneSets.length).toBeGreaterThan(0);
      for (const set of doneSets) {
        expect(typeof set.weightKg).toBe('number');
        expect(typeof set.reps).toBe('number');
      }
      expect(
        strengthReviewsForSession(data, logged).length,
        `strength session ${logged.id} review`,
      ).toBeGreaterThan(0);
    }

    const exerciseReviews = data.strengthReviews.flatMap((review) => review.exercises);
    expect(exerciseReviews.some((exercise) => exercise.repsInReserve !== undefined)).toBe(true);
    expect(exerciseReviews.some((exercise) => exercise.extraSetsPossible !== undefined)).toBe(true);
    expect(exerciseReviews.some((exercise) => exercise.form !== undefined)).toBe(true);

    expect(data.followUps.length).toBeGreaterThan(0);
    for (const followUp of data.followUps) {
      const review = data.strengthReviews.find(
        (candidate) => candidate.id === followUp.strengthReviewId,
      );
      expect(review, `follow-up ${followUp.id} strength review`).toBeDefined();
      expect(followUp.date).toBe(addDays(review!.date, 1));
    }
  });
});

describe('REQ-F01-6 scenario 9 — next-day soreness answers', () => {
  it('includes next-day follow-up soreness answers and run-review leg soreness', () => {
    const data = reviewDataset();
    expect(data.followUps.length).toBeGreaterThan(0);
    for (const followUp of data.followUps) {
      expect(Number.isInteger(followUp.legSoreness)).toBe(true);
      expect(followUp.legSoreness).toBeGreaterThanOrEqual(0);
      expect(followUp.legSoreness).toBeLessThanOrEqual(3);
    }
    expect(data.followUps.some((followUp) => followUp.legSoreness >= 2)).toBe(true);
    expect(data.runReviews.some((review) => review.legSoreness !== undefined)).toBe(true);
  });
});

describe('REQ-F01-10 — 2-year dataset volume', () => {
  it('meets the 104-week volume thresholds on the same generator path', () => {
    const data = twoYearDataset();
    const counts = demoDatasetCounts(data);

    expect(counts.planWeeks).toBe(104);
    expect(counts.activities).toBeGreaterThanOrEqual(200);
    expect(counts.runReviews).toBeGreaterThanOrEqual(200);
    expect(counts.strengthSessions).toBeGreaterThanOrEqual(140);
    expect(counts.strengthReviews).toBeGreaterThanOrEqual(140);
    expect(data.weeklyReviews).toHaveLength(104);
    expect(data.plan.weeks.every((week) => week.sessions.length >= 5)).toBe(true);
    for (const activity of data.activities) {
      expect(activity.laps.length).toBeGreaterThanOrEqual(2);
      expect(activity.laps.length).toBeLessThanOrEqual(4);
    }
    expect(daysBetween(data.plan.weeks[0].startDate, data.plan.weeks[103].startDate)).toBe(103 * 7);
  });
});
