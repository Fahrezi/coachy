import { describe, expect, it } from 'vitest';

import { buildRaceOutlook } from './race-outlook';
import { summarizeActuals } from './insights';

function profileWithHalfResult() {
  return {
    results: [
      { distance_m: 21_097.5, time_s: 8_542, date: '2026-11-20', allOut: true },
      { distance_m: 21_097.5, time_s: 8_542, date: '2026-11-20', allOut: true },
    ],
  };
}

const EMPTY_ACTUALS = summarizeActuals({
  plan: null,
  activities: [],
  runReviews: [],
  nowLocalDate: '2026-12-27',
});

describe('buildRaceOutlook', () => {
  it('composes baseline, rolling estimate, goal gap and feasibility', () => {
    const outlook = buildRaceOutlook({
      profile: profileWithHalfResult(),
      goal: { distance_m: 42_195, time_s: 14_400, raceDate: '2027-06-28' },
      weeksAvailable: 26,
      today: '2026-12-27',
      actualSummaries: EMPTY_ACTUALS,
      runReviews: [],
      strengthReviews: [],
    });

    expect(outlook).not.toBeNull();
    expect(outlook?.baseline.vdot).toBeGreaterThan(0);
    expect(outlook?.feasibility.goalVdot).toBeGreaterThan(outlook?.baseline.vdot ?? 0);
    expect(outlook?.predictedGoalTimeS).toBeGreaterThan(0);
    expect(outlook?.gapToGoalS).toBe(
      (outlook?.predictedGoalTimeS ?? 0) - 14_400,
    );
    expect(outlook?.daysUntilRace).toBe(183);
    expect(outlook?.bGoalTimeS).toBeNull();
    expect(outlook?.estimate.times).toHaveLength(4);
  });

  it('carries a supplied B-goal even when the rolling estimate is faster than the goal', () => {
    const outlook = buildRaceOutlook({
      profile: profileWithHalfResult(),
      goal: {
        distance_m: 42_195,
        time_s: 18_000,
        raceDate: '2027-06-28',
        bGoalTimeS: 16_200,
      },
      weeksAvailable: 26,
      today: '2026-12-27',
      actualSummaries: EMPTY_ACTUALS,
      runReviews: [],
      strengthReviews: [],
    });

    expect(outlook?.bGoalTimeS).toBe(16_200);
    expect(outlook?.gapToGoalS).toBeLessThan(0);
  });

  it('returns null without a usable baseline result', () => {
    expect(
      buildRaceOutlook({
        profile: { results: [] },
        goal: { distance_m: 5000, time_s: 1500, raceDate: '2027-06-28' },
        weeksAvailable: 10,
        today: '2026-12-27',
        actualSummaries: EMPTY_ACTUALS,
        runReviews: [],
        strengthReviews: [],
      }),
    ).toBeNull();
  });

  it('is deterministic', () => {
    const input = {
      profile: profileWithHalfResult(),
      goal: { distance_m: 10_000, time_s: 3_600, raceDate: '2027-03-01' },
      weeksAvailable: 10,
      today: '2026-12-27',
      actualSummaries: EMPTY_ACTUALS,
      runReviews: [],
      strengthReviews: [],
    };

    expect(buildRaceOutlook(input)).toEqual(buildRaceOutlook(input));
  });

  it('throws RangeError for a non-positive horizon', () => {
    expect(() =>
      buildRaceOutlook({
        profile: profileWithHalfResult(),
        goal: { distance_m: 5000, time_s: 1500, raceDate: '2027-01-01' },
        weeksAvailable: 0,
        today: '2026-12-27',
        actualSummaries: EMPTY_ACTUALS,
        runReviews: [],
        strengthReviews: [],
      }),
    ).toThrow(RangeError);
  });
});
