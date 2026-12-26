import { describe, expect, it } from 'vitest';

import { FITNESS_CONFIG } from './config';
import { summarizePlanRequirements } from './plan-requirements';

const TODAY = '2026-12-06';

function profileWith(result: {
  distance_m: number;
  time_s: number;
  date: string;
  allOut: boolean;
}) {
  return { results: [result] };
}

describe('summarizePlanRequirements', () => {
  it('computes the owner example (half 2:22:22, 30 weeks, sub-4 marathon)', () => {
    const summary = summarizePlanRequirements({
      profile: profileWith({
        distance_m: 21_097.5,
        time_s: 8_542,
        date: '2026-11-20',
        allOut: true,
      }),
      goal: { distance_m: 42_195, time_s: 14_400 },
      weeksAvailable: 30,
      today: TODAY,
    });

    expect(summary).not.toBeNull();
    if (summary === null) return;

    expect(summary.baseline.confidence).toBe('measured');
    expect(summary.baseline.vdot).toBeCloseTo(29.72, 1);
    expect(summary.feasibility.goalVdot).toBeCloseTo(37.9, 1);
    expect(summary.feasibility.neededGain).toBeCloseTo(8.18, 1);
    expect(summary.feasibility.neededRate).toBeCloseTo(0.27, 2);
    expect(summary.feasibility.label).toBe('ambitious');
    expect(summary.weeksAvailable).toBe(30);
    expect(summary.warnings).toStrictEqual(['goal_borderline']);

    expect(summary.paces.easyFast).toBe(443);
    expect(summary.paces.easySlow).toBeGreaterThan(summary.paces.easyFast);
    expect(summary.paces.marathon).toBeLessThan(summary.paces.easyFast);
    expect(summary.paces.threshold).toBeLessThan(summary.paces.marathon);
    expect(summary.paces.interval).toBeLessThan(summary.paces.threshold);
    expect(summary.paces.repetition).toBeLessThan(summary.paces.interval);

    expect(summary.predictions).toHaveLength(FITNESS_CONFIG.predictionDistancesM.length);
    expect(summary.predictions.every((row) => row.time_s !== null && row.time_s > 0)).toBe(true);
    expect(summary.goalDistancePrediction).toBeNull();
    expect(summary.feasibility.bGoalTable).toHaveLength(FITNESS_CONFIG.bGoalRates.length);
  });

  it('flags a stale baseline and an off-track goal', () => {
    const summary = summarizePlanRequirements({
      profile: profileWith({ distance_m: 5_000, time_s: 2_000, date: '2025-01-01', allOut: false }),
      goal: { distance_m: 42_195, time_s: 7_200 },
      weeksAvailable: 8,
      today: TODAY,
    });

    expect(summary).not.toBeNull();
    if (summary === null) return;
    expect(summary.baseline.confidence).toBe('stale');
    expect(summary.feasibility.label).toBe('unlikely');
    expect(summary.warnings).toStrictEqual(['stale_fitness', 'goal_unlikely']);
  });

  it('returns a goal-distance prediction for a custom distance', () => {
    const summary = summarizePlanRequirements({
      profile: profileWith({ distance_m: 5_000, time_s: 1_200, date: '2026-11-20', allOut: true }),
      goal: { distance_m: 15_000, time_s: 4_500 },
      weeksAvailable: 12,
      today: TODAY,
    });

    expect(summary?.goalDistancePrediction?.distance_m).toBe(15_000);
    expect(summary?.goalDistancePrediction?.time_s).toBeGreaterThan(0);
  });

  it('treats a slower-than-current goal as realistic with a zero or negative rate', () => {
    const summary = summarizePlanRequirements({
      profile: profileWith({ distance_m: 10_000, time_s: 2_400, date: '2026-11-20', allOut: true }),
      goal: { distance_m: 10_000, time_s: 3_300 },
      weeksAvailable: 12,
      today: TODAY,
    });

    expect(summary?.feasibility.label).toBe('realistic');
    expect(summary?.feasibility.neededRate).toBeLessThanOrEqual(0);
    expect(summary?.warnings).toStrictEqual([]);
  });

  it('returns null when there is no usable baseline result', () => {
    expect(
      summarizePlanRequirements({
        profile: { results: [] },
        goal: { distance_m: 5_000, time_s: 1_500 },
        weeksAvailable: 8,
        today: TODAY,
      }),
    ).toBeNull();

    expect(
      summarizePlanRequirements({
        profile: profileWith({
          distance_m: 5_000,
          time_s: 1_500,
          date: '2027-01-01',
          allOut: true,
        }),
        goal: { distance_m: 5_000, time_s: 1_400 },
        weeksAvailable: 8,
        today: TODAY,
      }),
    ).toBeNull();
  });

  it('fails closed on invalid goal or weeksAvailable inputs', () => {
    expect(() =>
      summarizePlanRequirements({
        profile: profileWith({
          distance_m: 5_000,
          time_s: 1_200,
          date: '2026-11-20',
          allOut: true,
        }),
        goal: { distance_m: 5_000, time_s: 1_439 },
        weeksAvailable: 0,
        today: TODAY,
      }),
    ).toThrow(RangeError);

    expect(() =>
      summarizePlanRequirements({
        profile: profileWith({
          distance_m: 5_000,
          time_s: 1_200,
          date: '2026-11-20',
          allOut: true,
        }),
        goal: { distance_m: 0, time_s: 1_200 },
        weeksAvailable: 8,
        today: TODAY,
      }),
    ).toThrow(RangeError);
  });
});
