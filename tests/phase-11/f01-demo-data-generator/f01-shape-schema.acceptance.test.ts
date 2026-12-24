/**
 * Phase 11 F01 — dataset shape and schema validity acceptance (AC-F01-3,
 * AC-F01-4, AC-F01-9; REQ-F01-5, REQ-F01-7, REQ-F01-9; DR-131 C, DR-131 E).
 *
 * The 12-week and 104-week datasets have exactly the contracted eleven keys
 * (no `advice`, no `adjustments`, no `drafts`), the Appendix A profile/goal/
 * settings verbatim, a structurally valid plan (Saturday quality, Sunday long,
 * Strength A/B/C on Mon/Wed/Thu, every 4th week recovery), every record passes
 * its shared Zod schema, every record carries the envelope with a canonical
 * ULID, cross-references resolve, counts match `demoDatasetCounts`, and every
 * completed week has its WeeklyReview.
 */
import { describe, expect, it } from 'vitest';

import {
  DEFAULT_AI_MONTHLY_CALL_BUDGET,
  RECORD_SCHEMA_VERSION,
  activityLapSchema,
  activitySchema,
  fitnessProfileSchema,
  goalSchema,
  isUlid,
  nextDayFollowUpSchema,
  planSchema,
  runReviewSchema,
  strengthReviewSchema,
  strengthSessionSchema,
  demoDatasetCounts,
  userSettingsSchema,
  weeklyReviewSchema,
} from '@coach/shared';
import type { DemoData } from '@coach/shared';

import {
  DEMO_COUNT_KEYS,
  DEMO_DATA_KEYS,
  START_DATE,
  WEEKS_TWO_YEAR,
  addDays,
  followUpsForReview,
  reviewDataset,
  strengthReviewsForSession,
  twoYearDataset,
  weekNoOf,
  weekdayOf,
} from './f01-fixtures';

interface ParseResultLike {
  success: boolean;
  error?: {
    issues?: ReadonlyArray<{ path?: ReadonlyArray<string | number>; message?: string }>;
  };
}

interface SchemaLike {
  safeParse(value: unknown): ParseResultLike;
}

function expectAllValid(label: string, items: readonly unknown[], schema: SchemaLike): void {
  for (let index = 0; index < items.length; index += 1) {
    const result = schema.safeParse(items[index]);
    if (!result.success) {
      const issue = result.error?.issues?.[0];
      const path = issue?.path?.join('.') ?? '<root>';
      throw new Error(`${label}[${index}] failed ${path}: ${issue?.message ?? 'invalid'}`);
    }
  }
}

/** All record collections that carry the record envelope. */
function envelopedRecords(data: DemoData): Array<
  [
    string,
    {
      id: string;
      schemaVersion: number;
      createdAt: string;
      updatedAt: string;
      deletedAt: string | null;
    },
  ]
> {
  const named: Array<
    [
      string,
      Array<{
        id: string;
        schemaVersion: number;
        createdAt: string;
        updatedAt: string;
        deletedAt: string | null;
      }>,
    ]
  > = [
    ['profile', [data.profile]],
    ['goal', [data.goal]],
    ['settings', [data.settings]],
    ['plan', [data.plan]],
    ['activities', data.activities],
    ['strengthSessions', data.strengthSessions],
    ['runReviews', data.runReviews],
    ['strengthReviews', data.strengthReviews],
    ['followUps', data.followUps],
    ['weeklyReviews', data.weeklyReviews],
  ];
  return named.flatMap(([name, records]) =>
    records.map(
      (record, index) => [`${name}[${index}]`, record] as [string, (typeof records)[number]],
    ),
  );
}

function expectPlanStructure(data: DemoData, weeks: number): void {
  expect(data.plan.weeks).toHaveLength(weeks);
  const sessionIds = new Set<string>();

  for (const [index, week] of [...data.plan.weeks]
    .sort((left, right) => left.weekNo - right.weekNo)
    .entries()) {
    const weekNo = index + 1;
    expect(week.weekNo).toBe(weekNo);
    expect(week.startDate).toBe(addDays(START_DATE, index * 7));
    expect(weekdayOf(week.startDate)).toBe('mon');
    expect(week.isRecovery).toBe(weekNo % 4 === 0);
    expect(week.plannedKm).toBeGreaterThan(0);

    for (const session of week.sessions) {
      expect(session.weekNo).toBe(weekNo);
      expect(session.date >= week.startDate).toBe(true);
      expect(session.date <= addDays(week.startDate, 6)).toBe(true);
      expect(weekdayOf(session.date)).toBe(session.day);
      expect(sessionIds.has(session.id)).toBe(false);
      sessionIds.add(session.id);
    }

    const saturdayQuality = week.sessions.find(
      (session) => weekdayOf(session.date) === 'sat' && session.slot === 'quality',
    );
    const sundayLong = week.sessions.find(
      (session) => weekdayOf(session.date) === 'sun' && session.slot === 'long',
    );
    expect(saturdayQuality, `week ${weekNo} Saturday quality`).toBeDefined();
    expect(sundayLong, `week ${weekNo} Sunday long`).toBeDefined();

    const strengthByDay = new Map(
      week.sessions
        .filter((session) => session.slot === 'strength')
        .map((session) => [session.day, session.strengthTemplate]),
    );
    expect(strengthByDay.get('mon'), `week ${weekNo} Monday Strength A`).toBe('A');
    expect(strengthByDay.get('wed'), `week ${weekNo} Wednesday Strength B`).toBe('B');
    expect(strengthByDay.get('thu'), `week ${weekNo} Thursday Strength C`).toBe('C');
  }
}

function expectAllSchemas(data: DemoData): void {
  expect(fitnessProfileSchema.safeParse(data.profile).success).toBe(true);
  expect(goalSchema.safeParse(data.goal).success).toBe(true);
  expect(userSettingsSchema.safeParse(data.settings).success).toBe(true);
  expect(planSchema.safeParse(data.plan).success).toBe(true);

  expectAllValid('activities', data.activities, activitySchema);
  expectAllValid('laps', data.laps, activityLapSchema);
  expectAllValid('strengthSessions', data.strengthSessions, strengthSessionSchema);
  expectAllValid('runReviews', data.runReviews, runReviewSchema);
  expectAllValid('strengthReviews', data.strengthReviews, strengthReviewSchema);
  expectAllValid('followUps', data.followUps, nextDayFollowUpSchema);
  expectAllValid('weeklyReviews', data.weeklyReviews, weeklyReviewSchema);
}

describe('AC-F01-3 — exact DemoData shape (no advice/adjustments/drafts)', () => {
  it('has exactly the eleven contracted keys for 12 and 104 weeks and no advice, adjustments or drafts', () => {
    for (const data of [reviewDataset(), twoYearDataset()]) {
      expect(Object.keys(data).sort()).toEqual([...DEMO_DATA_KEYS]);
      expect(DEMO_DATA_KEYS).toHaveLength(11);
      expect('advice' in data).toBe(false);
      expect('adjustments' in data).toBe(false);
      expect('drafts' in data).toBe(false);
    }
  });

  it('carries the Appendix A profile verbatim in the profile record', () => {
    const profile = reviewDataset().profile;

    expect(profile.results).toEqual([
      { distance_m: 21097.5, time_s: 8542, date: '2026-08-23', allOut: true },
    ]);
    expect(profile.longestRecentRunKm).toBe(12);
    expect(profile.avgWeeklyKm4w).toBe(20);
    expect(profile.runsPerWeek).toBe(2);
    expect(profile.runDays).toEqual(['sat', 'sun']);
    expect(profile.strengthDays).toEqual(['mon', 'wed', 'thu']);
    expect(profile.experienceMonths).toBe(7);
    expect(profile.injuryHistory).toBe('none');
  });

  it('carries the Appendix A goal and the Jakarta metric settings with AI off/default', () => {
    const data = reviewDataset();

    expect(data.goal.distance_m).toBe(42195);
    expect(data.goal.time_s).toBe(14400);
    expect(data.goal.raceDate).toBe('2027-06-20');

    expect(data.settings.units).toBe('metric');
    expect(data.settings.timezone).toBe('Asia/Jakarta');
    expect(data.settings.defaultSessionTimes).toEqual({
      quality: '05:30',
      long: '05:00',
      strength: '18:00',
    });
    expect(data.settings.ai.enabled).toBe(false);
    expect(data.settings.ai.monthlyCallBudget).toBe(DEFAULT_AI_MONTHLY_CALL_BUDGET);
  });
});

describe('AC-F01-3 — plan structure', () => {
  it('builds the 12-week and 104-week plans on the built-in template with the contracted weekly structure', () => {
    const data12 = reviewDataset();
    expect(data12.plan.templateId).toBe('marathon-2day-v1');
    expect(data12.plan.version).toBe(1);
    expect(typeof data12.plan.inputHash).toBe('string');
    expect(data12.plan.inputHash.length).toBeGreaterThan(0);
    expectPlanStructure(data12, 12);

    const data104 = twoYearDataset();
    expect(data104.plan.templateId).toBe('marathon-2day-v1');
    expect(data104.plan.version).toBe(1);
    expectPlanStructure(data104, WEEKS_TWO_YEAR);
  });
});

describe('AC-F01-4 — every record validates through its shared schema', () => {
  it('validates every 12-week and 104-week record against its shared schema', () => {
    expectAllSchemas(reviewDataset());
    expectAllSchemas(twoYearDataset());
  });
});

describe('AC-F01-5 — envelopes and deterministic ids', () => {
  it('stamps every record with schemaVersion 1, deletedAt null, ISO Z timestamps and unique canonical ULIDs', () => {
    for (const data of [reviewDataset(), twoYearDataset()]) {
      const records = envelopedRecords(data);
      const ids = new Set<string>();

      for (const [label, record] of records) {
        expect(record.schemaVersion, label).toBe(RECORD_SCHEMA_VERSION);
        expect(record.deletedAt, label).toBeNull();
        expect(isUlid(record.id), `${label} id`).toBe(true);
        expect(ids.has(record.id), `${label} duplicate id`).toBe(false);
        ids.add(record.id);
        expect(record.createdAt.endsWith('Z'), `${label} createdAt`).toBe(true);
        expect(record.updatedAt.endsWith('Z'), `${label} updatedAt`).toBe(true);
        expect(Number.isFinite(Date.parse(record.createdAt)), `${label} createdAt parse`).toBe(
          true,
        );
        expect(Number.isFinite(Date.parse(record.updatedAt)), `${label} updatedAt parse`).toBe(
          true,
        );
      }

      for (const week of data.plan.weeks) {
        for (const session of week.sessions) {
          expect(isUlid(session.id), `week ${week.weekNo} session id`).toBe(true);
          expect(ids.has(session.id), `duplicate session id ${session.id}`).toBe(false);
          ids.add(session.id);
        }
      }
    }
  });
});

describe('REQ-F01-9 — references, laps and review coverage', () => {
  it('keeps every cross-reference resolvable and gives every activity 2–4 laps', () => {
    const data = reviewDataset();
    const sessionById = new Map(
      data.plan.weeks.flatMap((week) =>
        week.sessions.map((session) => [session.id, session] as const),
      ),
    );
    const activityIds = new Set(data.activities.map((activity) => activity.id));
    const reviewIds = new Set(data.strengthReviews.map((review) => review.id));

    for (const activity of data.activities) {
      expect(activity.laps.length).toBeGreaterThanOrEqual(2);
      expect(activity.laps.length).toBeLessThanOrEqual(4);
      if (activity.plannedSessionId !== null) {
        const session = sessionById.get(activity.plannedSessionId);
        expect(session, `activity ${activity.id} planned session`).toBeDefined();
        expect(session?.slot).not.toBe('strength');
        expect(session?.date).toBe(activity.localDate);
      }
    }

    const flattenedLaps = data.activities.flatMap((activity) => activity.laps);
    expect(data.laps).toHaveLength(flattenedLaps.length);

    for (const session of data.plan.weeks.flatMap((week) => week.sessions)) {
      if (session.slot !== 'strength') {
        continue;
      }
      for (const logged of data.strengthSessions) {
        if (logged.plannedSessionId === session.id) {
          expect(logged.date).toBe(session.date);
          expect(logged.template).toBe(session.strengthTemplate);
        }
      }
    }

    for (const logged of data.strengthSessions) {
      if (logged.plannedSessionId !== null) {
        expect(sessionById.has(logged.plannedSessionId)).toBe(true);
      }
    }
    for (const review of data.runReviews) {
      if (review.plannedSessionId !== null) {
        expect(sessionById.has(review.plannedSessionId)).toBe(true);
      }
      if (review.activityId !== null) {
        expect(activityIds.has(review.activityId)).toBe(true);
        const linked = data.activities.find((activity) => activity.id === review.activityId);
        expect(linked?.localDate).toBe(review.sessionDate);
      }
    }
    for (const review of data.strengthReviews) {
      if (review.plannedSessionId !== null) {
        expect(sessionById.has(review.plannedSessionId)).toBe(true);
      }
    }
    for (const followUp of data.followUps) {
      expect(reviewIds.has(followUp.strengthReviewId)).toBe(true);
    }
  });

  it('reports the exact eight demoDatasetCounts keys and actual array lengths for 12 and 104 weeks', () => {
    for (const data of [reviewDataset(), twoYearDataset()]) {
      const counts = demoDatasetCounts(data);
      expect(Object.keys(counts).sort()).toEqual([...DEMO_COUNT_KEYS]);
      expect(DEMO_COUNT_KEYS).toHaveLength(8);
      expect(counts.activities).toBe(data.activities.length);
      expect(counts.laps).toBe(data.laps.length);
      expect(counts.strengthSessions).toBe(data.strengthSessions.length);
      expect(counts.runReviews).toBe(data.runReviews.length);
      expect(counts.strengthReviews).toBe(data.strengthReviews.length);
      expect(counts.followUps).toBe(data.followUps.length);
      expect(counts.weeklyReviews).toBe(data.weeklyReviews.length);
      expect(counts.planWeeks).toBe(data.plan.weeks.length);
    }
    expect(demoDatasetCounts(reviewDataset()).planWeeks).toBe(12);
    expect(demoDatasetCounts(twoYearDataset()).planWeeks).toBe(104);
  });

  it('has a WeeklyReview for every week and a StrengthReview for every strength session, and every run activity has a RunReview', () => {
    for (const data of [reviewDataset(), twoYearDataset()]) {
      const weeks = data.plan.weeks.length;
      expect(data.weeklyReviews).toHaveLength(weeks);
      const weekNos = data.weeklyReviews.map((review) => review.weekNo).sort((a, b) => a - b);
      expect(weekNos).toEqual(Array.from({ length: weeks }, (_, index) => index + 1));

      for (const logged of data.strengthSessions) {
        const reviews = strengthReviewsForSession(data, logged);
        expect(reviews.length, `strength session ${logged.id} review`).toBeGreaterThan(0);
        for (const review of reviews) {
          expect(review.date).toBe(logged.date);
          expect(review.template).toBe(logged.template);
          for (const followUp of followUpsForReview(data, review)) {
            expect(followUp.date).toBe(addDays(review.date, 1));
          }
        }
      }

      for (const activity of data.activities) {
        const reviewed = data.runReviews.some(
          (review) =>
            review.activityId === activity.id ||
            (review.activityId === null && review.sessionDate === activity.localDate),
        );
        expect(reviewed, `activity ${activity.id} run review`).toBe(true);
        expect(weekNoOf(data, activity.localDate)).toBeGreaterThanOrEqual(1);
      }
    }
  });
});
