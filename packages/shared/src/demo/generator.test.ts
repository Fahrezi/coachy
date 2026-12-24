import { describe, expect, it } from 'vitest';

import { activitySchema, activityLapSchema } from '../domain/activity';
import type { Activity } from '../domain/activity';
import { goalSchema } from '../domain/goal';
import { planSchema } from '../domain/plan';
import type { Plan, PlannedSession, PlanWeek } from '../domain/plan';
import { fitnessProfileSchema } from '../domain/profile';
import { userSettingsSchema } from '../domain/settings';
import { strengthSessionSchema } from '../domain/strength';
import { isoDateTimeSchema } from '../primitives';
import {
  nextDayFollowUpSchema,
  runReviewSchema,
  strengthReviewSchema,
  weeklyReviewSchema,
} from '../review/schemas';
import type { NextDayFollowUp, RunReview, StrengthReview } from '../review/schemas';
import { isUlid } from '../ulid';
import {
  DEMO_PROFILE,
  DEMO_SEED,
  assertDemoRecord,
  demoDatasetCounts,
  generateDemoData,
} from './generator';
import type { DemoData, GenerateDemoDataInput } from './generator';

const START_DATE = '2026-12-07';
const INPUT: GenerateDemoDataInput = { seed: DEMO_SEED, startDate: START_DATE, weeks: 12 };

const data = generateDemoData(INPUT);
const longData = generateDemoData({ seed: DEMO_SEED, startDate: START_DATE, weeks: 104 });

function dayNumberOf(localDate: string): number {
  const year = Number(localDate.slice(0, 4));
  const month = Number(localDate.slice(5, 7));
  const day = Number(localDate.slice(8, 10));
  const adjustedYear = month <= 2 ? year - 1 : year;
  const era = Math.floor(adjustedYear / 400);
  const yearOfEra = adjustedYear - era * 400;
  const adjustedMonth = month + (month > 2 ? -3 : 9);
  const dayOfYear = Math.floor((153 * adjustedMonth + 2) / 5) + day - 1;
  const dayOfEra =
    yearOfEra * 365 + Math.floor(yearOfEra / 4) - Math.floor(yearOfEra / 100) + dayOfYear;
  return era * 146_097 + dayOfEra - 719_468;
}

function civilFromDays(days: number): string {
  const shifted = days + 719_468;
  const era = Math.floor(shifted / 146_097);
  const dayOfEra = shifted - era * 146_097;
  const yearOfEra = Math.floor(
    (dayOfEra -
      Math.floor(dayOfEra / 1_460) +
      Math.floor(dayOfEra / 36_524) -
      Math.floor(dayOfEra / 146_096)) /
      365,
  );
  const year = yearOfEra + era * 400;
  const dayOfYear =
    dayOfEra - (365 * yearOfEra + Math.floor(yearOfEra / 4) - Math.floor(yearOfEra / 100));
  const adjustedMonth = Math.floor((5 * dayOfYear + 2) / 153);
  const day = dayOfYear - Math.floor((153 * adjustedMonth + 2) / 5) + 1;
  const month = adjustedMonth + (adjustedMonth < 10 ? 3 : -9);
  const finalYear = year + (month <= 2 ? 1 : 0);
  return `${String(finalYear).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function addDays(localDate: string, days: number): string {
  return civilFromDays(dayNumberOf(localDate) + days);
}

function daysBetween(startLocalDate: string, endLocalDate: string): number {
  return dayNumberOf(endLocalDate) - dayNumberOf(startLocalDate);
}

function paceSecPerKm(activity: Activity): number {
  return activity.movingTimeS / (activity.distanceM / 1_000);
}

function findPlannedSession(plan: Plan, id: string | null): PlannedSession | null {
  if (id === null) {
    return null;
  }
  for (const week of plan.weeks) {
    for (const session of week.sessions) {
      if (session.id === id) {
        return session;
      }
    }
  }
  return null;
}

function findWeek(plan: Plan, weekNo: number): PlanWeek {
  const week = plan.weeks.find((candidate) => candidate.weekNo === weekNo);
  if (week === undefined) {
    throw new RangeError(`week ${weekNo} not found`);
  }
  return week;
}

function sessionInWeek(
  week: PlanWeek,
  day: PlannedSession['day'],
  slot: PlannedSession['slot'],
): PlannedSession {
  const session = week.sessions.find(
    (candidate) => candidate.day === day && candidate.slot === slot,
  );
  if (session === undefined) {
    throw new RangeError(`no ${day} ${slot} session in week ${week.weekNo}`);
  }
  return session;
}

function activityForSession(dataset: DemoData, sessionId: string): Activity | null {
  return dataset.activities.find((activity) => activity.plannedSessionId === sessionId) ?? null;
}

function reviewForSession(dataset: DemoData, sessionId: string): RunReview | null {
  return dataset.runReviews.find((review) => review.plannedSessionId === sessionId) ?? null;
}

function strengthReviewForWeek(
  dataset: DemoData,
  weekNo: number,
  template: StrengthReview['template'],
): StrengthReview {
  const week = findWeek(dataset.plan, weekNo);
  const day = template === 'A' ? 'mon' : template === 'B' ? 'wed' : 'thu';
  const planned = sessionInWeek(week, day, 'strength');
  const review = dataset.strengthReviews.find(
    (candidate) => candidate.plannedSessionId === planned.id,
  );
  if (review === undefined) {
    throw new RangeError(`no strength review for week ${weekNo} ${template}`);
  }
  return review;
}

function followUpForReview(dataset: DemoData, reviewId: string): NextDayFollowUp | null {
  return dataset.followUps.find((followUp) => followUp.strengthReviewId === reviewId) ?? null;
}

function allIds(dataset: DemoData): string[] {
  const ids = [dataset.profile.id, dataset.goal.id, dataset.settings.id, dataset.plan.id];
  for (const week of dataset.plan.weeks) {
    for (const session of week.sessions) {
      ids.push(session.id);
    }
  }
  ids.push(...dataset.activities.map((record) => record.id));
  ids.push(...dataset.strengthSessions.map((record) => record.id));
  ids.push(...dataset.runReviews.map((record) => record.id));
  ids.push(...dataset.strengthReviews.map((record) => record.id));
  ids.push(...dataset.followUps.map((record) => record.id));
  ids.push(...dataset.weeklyReviews.map((record) => record.id));
  return ids;
}

describe('demo generator — shape, determinism and inputs (REQ-F01-3, REQ-F01-5, REQ-F01-8)', () => {
  it('returns exactly the contracted top-level keys and no advice/adjustments/drafts', () => {
    expect(Object.keys(data).sort()).toEqual([
      'activities',
      'followUps',
      'goal',
      'laps',
      'plan',
      'profile',
      'runReviews',
      'settings',
      'strengthReviews',
      'strengthSessions',
      'weeklyReviews',
    ]);
    expect('advice' in data).toBe(false);
    expect('adjustments' in data).toBe(false);
    expect('drafts' in data).toBe(false);
  });

  it('is deep-equal on repeat calls, returns fresh objects and never mutates the input', () => {
    const input = { seed: DEMO_SEED, startDate: START_DATE, weeks: 12 as const };
    const snapshot = { ...input };
    const first = generateDemoData(input);
    const second = generateDemoData(input);

    expect(first).toEqual(data);
    expect(second).toEqual(first);
    expect(first).not.toBe(second);
    expect(first.activities).not.toBe(second.activities);
    expect(first.plan).not.toBe(second.plan);
    expect(first.profile).not.toBe(second.profile);
    expect(input).toEqual(snapshot);
  });

  it('produces different records for a different seed', () => {
    const other = generateDemoData({ seed: DEMO_SEED + 1, startDate: START_DATE, weeks: 12 });
    const otherLong = generateDemoData({
      seed: DEMO_SEED + 1,
      startDate: START_DATE,
      weeks: 104,
    });

    expect(other.profile.id).not.toBe(data.profile.id);
    expect(other.activities).not.toEqual(data.activities);
    expect(JSON.stringify(other)).not.toBe(JSON.stringify(data));
    expect(JSON.stringify(otherLong)).not.toBe(JSON.stringify(longData));
  });

  it('fails closed with a RangeError naming each invalid input argument', () => {
    const cases: Array<[GenerateDemoDataInput, RegExp]> = [
      [{ seed: -1, startDate: START_DATE, weeks: 12 }, /seed/],
      [{ seed: 1.5, startDate: START_DATE, weeks: 12 }, /seed/],
      [{ seed: Number.NaN, startDate: START_DATE, weeks: 12 }, /seed/],
      [{ seed: DEMO_SEED, startDate: '2026-12-08', weeks: 12 }, /startDate/],
      [{ seed: DEMO_SEED, startDate: 'not-a-date', weeks: 12 }, /startDate/],
      [{ seed: DEMO_SEED, startDate: '2026-12-07', weeks: 13 as unknown as 12 | 104 }, /weeks/],
      [{ seed: DEMO_SEED, startDate: '2026-12-07', weeks: 0 as unknown as 12 | 104 }, /weeks/],
      [{ seed: DEMO_SEED, startDate: '2026-12-07', weeks: 100 as unknown as 12 | 104 }, /weeks/],
    ];

    for (const [input, pattern] of cases) {
      expect(() => generateDemoData(input)).toThrow(RangeError);
      expect(() => generateDemoData(input)).toThrow(pattern);
    }
  });

  it('validates every record with its shared schema and names record and field on failure', () => {
    expect(fitnessProfileSchema.safeParse(data.profile).success).toBe(true);
    expect(goalSchema.safeParse(data.goal).success).toBe(true);
    expect(userSettingsSchema.safeParse(data.settings).success).toBe(true);
    expect(planSchema.safeParse(data.plan).success).toBe(true);

    for (const activity of data.activities) {
      expect(activitySchema.safeParse(activity).success).toBe(true);
      for (const lap of activity.laps) {
        expect(activityLapSchema.safeParse(lap).success).toBe(true);
      }
    }
    for (const lap of data.laps) {
      expect(activityLapSchema.safeParse(lap).success).toBe(true);
    }
    for (const session of data.strengthSessions) {
      expect(strengthSessionSchema.safeParse(session).success).toBe(true);
    }
    for (const review of data.runReviews) {
      expect(runReviewSchema.safeParse(review).success).toBe(true);
    }
    for (const review of data.strengthReviews) {
      expect(strengthReviewSchema.safeParse(review).success).toBe(true);
    }
    for (const followUp of data.followUps) {
      expect(nextDayFollowUpSchema.safeParse(followUp).success).toBe(true);
    }
    for (const review of data.weeklyReviews) {
      expect(weeklyReviewSchema.safeParse(review).success).toBe(true);
    }

    const broken = { ...data.activities[0], distanceM: 0 };
    expect(() => assertDemoRecord('activities[0]', activitySchema, broken)).toThrow(RangeError);
    expect(() => assertDemoRecord('activities[0]', activitySchema, broken)).toThrow(
      /activities\[0\].*distanceM/,
    );
  });

  it('keeps the exact DR-14 dependency and has canonical unique ULIDs and envelopes', () => {
    const ids = allIds(data);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) {
      expect(isUlid(id)).toBe(true);
    }

    const envelopeRecords = [
      data.profile,
      data.goal,
      data.settings,
      data.plan,
      ...data.activities,
      ...data.strengthSessions,
      ...data.runReviews,
      ...data.strengthReviews,
      ...data.followUps,
      ...data.weeklyReviews,
    ];
    for (const record of envelopeRecords) {
      expect(record.schemaVersion).toBe(1);
      expect(record.deletedAt).toBeNull();
      expect(isoDateTimeSchema.safeParse(record.createdAt).success).toBe(true);
      expect(isoDateTimeSchema.safeParse(record.updatedAt).success).toBe(true);
      expect(record.createdAt).toBe(record.updatedAt);
    }
    for (const review of data.runReviews) {
      expect(isoDateTimeSchema.safeParse(review.reviewedAt).success).toBe(true);
    }
    for (const review of data.strengthReviews) {
      expect(isoDateTimeSchema.safeParse(review.reviewedAt).success).toBe(true);
    }
  });

  it('keeps the Appendix A profile values and frozen DEMO_PROFILE', () => {
    expect(DEMO_PROFILE).toMatchObject({
      longestRecentRunKm: 12,
      avgWeeklyKm4w: 20,
      runsPerWeek: 2,
      runDays: ['sat', 'sun'],
      strengthDays: ['mon', 'wed', 'thu'],
      experienceMonths: 7,
      injuryHistory: 'none',
    });
    expect(DEMO_PROFILE.results).toEqual([
      { distance_m: 21_097.5, time_s: 8_542, date: '2026-08-23', allOut: true },
    ]);
    expect(Object.isFrozen(DEMO_PROFILE)).toBe(true);
    expect(Object.isFrozen(DEMO_PROFILE.results)).toBe(true);
    expect(Object.isFrozen(DEMO_PROFILE.runDays)).toBe(true);
    expect(data.profile.results).toEqual(DEMO_PROFILE.results);
    expect(data.profile).not.toBe(DEMO_PROFILE);
    expect(data.goal).toMatchObject({ distance_m: 42_195, time_s: 14_400, raceDate: '2027-06-20' });
    expect(data.settings).toMatchObject({
      units: 'metric',
      timezone: 'Asia/Jakarta',
      defaultSessionTimes: { quality: '05:30', long: '05:00', strength: '18:00' },
    });
    expect(data.settings.ai.enabled).toBe(false);
    expect(Number.isInteger(DEMO_SEED)).toBe(true);
  });
});

describe('demo generator — plan and counts (REQ-F01-10, REQ-F01-11)', () => {
  it('builds 12 plan weeks with Saturday quality, Sunday long and Mon/Wed/Thu Strength A/B/C', () => {
    expect(data.plan.weeks).toHaveLength(12);
    expect(data.plan.templateId).toBe('marathon-2day-v1');
    expect(data.plan.version).toBe(1);
    expect(data.plan.inputHash.length).toBeGreaterThan(0);

    for (const week of data.plan.weeks) {
      expect(week.startDate).toBe(addDays(START_DATE, (week.weekNo - 1) * 7));
      expect(week.sessions).toHaveLength(5);
      expect(sessionInWeek(week, 'sat', 'quality').date).toBe(addDays(week.startDate, 5));
      expect(sessionInWeek(week, 'sun', 'long').date).toBe(addDays(week.startDate, 6));
      expect(sessionInWeek(week, 'mon', 'strength').strengthTemplate).toBe('A');
      expect(sessionInWeek(week, 'wed', 'strength').strengthTemplate).toBe('B');
      expect(sessionInWeek(week, 'thu', 'strength').strengthTemplate).toBe('C');
    }
  });

  it('marks every fourth week as a recovery week at about 70% of the previous planned volume', () => {
    const recoveryWeeks = data.plan.weeks.filter((week) => week.isRecovery);
    expect(recoveryWeeks.map((week) => week.weekNo)).toEqual([4, 8, 12]);

    for (const week of recoveryWeeks) {
      const previous = findWeek(data.plan, week.weekNo - 1);
      expect(week.plannedKm / previous.plannedKm).toBeCloseTo(0.7, 5);
    }
  });

  it('reports counts that match every array length', () => {
    const counts = demoDatasetCounts(data);
    expect(counts).toEqual({
      activities: data.activities.length,
      laps: data.laps.length,
      strengthSessions: data.strengthSessions.length,
      runReviews: data.runReviews.length,
      strengthReviews: data.strengthReviews.length,
      followUps: data.followUps.length,
      weeklyReviews: data.weeklyReviews.length,
      planWeeks: data.plan.weeks.length,
    });
    expect(counts.activities).toBe(20);
    expect(counts.runReviews).toBe(22);
    expect(counts.strengthSessions).toBe(36);
    expect(counts.strengthReviews).toBe(36);
    expect(counts.weeklyReviews).toBe(12);
    expect(counts.planWeeks).toBe(12);
    expect(counts.laps).toBeGreaterThanOrEqual(counts.activities * 2);
    expect(counts.laps).toBeLessThanOrEqual(counts.activities * 4);
  });

  it('gives every activity 2-4 laps whose distance and duration sum to the activity', () => {
    for (const activity of data.activities) {
      expect(activity.laps.length).toBeGreaterThanOrEqual(2);
      expect(activity.laps.length).toBeLessThanOrEqual(4);
      expect(activity.laps.reduce((sum, lap) => sum + lap.distanceM, 0)).toBe(activity.distanceM);
      expect(activity.laps.reduce((sum, lap) => sum + lap.durationS, 0)).toBe(activity.movingTimeS);
    }
    const total = data.activities.reduce((sum, activity) => sum + activity.laps.length, 0);
    expect(data.laps).toHaveLength(total);
  });

  it('builds the 104-week two-year dataset with the contracted volume', () => {
    const counts = demoDatasetCounts(longData);
    expect(counts.planWeeks).toBe(104);
    expect(counts.activities).toBeGreaterThanOrEqual(200);
    expect(counts.runReviews).toBeGreaterThanOrEqual(200);
    expect(counts.strengthSessions).toBeGreaterThanOrEqual(140);
    expect(counts.strengthReviews).toBeGreaterThanOrEqual(140);
    expect(counts.weeklyReviews).toBe(104);
    for (const week of longData.plan.weeks) {
      expect(week.startDate).toBe(addDays(START_DATE, (week.weekNo - 1) * 7));
    }
    expect(longData).toEqual(
      generateDemoData({ seed: DEMO_SEED, startDate: START_DATE, weeks: 104 }),
    );
  });
});

describe('demo generator — 12-week scenario coverage (REQ-F01-6, REQ-F01-9)', () => {
  it('scenario 1: weeks 1-2 are clean normal blocks (all done, mid RPE, no pain/challenge/skip)', () => {
    for (const weekNumber of [1, 2]) {
      const week = findWeek(data.plan, weekNumber);
      for (const session of week.sessions.filter((candidate) => candidate.slot !== 'strength')) {
        const activity = activityForSession(data, session.id);
        const review = reviewForSession(data, session.id);
        expect(activity).not.toBeNull();
        expect(review).not.toBeNull();
        expect(review?.feltStrength).toBe(4);
        expect(review?.rpe).toBeGreaterThanOrEqual(5);
        expect(review?.rpe).toBeLessThanOrEqual(6);
        expect(review?.completion).toBe('as_planned');
        expect(review?.challenges).toEqual([]);
        expect(review?.painLabel).toBe('none');
        expect(review?.pain).toEqual([]);
      }
    }
    const week2Runs = data.runReviews.filter((review) => {
      const day = review.sessionDate;
      return day >= addDays(START_DATE, 7) && day <= addDays(START_DATE, 13);
    });
    expect(week2Runs).toHaveLength(2);
  });

  it('scenario 2: week 7 Sunday long run is missed with no activity and no review', () => {
    const longSession = sessionInWeek(findWeek(data.plan, 7), 'sun', 'long');
    expect(activityForSession(data, longSession.id)).toBeNull();
    expect(reviewForSession(data, longSession.id)).toBeNull();

    const qualitySession = sessionInWeek(findWeek(data.plan, 7), 'sat', 'quality');
    expect(activityForSession(data, qualitySession.id)).toBeNull();
    expect(activityForSession(data, qualitySession.id)).toBeNull();
  });

  it('scenario 3: two low-strength high-RPE weeks (feltStrength 1-2, RPE 8-9 on every run review)', () => {
    const reviewsByWeek = new Map<number, RunReview[]>();

    for (const review of data.runReviews) {
      const session = findPlannedSession(data.plan, review.plannedSessionId);
      if (session === null) {
        continue;
      }
      const week = data.plan.weeks.find((candidate) =>
        candidate.sessions.some((item) => item.id === session.id),
      );
      if (week === undefined) {
        continue;
      }
      const list = reviewsByWeek.get(week.weekNo) ?? [];
      list.push(review);
      reviewsByWeek.set(week.weekNo, list);
    }

    const lowWeeks = [...reviewsByWeek.entries()]
      .filter(([, reviews]) =>
        reviews.every(
          (review) =>
            review.feltStrength !== null &&
            review.feltStrength >= 1 &&
            review.feltStrength <= 2 &&
            review.rpe !== null &&
            review.rpe >= 8 &&
            review.rpe <= 9,
        ),
      )
      .map(([weekNo]) => weekNo)
      .sort((left, right) => left - right);

    expect(lowWeeks.length).toBeGreaterThanOrEqual(2);
    expect(lowWeeks).toContain(3);
    expect(lowWeeks).toContain(4);
    expect(reviewsByWeek.get(3)?.length).toBe(2);
    expect(reviewsByWeek.get(4)?.length).toBe(2);
  });

  it('scenario 4: left-calf niggle becomes pain (severity >= 4, stopped) and a follow-up follows', () => {
    const niggle = data.runReviews.find(
      (review) => review.painLabel === 'niggle' && review.painLevel === 'niggle',
    );
    expect(niggle).toBeDefined();
    expect(niggle?.pain).toEqual([
      {
        area: 'calf',
        side: 'left',
        severity: 3,
        character: 'tightness',
        when: 'during',
        effect: 'changed_form',
      },
    ]);

    const painReview = data.runReviews.find((review) => review.painLevel === 'pain');
    expect(painReview).toBeDefined();
    expect(painReview?.painLabel).toBe('pain');
    expect(painReview?.pain).toHaveLength(1);
    expect(painReview?.pain[0]?.area).toBe('calf');
    expect(painReview?.pain[0]?.side).toBe('left');
    expect(painReview?.pain[0]?.severity).toBeGreaterThanOrEqual(4);
    expect(painReview?.pain[0]?.effect).toBe('stopped');
    expect(painReview?.completion).toBe('stopped_early');
    expect(painReview?.completionReason).toBe('pain');
    expect(niggle).toBeDefined();
    expect(painReview).toBeDefined();
    if (niggle === undefined || painReview === undefined) {
      throw new Error('expected niggle and pain reviews');
    }
    expect(niggle.sessionDate < painReview.sessionDate).toBe(true);

    const linkedActivity = data.activities.find(
      (activity) => activity.id === painReview?.activityId,
    );
    expect(linkedActivity?.painFlag).toBe(true);

    const followUpAfterPain = data.followUps.find(
      (followUp) => followUp.date > (painReview?.sessionDate ?? ''),
    );
    expect(followUpAfterPain).toBeDefined();
    expect(
      data.strengthReviews.some((review) => review.id === followUpAfterPain?.strengthReviewId),
    ).toBe(true);
  });

  it('scenario 6: heat_humidity and stomach appear in at least 3 of the last 6 run reviews', () => {
    const lastSix = data.runReviews
      .slice()
      .sort((left, right) => left.sessionDate.localeCompare(right.sessionDate))
      .slice(-6);
    expect(lastSix).toHaveLength(6);

    const heatCount = lastSix.filter((review) =>
      review.challenges.includes('heat_humidity'),
    ).length;
    const stomachCount = lastSix.filter((review) => review.challenges.includes('stomach')).length;
    const bothCount = lastSix.filter(
      (review) =>
        review.challenges.includes('heat_humidity') && review.challenges.includes('stomach'),
    ).length;
    expect(heatCount).toBeGreaterThanOrEqual(3);
    expect(stomachCount).toBeGreaterThanOrEqual(3);
    expect(bothCount).toBeGreaterThanOrEqual(3);
  });

  it('scenario 7: at least two skipped sessions and three same-reason skips/shortened in four weeks', () => {
    const skipped = data.runReviews.filter((review) => review.completion === 'skipped');
    expect(skipped.length).toBeGreaterThanOrEqual(2);

    const skipOrShort = data.runReviews.filter(
      (review) =>
        (review.completion === 'skipped' || review.completion === 'shortened') &&
        review.completionReason === 'time',
    );
    expect(skipOrShort).toHaveLength(3);

    const finalDate = addDays(findWeek(data.plan, 12).startDate, 6);
    for (const review of skipOrShort) {
      expect(daysBetween(review.sessionDate, finalDate)).toBeLessThanOrEqual(28);
      expect(daysBetween(review.sessionDate, finalDate)).toBeGreaterThanOrEqual(0);
    }
  });

  it('scenario 8: RIR/extra sets reach R18/R19, overreach reaches R20 and soreness reaches R21', () => {
    const week1Mon = strengthReviewForWeek(data, 1, 'A');
    const week1Thu = strengthReviewForWeek(data, 1, 'C');
    const calfEntries = [week1Mon, week1Thu].map((review) =>
      review.exercises.find((exercise) => exercise.exerciseId === 'calf_raise_straight_knee'),
    );
    for (const entry of calfEntries) {
      expect(entry).toBeDefined();
      expect(entry?.repsInReserve).toBeGreaterThanOrEqual(3);
      expect(entry?.extraSetsPossible).toBeGreaterThanOrEqual(2);
      expect(entry?.form).toBe('clean');
      expect(entry?.sets.length).toBe(3);
      expect(entry?.sets.every((set) => set.done && set.reps >= (set.plannedReps ?? 0))).toBe(true);
    }

    const squat11 = strengthReviewForWeek(data, 11, 'A').exercises.find(
      (exercise) => exercise.exerciseId === 'back_squat',
    );
    const squat12 = strengthReviewForWeek(data, 12, 'A').exercises.find(
      (exercise) => exercise.exerciseId === 'back_squat',
    );
    for (const entry of [squat11, squat12]) {
      expect(entry).toBeDefined();
      expect(entry?.repsInReserve).toBe(0);
      expect(entry?.sets.some((set) => set.reps < (set.plannedReps ?? 0))).toBe(true);
    }

    const conflict = strengthReviewForWeek(data, 11, 'C');
    const followUp = followUpForReview(data, conflict.id);
    expect(followUp?.legSoreness).toBeGreaterThanOrEqual(2);
    expect(
      conflict.exercises.some(
        (exercise) =>
          !exercise.skipped &&
          /(squat|deadlift|rdl|lunge|leg|glute|hip|hamstring|quad|calf)/.test(exercise.exerciseId),
      ),
    ).toBe(true);
    const nextQuality = sessionInWeek(findWeek(data.plan, 11), 'sat', 'quality');
    expect(daysBetween(conflict.date, nextQuality.date)).toBe(2);
  });

  it('scenario 9: next-day soreness follow-ups are present and linked to strength reviews', () => {
    expect(data.followUps.length).toBeGreaterThan(0);
    for (const followUp of data.followUps) {
      const review = data.strengthReviews.find(
        (candidate) => candidate.id === followUp.strengthReviewId,
      );
      expect(review).toBeDefined();
      if (review !== undefined) {
        expect(daysBetween(review.date, followUp.date)).toBe(1);
      }
    }
    expect(data.followUps.some((followUp) => followUp.legSoreness >= 2)).toBe(true);
    expect(
      data.strengthReviews.filter((review) => followUpForReview(data, review.id) !== null).length,
    ).toBeGreaterThanOrEqual(1);
  });

  it('scenario 10: the R01-R14 trigger facts are readable from the dataset', () => {
    // R01 volume jump: week 6 actual volume is above 110% of the previous four non-recovery weeks.
    const previousAverage =
      [1, 2, 3, 5].reduce((sum, weekNo) => sum + findWeek(data.plan, weekNo).plannedKm, 0) / 4;
    const week6Start = findWeek(data.plan, 6).startDate;
    const week6End = addDays(week6Start, 6);
    const week6Km =
      data.activities
        .filter((activity) => activity.localDate >= week6Start && activity.localDate <= week6End)
        .reduce((sum, activity) => sum + activity.distanceM, 0) / 1_000;
    expect(week6Km).toBeGreaterThan(1.1 * previousAverage);

    // R02/R03: the missed week-7 quality and long sessions have no matching activity or skipped review.
    expect(
      activityForSession(data, sessionInWeek(findWeek(data.plan, 7), 'sat', 'quality').id),
    ).toBeNull();
    expect(
      activityForSession(data, sessionInWeek(findWeek(data.plan, 7), 'sun', 'long').id),
    ).toBeNull();

    // R04 easy HR above the calibrated ceiling (restingHr 58, maxHr 188 -> 155.5 bpm).
    const ceiling = 58 + 0.75 * (188 - 58);
    const easyActivities = data.activities
      .filter((activity) => {
        const session = findPlannedSession(data.plan, activity.plannedSessionId);
        return session?.kind === 'easy';
      })
      .sort((left, right) => left.localDate.localeCompare(right.localDate));
    const lastTwoEasy = easyActivities.slice(-2);
    expect(lastTwoEasy).toHaveLength(2);
    expect(lastTwoEasy.every((activity) => (activity.avgHr ?? 0) > ceiling)).toBe(true);
    const cleanEasy = easyActivities.filter(
      (activity) => activity.localDate <= addDays(START_DATE, 13),
    );
    expect(cleanEasy.length).toBeGreaterThanOrEqual(2);
    expect(cleanEasy.every((activity) => (activity.avgHr ?? 0) < ceiling)).toBe(true);

    // R05/R13 slow quality pair: the last two quality activities are > 15 s/km slower than target.
    const qualityActivities = data.activities
      .filter((activity) => {
        const session = findPlannedSession(data.plan, activity.plannedSessionId);
        return session?.kind === 'quality' || session?.kind === 'test';
      })
      .sort((left, right) => left.localDate.localeCompare(right.localDate));
    const lastTwoQuality = qualityActivities.slice(-2);
    expect(lastTwoQuality).toHaveLength(2);
    for (const activity of lastTwoQuality) {
      const session = findPlannedSession(data.plan, activity.plannedSessionId);
      const target = session?.targets[0]?.paceSecPerKm ?? null;
      expect(target).not.toBeNull();
      expect(paceSecPerKm(activity) - (target ?? 0)).toBeGreaterThan(15);
      expect(paceSecPerKm(activity) - (target ?? 0)).toBeGreaterThan(10);
    }

    // R06 easy/long too fast: a long run is faster than the easy-range fast limit (443 - 15 = 428).
    const easyLong = data.activities.filter((activity) => {
      const session = findPlannedSession(data.plan, activity.plannedSessionId);
      return session?.kind === 'easy' || session?.kind === 'long';
    });
    expect(easyLong.some((activity) => paceSecPerKm(activity) < 428)).toBe(true);
    const cleanEasyLong = easyLong.filter(
      (activity) => activity.localDate <= addDays(START_DATE, 13),
    );
    expect(cleanEasyLong.every((activity) => paceSecPerKm(activity) >= 428)).toBe(true);

    // R07 high RPE: an RPE 9 run review exists (and RPE 8 on the next two reviews within 5 days).
    expect(data.runReviews.some((review) => review.rpe === 9)).toBe(true);
    const highRpeDates = data.runReviews
      .filter((review) => (review.rpe ?? 0) >= 8)
      .map((review) => review.sessionDate)
      .sort();
    expect(highRpeDates.length).toBeGreaterThanOrEqual(2);
    const lastHigh = highRpeDates[highRpeDates.length - 1] as string;
    expect(highRpeDates.some((date) => date !== lastHigh && daysBetween(date, lastHigh) <= 5)).toBe(
      true,
    );

    // R09 fueling threshold: a long run reaches exactly 18 km.
    expect(data.activities.some((activity) => activity.distanceM >= 18_000)).toBe(true);

    // R11 race/test: the week-8 time trial has an activity within the last-7-days window.
    const timeTrial = sessionInWeek(findWeek(data.plan, 8), 'sat', 'quality');
    expect(timeTrial.kind).toBe('test');
    expect(activityForSession(data, timeTrial.id)).not.toBeNull();

    // R12 easy trend: easy runs exist in both the recent 14 days and the prior 14 days.
    const finalDate = addDays(findWeek(data.plan, 12).startDate, 6);
    const easyDates = easyActivities.map((activity) => activity.localDate);
    expect(
      easyDates.some((date) => {
        const age = daysBetween(date, finalDate);
        return age >= 0 && age < 14;
      }),
    ).toBe(true);
    expect(
      easyDates.some((date) => {
        const age = daysBetween(date, finalDate);
        return age >= 14 && age < 28;
      }),
    ).toBe(true);

    // R14 stale-fitness date span: the latest result is older than 56 days at the final week.
    expect(daysBetween(DEMO_PROFILE.results[0]?.date ?? '', finalDate)).toBeGreaterThan(56);
  });

  it('keeps synthetic free text inside the schema caps with no control characters', () => {
    const texts: string[] = [];
    for (const activity of data.activities) {
      if (activity.note !== null) {
        texts.push(activity.note);
      }
    }
    for (const review of data.runReviews) {
      if (review.note !== undefined) {
        texts.push(review.note);
      }
    }
    for (const review of data.weeklyReviews) {
      if (review.note !== undefined) {
        texts.push(review.note);
      }
    }
    for (const text of texts) {
      expect(text.length).toBeLessThanOrEqual(200);
      const hasControl = Array.from(text).some((char) => {
        const code = char.charCodeAt(0);
        return (code <= 31 && code !== 9 && code !== 10) || (code >= 127 && code <= 159);
      });
      expect(hasControl).toBe(false);
      expect(/<|>/.test(text)).toBe(false);
    }
  });
});
