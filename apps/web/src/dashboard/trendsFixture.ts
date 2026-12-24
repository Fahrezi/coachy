import {
  activitySchema,
  fitnessProfileSchema,
  goalSchema,
  planSchema,
  runReviewSchema,
  strengthReviewSchema,
  type Activity,
  type Plan,
  type RunReview,
  type StrengthReview,
} from '@coach/shared';

import type { DashboardRecords } from './records';

/**
 * Deterministic 2-year Trends fixture (REQ-F04-10, DR-113): 104 weeks, ~200 activities, ~200 run
 * reviews and 100 strength reviews. Test-only module: never imported by app code. It uses only
 * fixed arithmetic on one UTC anchor date, so every run produces the same records.
 */
export const TWO_YEAR_NOW = '2026-12-06T05:00:00.000Z';

const ANCHOR_MONDAY = '2024-12-02';
const WEEK_COUNT = 104;

function addDays(localDate: string, days: number): string {
  return new Date(Date.parse(`${localDate}T00:00:00.000Z`) + days * 86_400_000)
    .toISOString()
    .slice(0, 10);
}

/** A canonical 26-char ULID for a fixture record (counter in six trailing digits). */
function id(counter: number): string {
  return `01J${'0'.repeat(17)}${String(counter).padStart(6, '0')}`;
}

const envelope = (counter: number, at: string) => ({
  id: id(counter),
  schemaVersion: 1 as const,
  createdAt: at,
  updatedAt: at,
  deletedAt: null,
});

export interface TwoYearFixture {
  readonly records: DashboardRecords;
  readonly plan: Plan;
  readonly activityCount: number;
  readonly runReviewCount: number;
  readonly strengthReviewCount: number;
}

export function createTwoYearRecords(): TwoYearFixture {
  let counter = 1_000;
  const nextId = (): string => {
    counter += 1;
    return id(counter);
  };

  const activities: Activity[] = [];
  const runReviews: RunReview[] = [];
  const strengthReviews: StrengthReview[] = [];
  const weeks: Plan['weeks'][number][] = [];

  for (let index = 0; index < WEEK_COUNT; index += 1) {
    const weekNo = index + 1;
    const startDate = addDays(ANCHOR_MONDAY, index * 7);
    const qualityId = nextId();
    const qualityDate = addDays(startDate, 2);
    const longId = nextId();
    const longDate = addDays(startDate, 6);
    const strengthId = nextId();
    const strengthDate = addDays(startDate, 3);
    const plannedKm = 30 + (index % 5) * 5;
    const isRecovery = index % 4 === 3;
    const strengthDistance = 0;

    const weekSessions = [
      {
        id: qualityId,
        weekNo,
        day: 'wed' as const,
        date: qualityDate,
        slot: 'quality' as const,
        kind: 'interval',
        title: `Intervals ${String(weekNo)}`,
        plannedDistanceM: 8_000,
        targets: [{ label: 'interval', paceSecPerKm: 300 }],
        strengthTemplate: null,
        templateSessionId: null,
      },
      {
        id: longId,
        weekNo,
        day: 'sun' as const,
        date: longDate,
        slot: 'long' as const,
        kind: 'long',
        title: `Long run ${String(weekNo)}`,
        plannedDistanceM: 18_000 + (index % 5) * 1_000,
        targets: [{ label: 'easy', paceSecPerKm: 370 }],
        strengthTemplate: null,
        templateSessionId: null,
      },
      {
        id: strengthId,
        weekNo,
        day: 'thu' as const,
        date: strengthDate,
        slot: 'strength' as const,
        kind: 'strength',
        title: `Strength ${String(weekNo)}`,
        plannedDistanceM: strengthDistance,
        targets: [],
        strengthTemplate: 'A' as const,
        templateSessionId: null,
      },
    ];

    weeks.push({
      weekNo,
      phase:
        index % 40 < 12 ? 'base' : index % 40 < 28 ? 'build' : index % 40 < 36 ? 'peak' : 'taper',
      startDate,
      plannedKm,
      isRecovery,
      sessions: weekSessions,
    });

    const longDistance = 18_000 + (index % 5) * 1_000;
    const longDuration = Math.round((longDistance / 1000) * 375);
    const qualityDistance = 8_000;
    const qualityDuration = Math.round((qualityDistance / 1000) * 365);

    for (const [sessionId, date, distanceM, movingTimeS, startHour] of [
      [qualityId, qualityDate, qualityDistance, qualityDuration, '10'],
      [longId, longDate, longDistance, longDuration, '23'],
    ] as const) {
      const activityId = nextId();
      const startTime = `${addDays(date, startHour === '23' ? 0 : 0)}T${startHour}:00:00.000Z`;
      const activity = activitySchema.parse({
        ...envelope(Number(activityId.slice(-6)), startTime),
        id: activityId,
        source: 'manual',
        startTime,
        localDate: date,
        distanceM,
        movingTimeS,
        avgHr: 140,
        maxHr: 160,
        cadence: 178,
        elevationGainM: 40,
        rpe: null,
        painFlag: false,
        note: null,
        plannedSessionId: sessionId,
        fileSha256: null,
        laps: [],
      });
      activities.push(activity);

      const isPainRun = index % 11 === 5 && sessionId === longId;
      runReviews.push(
        runReviewSchema.parse({
          ...envelope(Number(activityId.slice(-6)) + 500_000, startTime),
          id: id(Number(activityId.slice(-6)) + 500_000),
          plannedSessionId: sessionId,
          activityId,
          sessionDate: date,
          reviewedAt: `${date}T16:00:00.000Z`,
          lateByHours: 0,
          feltStrength: 1 + (index % 5),
          rpe: 3 + (index % 7),
          painLabel: isPainRun ? 'niggle' : 'none',
          pain: isPainRun
            ? [
                {
                  area: 'knee',
                  side: index % 2 === 0 ? 'left' : 'right',
                  severity: 2,
                  effect: 'none',
                },
              ]
            : [],
          painLevel: isPainRun ? 'niggle' : 'none',
          challenges: [['legs_heavy', 'heat_humidity', 'mental'][index % 3] ?? 'mental'],
        }),
      );
    }

    if (index < 100) {
      strengthReviews.push(
        strengthReviewSchema.parse({
          ...envelope(Number(strengthId.slice(-6)) + 900_000, `${strengthDate}T12:00:00.000Z`),
          id: id(Number(strengthId.slice(-6)) + 900_000),
          plannedSessionId: strengthId,
          date: strengthDate,
          template: 'A',
          exercises: [
            {
              exerciseId: 'squat-or-leg-press',
              sets: [
                {
                  setNo: 1,
                  plannedReps: null,
                  plannedWeightKg: null,
                  reps: 8,
                  weightKg: 20 + (index % 10) * 2.5,
                  done: true,
                },
              ],
              repsInReserve: index % 5,
            },
            {
              exerciseId: 'calf-raise',
              sets: [
                {
                  setNo: 1,
                  plannedReps: null,
                  plannedWeightKg: null,
                  reps: 12,
                  weightKg: 10,
                  done: true,
                },
              ],
            },
          ],
          strengthFeel: 1 + (index % 5),
          rpe: 4 + (index % 6),
          challenges: index % 3 === 0 ? ['low_energy'] : [],
          painLabel: 'none',
          pain: [],
          painLevel: 'none',
          reviewedAt: `${strengthDate}T12:00:00.000Z`,
          lateByHours: 0,
        }),
      );
    }
  }

  const profile = fitnessProfileSchema.parse({
    ...envelope(1, '2024-12-01T00:00:00.000Z'),
    results: [
      { distance_m: 5_000, time_s: 1_500, date: '2024-12-14', allOut: true },
      { distance_m: 10_000, time_s: 3_200, date: '2025-06-14', allOut: true },
      { distance_m: 21_097.5, time_s: 7_200, date: '2026-05-03', allOut: true },
      { distance_m: 5_000, time_s: 1_380, date: '2026-09-12', allOut: true },
    ],
    longestRecentRunKm: 20,
    avgWeeklyKm4w: 40,
    runsPerWeek: 3,
    runDays: ['tue', 'thu', 'sun'],
    strengthDays: ['mon'],
    experienceMonths: 48,
    injuryHistory: 'none',
  });

  const goal = goalSchema.parse({
    ...envelope(2, '2024-12-01T00:00:00.000Z'),
    distance_m: 42_195,
    time_s: 14_400,
    raceDate: '2027-04-01',
  });

  const plan = planSchema.parse({
    ...envelope(3, '2024-12-01T00:00:00.000Z'),
    templateId: 'marathon-2day-v1',
    version: 1,
    inputHash: 'two-year-hash',
    weeks,
  });

  return {
    records: {
      plan,
      plans: [plan],
      activities,
      runReviews,
      strengthReviews,
      strengthSessions: [],
      followUps: [],
      profile,
      goal,
      weeklyReviews: [],
      skipped: 0,
    },
    plan,
    activityCount: activities.length,
    runReviewCount: runReviews.length,
    strengthReviewCount: strengthReviews.length,
  };
}
