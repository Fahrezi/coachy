import { describe, expect, it } from 'vitest';

import { INSIGHTS_CONFIG, summarizeActuals, type InsightPlan, type InsightActivity } from './insights';

function makePlan(): InsightPlan {
  return {
    weeks: [
      {
        weekNo: 1,
        startDate: '2026-12-01',
        sessions: [
          {
            id: 's-easy',
            weekNo: 1,
            date: '2026-12-01',
            slot: 'easy',
            kind: 'easy',
            title: 'Easy run',
            plannedDistanceM: 5000,
            targets: [{ label: 'pace', paceSecPerKm: 360 }],
          },
          {
            id: 's-quality',
            weekNo: 1,
            date: '2026-12-03',
            slot: 'quality',
            kind: 'quality',
            title: 'Quality session',
            plannedDistanceM: 6000,
            targets: [{ label: 'pace', paceSecPerKm: 300 }],
          },
          {
            id: 's-unplanned',
            weekNo: 1,
            date: '2026-12-04',
            slot: 'easy',
            kind: 'easy',
            title: 'No pace target',
            plannedDistanceM: 4000,
            targets: [{ label: 'effort', paceSecPerKm: null }],
          },
          {
            id: 's-future',
            weekNo: 1,
            date: '2026-12-20',
            slot: 'long',
            kind: 'long',
            title: 'Future long run',
            plannedDistanceM: 12000,
            targets: [{ label: 'pace', paceSecPerKm: 380 }],
          },
          {
            id: 's-strength',
            weekNo: 1,
            date: '2026-12-02',
            slot: 'strength',
            kind: 'strength',
            title: 'Strength',
            plannedDistanceM: 0,
            targets: [],
          },
        ],
      },
      {
        weekNo: 2,
        startDate: '2026-12-08',
        sessions: [
          {
            id: 's-long',
            weekNo: 2,
            date: '2026-12-08',
            slot: 'long',
            kind: 'long',
            title: 'Long run',
            plannedDistanceM: 10000,
            targets: [{ label: 'pace', paceSecPerKm: 400 }],
          },
        ],
      },
    ],
  };
}

function makeActivities(): readonly InsightActivity[] {
  return [
    // On target: 5,000 m in 1,800 s = 360 s/km (delta 0).
    { id: 'a-easy', localDate: '2026-12-01', distanceM: 5000, movingTimeS: 1800, plannedSessionId: 's-easy', deletedAt: null },
    // Faster: 6,000 m in 1,740 s = 290 s/km (delta -10).
    { id: 'a-quality', localDate: '2026-12-03', distanceM: 6000, movingTimeS: 1740, plannedSessionId: 's-quality', deletedAt: null },
    // Unlinked same-date activity pairs with the session that has no pace target.
    { id: 'a-unplanned', localDate: '2026-12-04', distanceM: 4200, movingTimeS: 1638, plannedSessionId: null, deletedAt: null },
    // Slower long run: 10,000 m in 4,200 s = 420 s/km (delta +20), plus two linked activities sum.
    { id: 'a-long-1', localDate: '2026-12-08', distanceM: 6000, movingTimeS: 2520, plannedSessionId: 's-long', deletedAt: null },
    { id: 'a-long-2', localDate: '2026-12-08', distanceM: 4000, movingTimeS: 1680, plannedSessionId: 's-long', deletedAt: null },
    // Deleted, future and unmatched activities are ignored.
    { id: 'a-deleted', localDate: '2026-12-01', distanceM: 9000, movingTimeS: 1000, plannedSessionId: 's-easy', deletedAt: '2026-12-02T00:00:00.000Z' },
    { id: 'a-future', localDate: '2026-12-21', distanceM: 5000, movingTimeS: 1500, plannedSessionId: 's-future', deletedAt: null },
    { id: 'a-unmatched', localDate: '2026-12-05', distanceM: 3000, movingTimeS: 900, plannedSessionId: null, deletedAt: null },
  ];
}

describe('INSIGHTS_CONFIG', () => {
  it('is frozen and carries the documented rolling/fatigue/confidence constants', () => {
    expect(Object.isFrozen(INSIGHTS_CONFIG)).toBe(true);
    expect(Object.isFrozen(INSIGHTS_CONFIG.kindWeights)).toBe(true);
    expect(INSIGHTS_CONFIG.rollingWindowDays).toBe(42);
    expect(INSIGHTS_CONFIG.raceAnchorWindowDays).toBe(56);
    expect(INSIGHTS_CONFIG.onTargetToleranceSecPerKm).toBe(5);
    expect(INSIGHTS_CONFIG.fatigueDampingFactor).toBeGreaterThan(0);
    expect(INSIGHTS_CONFIG.fatigueDampingFactor).toBeLessThan(1);
    expect(INSIGHTS_CONFIG.highConfidenceSessions).toBeGreaterThan(
      INSIGHTS_CONFIG.mediumConfidenceSessions,
    );
  });
});

describe('summarizeActuals', () => {
  it('summarizes completed planned sessions, weekly aggregates and the plan average', () => {
    const result = summarizeActuals({
      plan: makePlan(),
      activities: makeActivities(),
      runReviews: [],
      nowLocalDate: '2026-12-10',
    });

    expect(result.sessions.map((session) => session.sessionId)).toEqual([
      's-easy',
      's-quality',
      's-unplanned',
      's-long',
    ]);

    const easy = result.sessions[0];
    expect(easy?.actualPaceSecPerKm).toBeCloseTo(360, 8);
    expect(easy?.paceDeltaSecPerKm).toBeCloseTo(0, 8);
    expect(easy?.distanceDeltaM).toBe(0);
    expect(easy?.status).toBe('on_target');

    const quality = result.sessions[1];
    expect(quality?.actualPaceSecPerKm).toBeCloseTo(290, 8);
    expect(quality?.paceDeltaSecPerKm).toBeCloseTo(-10, 8);
    expect(quality?.status).toBe('faster');

    const unplanned = result.sessions[2];
    expect(unplanned?.actualDistanceM).toBe(4200);
    expect(unplanned?.actualPaceSecPerKm).toBeCloseTo(390, 8);
    expect(unplanned?.plannedPaceSecPerKm).toBeNull();
    expect(unplanned?.paceDeltaSecPerKm).toBeNull();
    expect(unplanned?.distanceDeltaM).toBe(200);
    expect(unplanned?.status).toBe('unknown');

    const long = result.sessions[3];
    expect(long?.actualDistanceM).toBe(10000);
    expect(long?.actualDurationS).toBe(4200);
    expect(long?.actualPaceSecPerKm).toBeCloseTo(420, 8);
    expect(long?.paceDeltaSecPerKm).toBeCloseTo(20, 8);
    expect(long?.status).toBe('slower');

    expect(result.weeks).toHaveLength(2);
    const week1 = result.weeks[0];
    expect(week1?.weekNo).toBe(1);
    expect(week1?.startDate).toBe('2026-12-01');
    expect(week1?.sessionCount).toBe(3);
    expect(week1?.plannedDistanceM).toBe(15000);
    expect(week1?.actualDistanceM).toBe(15200);
    expect(week1?.distanceDeltaM).toBe(200);
    expect(week1?.avgDistanceDeltaM).toBeCloseTo(200 / 3, 8);
    expect(week1?.actualDurationS).toBe(1800 + 1638 + 1740);
    expect(week1?.actualAvgPaceSecPerKm).toBeCloseTo((1800 + 1638 + 1740) / 15.2, 8);
    expect(week1?.plannedAvgPaceSecPerKm).toBeCloseTo(
      (360 * 5000 + 300 * 6000) / (5000 + 6000),
      8,
    );
    expect(week1?.paceDeltaSecPerKm).toBeCloseTo(
      (1800 + 1740) / 11 - (360 * 5000 + 300 * 6000) / 11000,
      8,
    );
    expect(week1?.status).toBe('faster');

    const week2 = result.weeks[1];
    expect(week2?.weekNo).toBe(2);
    expect(week2?.sessionCount).toBe(1);
    expect(week2?.startDate).toBe('2026-12-08');
    expect(week2?.actualAvgPaceSecPerKm).toBeCloseTo(420, 8);
    expect(week2?.status).toBe('slower');

    expect(result.planAvg?.sessionCount).toBe(4);
    expect(result.planAvg?.plannedDistanceM).toBe(25000);
    expect(result.planAvg?.actualDistanceM).toBe(25200);
    expect(result.planAvg?.actualDurationS).toBe(1800 + 1638 + 1740 + 4200);
    expect(result.planAvg?.avgDistanceDeltaM).toBeCloseTo(200 / 4, 8);
    expect(result.planAvg?.plannedAvgPaceSecPerKm).toBeCloseTo(
      (360 * 5000 + 300 * 6000 + 400 * 10000) / 21000,
      8,
    );
    expect(result.planAvg?.paceDeltaSecPerKm).toBeCloseTo(
      (1800 + 1740 + 4200) / 21 - (360 * 5000 + 300 * 6000 + 400 * 10000) / 21000,
      8,
    );
    expect(result.planAvg?.status).toBe('slower');
  });

  it('is deterministic: repeated calls with the same inputs are deep-equal and inputs are not mutated', () => {
    const plan = makePlan();
    const activities = makeActivities();
    const snapshot = JSON.stringify({ plan, activities });
    const input = { plan, activities, runReviews: [], nowLocalDate: '2026-12-10' };

    const first = summarizeActuals(input);
    const second = summarizeActuals(input);

    expect(second).toEqual(first);
    expect(JSON.stringify({ plan, activities })).toBe(snapshot);
  });

  it('returns honest empty summaries for a null plan or no completed sessions', () => {
    expect(
      summarizeActuals({
        plan: null,
        activities: makeActivities(),
        runReviews: [],
        nowLocalDate: '2026-12-10',
      }),
    ).toEqual({ sessions: [], weeks: [], planAvg: null });

    const beforePlan = summarizeActuals({
      plan: makePlan(),
      activities: makeActivities(),
      runReviews: [],
      nowLocalDate: '2026-11-30',
    });

    expect(beforePlan.sessions).toEqual([]);
    expect(beforePlan.weeks).toEqual([]);
    expect(beforePlan.planAvg).toBeNull();
  });

  it('uses the ±tolerance on-target window at its exact boundaries', () => {
    const plan: InsightPlan = {
      weeks: [
        {
          weekNo: 1,
          startDate: '2026-12-01',
          sessions: [
            {
              id: 's1',
              weekNo: 1,
              date: '2026-12-01',
              slot: 'easy',
              kind: 'easy',
              title: 'Boundary',
              plannedDistanceM: 1000,
              targets: [{ label: 'pace', paceSecPerKm: 300 }],
            },
          ],
        },
      ],
    };

    const inside = summarizeActuals({
      plan,
      activities: [
        { id: 'a', localDate: '2026-12-01', distanceM: 1000, movingTimeS: 296, plannedSessionId: null },
      ],
      runReviews: [],
      nowLocalDate: '2026-12-01',
    });
    expect(inside.sessions[0]?.status).toBe('on_target');

    const fasterBoundary = summarizeActuals({
      plan,
      activities: [
        { id: 'a', localDate: '2026-12-01', distanceM: 1000, movingTimeS: 295, plannedSessionId: null },
      ],
      runReviews: [],
      nowLocalDate: '2026-12-01',
    });
    expect(fasterBoundary.sessions[0]?.status).toBe('faster');

    const slowerBoundary = summarizeActuals({
      plan,
      activities: [
        { id: 'a', localDate: '2026-12-01', distanceM: 1000, movingTimeS: 305, plannedSessionId: null },
      ],
      runReviews: [],
      nowLocalDate: '2026-12-01',
    });
    expect(slowerBoundary.sessions[0]?.status).toBe('slower');
  });

  it('rejects an invalid nowLocalDate', () => {
    expect(() =>
      summarizeActuals({
        plan: makePlan(),
        activities: [],
        runReviews: [],
        nowLocalDate: '2026-02-30',
      }),
    ).toThrow(RangeError);
  });
});
