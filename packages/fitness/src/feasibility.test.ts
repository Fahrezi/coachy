import { describe, expect, it } from 'vitest';

import { FITNESS_CONFIG, type FitnessConfig } from './config';
import { equivalentTime } from './equivalent-time';
import { feasibility, type BGoalRow, type Feasibility, type FeasibilityLabel } from './feasibility';
import * as barrel from './index';
import { vdotFromResult } from './vdot';

/** Appendix C tolerance for a VDOT value (`COACH_APP_BUILD_PLAN_V2.md` Appendix C). */
const VDOT_TOLERANCE = 0.05;

/** Appendix C row 8 tolerance for a predicted time, in seconds. */
const TIME_TOLERANCE_S = 1;

/** Appendix A owner profile: the measured half marathon and the goal marathon over 30 weeks. */
const OWNER_HALF_DISTANCE_M = 21_097.5;
const OWNER_HALF_TIME_S = 8_542;
const OWNER_GOAL_DISTANCE_M = 42_195;
const OWNER_GOAL_TIME_S = 14_400;
const OWNER_WEEKS = 30;

/** The measured owner VDOT (Appendix C row 8 composes from the measured number, DR-38 item 1). */
const OWNER_VDOT = vdotFromResult(OWNER_HALF_DISTANCE_M, OWNER_HALF_TIME_S);

/** The three contracted label ids (REQ-F05-3). */
const LABELS: readonly FeasibilityLabel[] = ['realistic', 'ambitious', 'unlikely'];

/** The measured owner goal VDOT (`vdotFromResult(42195, 14400)`). */
const OWNER_GOAL_VDOT = vdotFromResult(OWNER_GOAL_DISTANCE_M, OWNER_GOAL_TIME_S);

/** Calls `run` and returns the `RangeError` it threw; fails loudly otherwise. */
function rangeErrorFrom(run: () => unknown): RangeError {
  try {
    run();
  } catch (error) {
    if (error instanceof RangeError) {
      return error;
    }
    throw error;
  }
  throw new Error('Expected a RangeError, but the call returned normally');
}

/** A feasibility call constructed so the exact needed gain is `gain` over `weeks` weeks. */
function ownerGoalAtGain(gain: number, weeks: number): Feasibility {
  return feasibility(OWNER_GOAL_VDOT - gain, OWNER_GOAL_DISTANCE_M, OWNER_GOAL_TIME_S, weeks);
}

/** Asserts a successful result carries no NaN/Infinity and only whole positive row times. */
function expectFiniteResult(result: Feasibility): void {
  expect(Number.isFinite(result.goalVdot)).toBe(true);
  expect(Number.isFinite(result.neededGain)).toBe(true);
  expect(Number.isFinite(result.neededRate)).toBe(true);
  expect(LABELS).toContain(result.label);
  expect(result.bGoalTable).toHaveLength(FITNESS_CONFIG.bGoalRates.length);

  for (const row of result.bGoalTable) {
    expect(Number.isFinite(row.ratePerWeek)).toBe(true);
    expect(Number.isFinite(row.vdotAfterWeeks)).toBe(true);
    for (const time of [row.fiveKTime_s, row.tenKTime_s, row.halfTime_s, row.marathonTime_s]) {
      expect(Number.isInteger(time)).toBe(true);
      expect(time).toBeGreaterThan(0);
    }
    expect(row.marathonTime_s).toBeGreaterThan(row.halfTime_s);
    expect(row.halfTime_s).toBeGreaterThan(row.tenKTime_s);
    expect(row.tenKTime_s).toBeGreaterThan(row.fiveKTime_s);
  }
}

describe('feasibility — Appendix A owner scenario (AC-F05-1)', () => {
  it('classifies the 30-week marathon goal as ambitious with the printed Appendix C numbers', () => {
    const result = feasibility(OWNER_VDOT, OWNER_GOAL_DISTANCE_M, OWNER_GOAL_TIME_S, OWNER_WEEKS);

    expect(result.label).toBe('ambitious');
    expect(Math.abs(result.goalVdot - 37.9)).toBeLessThanOrEqual(VDOT_TOLERANCE);
    expect(Math.abs(result.neededGain - 8.18)).toBeLessThanOrEqual(0.1);
    expect(Math.abs(result.neededRate - 0.2727)).toBeLessThanOrEqual(0.002);
    expect(result.bGoalTable).toHaveLength(5);
    expect(result.bGoalTable.map((row) => row.ratePerWeek)).toEqual([0.1, 0.15, 0.2, 0.25, 0.3]);
    expectFiniteResult(result);
  });

  it('composes goalVdot, neededGain and neededRate exactly as §3.3 defines them (unrounded)', () => {
    const result = feasibility(OWNER_VDOT, OWNER_GOAL_DISTANCE_M, OWNER_GOAL_TIME_S, OWNER_WEEKS);

    expect(result.goalVdot).toBe(vdotFromResult(OWNER_GOAL_DISTANCE_M, OWNER_GOAL_TIME_S));
    expect(result.neededGain).toBe(result.goalVdot - OWNER_VDOT);
    expect(result.neededRate).toBe(result.neededGain / OWNER_WEEKS);
  });

  it('returns exactly the five contracted keys in order', () => {
    const result = feasibility(OWNER_VDOT, OWNER_GOAL_DISTANCE_M, OWNER_GOAL_TIME_S, OWNER_WEEKS);

    expect(Object.keys(result)).toEqual([
      'goalVdot',
      'neededGain',
      'neededRate',
      'label',
      'bGoalTable',
    ]);
  });
});

describe('feasibility — Appendix C row 8 / §3.3b B-goal table (AC-F05-2)', () => {
  it('reproduces the five marathon times within 1 s and the five VDOTs within 0.05', () => {
    const table = feasibility(
      OWNER_VDOT,
      OWNER_GOAL_DISTANCE_M,
      OWNER_GOAL_TIME_S,
      OWNER_WEEKS,
    ).bGoalTable;
    const expectedMarathon_s = [16_223, 15_647, 15_113, 14_615, 14_149];
    const expectedVdot = [32.7, 34.2, 35.7, 37.2, 38.7];

    expect(table.map((row) => row.ratePerWeek)).toEqual([0.1, 0.15, 0.2, 0.25, 0.3]);
    table.forEach((row, index) => {
      expect(Math.abs(row.marathonTime_s - expectedMarathon_s[index])).toBeLessThanOrEqual(
        TIME_TOLERANCE_S,
      );
      expect(Math.abs(row.vdotAfterWeeks - expectedVdot[index])).toBeLessThanOrEqual(
        VDOT_TOLERANCE,
      );
    });
  });

  it('gives every row positive whole times strictly ordered marathon > half > tenK > fiveK', () => {
    const table = feasibility(
      OWNER_VDOT,
      OWNER_GOAL_DISTANCE_M,
      OWNER_GOAL_TIME_S,
      OWNER_WEEKS,
    ).bGoalTable;

    for (const row of table) {
      for (const time of [row.fiveKTime_s, row.tenKTime_s, row.halfTime_s, row.marathonTime_s]) {
        expect(Number.isInteger(time)).toBe(true);
        expect(time).toBeGreaterThan(0);
      }
      expect(row.marathonTime_s).toBeGreaterThan(row.halfTime_s);
      expect(row.halfTime_s).toBeGreaterThan(row.tenKTime_s);
      expect(row.tenKTime_s).toBeGreaterThan(row.fiveKTime_s);
    }
  });

  it('returns each row with exactly the six contracted keys in order', () => {
    const row: BGoalRow = feasibility(
      OWNER_VDOT,
      OWNER_GOAL_DISTANCE_M,
      OWNER_GOAL_TIME_S,
      OWNER_WEEKS,
    ).bGoalTable[0];

    expect(Object.keys(row)).toEqual([
      'ratePerWeek',
      'vdotAfterWeeks',
      'fiveKTime_s',
      'tenKTime_s',
      'halfTime_s',
      'marathonTime_s',
    ]);
  });

  it('echoes the configured rate verbatim and computes vdotAfterWeeks = current + rate * weeks', () => {
    const currentVdot = 31.4;
    const weeks = 12;
    const table = feasibility(
      currentVdot,
      OWNER_GOAL_DISTANCE_M,
      OWNER_GOAL_TIME_S,
      weeks,
    ).bGoalTable;

    table.forEach((row, index) => {
      expect(row.ratePerWeek).toBe(FITNESS_CONFIG.bGoalRates[index]);
      expect(row.vdotAfterWeeks).toBe(currentVdot + row.ratePerWeek * weeks);
    });
  });

  it('computes the prediction times as equivalentTime at the configured distances', () => {
    const currentVdot = 31.4;
    const weeks = 12;
    const distances = FITNESS_CONFIG.predictionDistancesM;
    const table = feasibility(
      currentVdot,
      OWNER_GOAL_DISTANCE_M,
      OWNER_GOAL_TIME_S,
      weeks,
    ).bGoalTable;

    for (const row of table) {
      expect(row.fiveKTime_s).toBe(equivalentTime(row.vdotAfterWeeks, distances[0]));
      expect(row.tenKTime_s).toBe(equivalentTime(row.vdotAfterWeeks, distances[1]));
      expect(row.halfTime_s).toBe(equivalentTime(row.vdotAfterWeeks, distances[2]));
      expect(row.marathonTime_s).toBe(equivalentTime(row.vdotAfterWeeks, distances[3]));
    }
  });

  it('describes what the rate buys, not what the goal needs: two goals share one table', () => {
    const ambitiousGoal = feasibility(
      OWNER_VDOT,
      OWNER_GOAL_DISTANCE_M,
      OWNER_GOAL_TIME_S,
      OWNER_WEEKS,
    );
    const easyGoal = feasibility(OWNER_VDOT, 10_000, 3_720, OWNER_WEEKS);

    expect(ambitiousGoal.bGoalTable).toEqual(easyGoal.bGoalTable);
    expect(ambitiousGoal.goalVdot).not.toBe(easyGoal.goalVdot);
  });
});

describe('feasibility — an easier goal lands realistic', () => {
  it('a 10K in 62:00 over 12 weeks from the owner VDOT is realistic', () => {
    const result = feasibility(OWNER_VDOT, 10_000, 3_720, 12);

    expect(result.neededGain).toBeGreaterThan(0);
    expect(result.neededRate).toBeGreaterThan(0);
    expect(result.neededRate).toBeLessThanOrEqual(FITNESS_CONFIG.realisticMaxRate);
    expect(result.label).toBe('realistic');
    expectFiniteResult(result);
  });
});

describe('feasibility — label boundaries (AC-F05-3, DR-38 item 2)', () => {
  it('neededRate exactly 0.15 is realistic', () => {
    const result = ownerGoalAtGain(1.5, 10);

    expect(result.neededRate).toBe(0.15);
    expect(result.label).toBe('realistic');
  });

  it('neededRate just above 0.15 is ambitious', () => {
    const result = ownerGoalAtGain(1.5000015, 10);

    expect(result.neededRate).toBeGreaterThan(0.15);
    expect(result.neededRate).toBeLessThanOrEqual(0.3);
    expect(result.label).toBe('ambitious');
  });

  it('neededRate exactly 0.30 is ambitious', () => {
    const result = ownerGoalAtGain(3, 10);

    expect(result.neededRate).toBe(0.3);
    expect(result.label).toBe('ambitious');
  });

  it('neededRate just above 0.30 is unlikely', () => {
    const result = ownerGoalAtGain(3.000001, 10);

    expect(result.neededRate).toBeGreaterThan(0.3);
    expect(result.label).toBe('unlikely');
  });

  it('neededGain exactly 0 is realistic with neededRate 0', () => {
    const result = ownerGoalAtGain(0, 10);

    expect(result.neededGain).toBe(0);
    expect(result.neededRate).toBe(0);
    expect(result.label).toBe('realistic');
  });
});

describe('feasibility — goal slower than the current level (AC-F05-4)', () => {
  it('a 40:00 5K when the athlete is faster gives negative gain/rate and realistic', () => {
    const result = feasibility(OWNER_VDOT, 5_000, 2_400, OWNER_WEEKS);

    expect(result.neededGain).toBeLessThan(0);
    expect(result.neededRate).toBeLessThan(0);
    expect(result.label).toBe('realistic');
    expect(result.bGoalTable).toHaveLength(5);
    expectFiniteResult(result);
  });
});

describe('feasibility — config override and default fallback (AC-F05-5)', () => {
  it('a relaxed realistic threshold classifies the owner rate as realistic', () => {
    const config: FitnessConfig = {
      ...FITNESS_CONFIG,
      realisticMaxRate: 0.3,
      ambitiousMaxRate: 0.3,
    };
    const defaultResult = feasibility(
      OWNER_VDOT,
      OWNER_GOAL_DISTANCE_M,
      OWNER_GOAL_TIME_S,
      OWNER_WEEKS,
    );
    const result = feasibility(
      OWNER_VDOT,
      OWNER_GOAL_DISTANCE_M,
      OWNER_GOAL_TIME_S,
      OWNER_WEEKS,
      config,
    );

    expect(result.label).toBe('realistic');
    expect(result.goalVdot).toBe(defaultResult.goalVdot);
    expect(result.neededGain).toBe(defaultResult.neededGain);
    expect(result.neededRate).toBe(defaultResult.neededRate);
  });

  it('a lower ambitious threshold classifies the owner rate as unlikely', () => {
    const config: FitnessConfig = { ...FITNESS_CONFIG, ambitiousMaxRate: 0.2 };
    const defaultResult = feasibility(
      OWNER_VDOT,
      OWNER_GOAL_DISTANCE_M,
      OWNER_GOAL_TIME_S,
      OWNER_WEEKS,
    );
    const result = feasibility(
      OWNER_VDOT,
      OWNER_GOAL_DISTANCE_M,
      OWNER_GOAL_TIME_S,
      OWNER_WEEKS,
      config,
    );

    expect(result.label).toBe('unlikely');
    expect(result.goalVdot).toBe(defaultResult.goalVdot);
    expect(result.neededGain).toBe(defaultResult.neededGain);
    expect(result.neededRate).toBe(defaultResult.neededRate);
  });

  it('a two-rate bGoalRates yields exactly two rows with those rates verbatim', () => {
    const config: FitnessConfig = { ...FITNESS_CONFIG, bGoalRates: [0.1, 0.2] };
    const defaultResult = feasibility(
      OWNER_VDOT,
      OWNER_GOAL_DISTANCE_M,
      OWNER_GOAL_TIME_S,
      OWNER_WEEKS,
    );
    const result = feasibility(
      OWNER_VDOT,
      OWNER_GOAL_DISTANCE_M,
      OWNER_GOAL_TIME_S,
      OWNER_WEEKS,
      config,
    );

    expect(result.label).toBe('ambitious');
    expect(result.goalVdot).toBe(defaultResult.goalVdot);
    expect(result.neededGain).toBe(defaultResult.neededGain);
    expect(result.neededRate).toBe(defaultResult.neededRate);
    expect(result.bGoalTable).toHaveLength(2);
    expect(result.bGoalTable.map((row) => row.ratePerWeek)).toEqual([0.1, 0.2]);
  });

  it('an explicit undefined config falls back to FITNESS_CONFIG', () => {
    const expected = feasibility(OWNER_VDOT, OWNER_GOAL_DISTANCE_M, OWNER_GOAL_TIME_S, OWNER_WEEKS);
    const result = feasibility(
      OWNER_VDOT,
      OWNER_GOAL_DISTANCE_M,
      OWNER_GOAL_TIME_S,
      OWNER_WEEKS,
      undefined,
    );

    expect(result).toEqual(expected);
  });

  it('a null config cast at the boundary falls back to FITNESS_CONFIG', () => {
    const expected = feasibility(OWNER_VDOT, OWNER_GOAL_DISTANCE_M, OWNER_GOAL_TIME_S, OWNER_WEEKS);
    const result = feasibility(
      OWNER_VDOT,
      OWNER_GOAL_DISTANCE_M,
      OWNER_GOAL_TIME_S,
      OWNER_WEEKS,
      null as unknown as FitnessConfig,
    );

    expect(result).toEqual(expected);
  });

  it('does not mutate the config object it was given', () => {
    const config: FitnessConfig = { ...FITNESS_CONFIG, bGoalRates: [0.1, 0.2] };
    const snapshot = { ...config, bGoalRates: [...config.bGoalRates] };

    feasibility(OWNER_VDOT, OWNER_GOAL_DISTANCE_M, OWNER_GOAL_TIME_S, OWNER_WEEKS, config);

    expect(config).toEqual(snapshot);
    expect(config.bGoalRates).toEqual([0.1, 0.2]);
  });
});

describe('feasibility — horizons', () => {
  it('weeksAvailable 1 makes the owner rate large and unlikely', () => {
    const result = feasibility(OWNER_VDOT, OWNER_GOAL_DISTANCE_M, OWNER_GOAL_TIME_S, 1);

    expect(result.neededRate).toBeGreaterThan(FITNESS_CONFIG.ambitiousMaxRate);
    expect(result.label).toBe('unlikely');
    expect(result.bGoalTable).toHaveLength(5);
    expectFiniteResult(result);
  });

  it('12 weeks and 30 weeks for the same goal differ in rate, label and table VDOTs', () => {
    const shortHorizon = feasibility(OWNER_VDOT, OWNER_GOAL_DISTANCE_M, OWNER_GOAL_TIME_S, 12);
    const longHorizon = feasibility(OWNER_VDOT, OWNER_GOAL_DISTANCE_M, OWNER_GOAL_TIME_S, 30);

    expect(longHorizon.neededGain).toBe(shortHorizon.neededGain);
    expect(longHorizon.neededRate).toBeLessThan(shortHorizon.neededRate);
    expect(longHorizon.label).toBe('ambitious');
    expect(shortHorizon.label).toBe('unlikely');
    expect(longHorizon.bGoalTable).toHaveLength(5);
    expect(shortHorizon.bGoalTable).toHaveLength(5);
    expect(longHorizon.bGoalTable[0].vdotAfterWeeks).toBeGreaterThan(
      shortHorizon.bGoalTable[0].vdotAfterWeeks,
    );
  });
});

describe('feasibility — invalid input guards (AC-F05-6, REQ-F05-5)', () => {
  const currentVdotCases: ReadonlyArray<readonly [number, string]> = [
    [0, '0'],
    [-1, '-1'],
    [Number.NaN, 'NaN'],
    [Number.POSITIVE_INFINITY, 'Infinity'],
  ];

  it.each(currentVdotCases)(
    'rejects currentVdot %s with RangeError naming currentVdot and the value',
    (bad, valueText) => {
      const error = rangeErrorFrom(() =>
        feasibility(bad, OWNER_GOAL_DISTANCE_M, OWNER_GOAL_TIME_S, OWNER_WEEKS),
      );

      expect(error).toBeInstanceOf(RangeError);
      expect(error.message).toContain('currentVdot');
      expect(error.message).toContain(valueText);
    },
  );

  const goalDistanceCases: ReadonlyArray<readonly [number, string]> = [
    [0, '0'],
    [-1, '-1'],
    [200_001, '200001'],
    [Number.NaN, 'NaN'],
    [Number.POSITIVE_INFINITY, 'Infinity'],
  ];

  it.each(goalDistanceCases)(
    'rejects goalDistance %s with RangeError naming goalDistance and the value',
    (bad, valueText) => {
      const error = rangeErrorFrom(() =>
        feasibility(OWNER_VDOT, bad, OWNER_GOAL_TIME_S, OWNER_WEEKS),
      );

      expect(error).toBeInstanceOf(RangeError);
      expect(error.message).toContain('goalDistance');
      expect(error.message).toContain(valueText);
    },
  );

  const goalTimeCases: ReadonlyArray<readonly [number, string]> = [
    [0, '0'],
    [-1, '-1'],
    [604_801, '604801'],
    [Number.NaN, 'NaN'],
    [Number.POSITIVE_INFINITY, 'Infinity'],
  ];

  it.each(goalTimeCases)(
    'rejects goalTime %s with RangeError naming goalTime and the value',
    (bad, valueText) => {
      const error = rangeErrorFrom(() =>
        feasibility(OWNER_VDOT, OWNER_GOAL_DISTANCE_M, bad, OWNER_WEEKS),
      );

      expect(error).toBeInstanceOf(RangeError);
      expect(error.message).toContain('goalTime');
      expect(error.message).toContain(valueText);
    },
  );

  const weeksAvailableCases: ReadonlyArray<readonly [number, string]> = [
    [0, '0'],
    [-1, '-1'],
    [1.5, '1.5'],
    [2.5, '2.5'],
    [Number.NaN, 'NaN'],
    [Number.POSITIVE_INFINITY, 'Infinity'],
  ];

  it.each(weeksAvailableCases)(
    'rejects weeksAvailable %s with RangeError naming weeksAvailable (no division by zero)',
    (bad, valueText) => {
      const error = rangeErrorFrom(() =>
        feasibility(OWNER_VDOT, OWNER_GOAL_DISTANCE_M, OWNER_GOAL_TIME_S, bad),
      );

      expect(error).toBeInstanceOf(RangeError);
      expect(error.message).toContain('weeksAvailable');
      expect(error.message).toContain(valueText);
    },
  );

  it('rejects non-number casts with RangeError naming the argument', () => {
    const currentError = rangeErrorFrom(() =>
      feasibility('30' as unknown as number, OWNER_GOAL_DISTANCE_M, OWNER_GOAL_TIME_S, OWNER_WEEKS),
    );
    expect(currentError.message).toContain('currentVdot');
    expect(currentError.message).toContain('30');

    const weeksError = rangeErrorFrom(() =>
      feasibility(OWNER_VDOT, OWNER_GOAL_DISTANCE_M, OWNER_GOAL_TIME_S, null as unknown as number),
    );
    expect(weeksError.message).toContain('weeksAvailable');
    expect(weeksError.message).toContain('null');
  });

  it('accepts the guard endpoints: 1 m and exactly 200 000 m', () => {
    const tiny = feasibility(OWNER_VDOT, 1, 3_600, OWNER_WEEKS);
    expectFiniteResult(tiny);
    expect(tiny.label).toBe('realistic');

    const far = feasibility(OWNER_VDOT, 200_000, 20_000, OWNER_WEEKS);
    expectFiniteResult(far);
    expect(far.label).toBe('unlikely');
  });

  it('accepts the time ceiling exactly: 604 800 s at 200 000 m', () => {
    const result = feasibility(OWNER_VDOT, 200_000, 604_800, 1);

    expectFiniteResult(result);
    expect(result.neededRate).toBeLessThan(0);
    expect(result.label).toBe('realistic');
  });
});

describe('feasibility — determinism, purity and output invariants (AC-F05-7)', () => {
  it('returns no NaN or Infinity anywhere on a varied grid, with ordered integer row times', () => {
    const grid: ReadonlyArray<readonly [number, number, number, number]> = [
      [OWNER_VDOT, OWNER_GOAL_DISTANCE_M, OWNER_GOAL_TIME_S, 30],
      [OWNER_VDOT, 10_000, 3_720, 12],
      [OWNER_VDOT, 5_000, 2_400, 30],
      [OWNER_VDOT, 1, 3_600, 30],
      [OWNER_VDOT, 200_000, 20_000, 30],
      [30, 200_000, 604_800, 1],
      [45, 5_000, 900, 1],
    ];

    for (const [currentVdot, distance, time, weeks] of grid) {
      expectFiniteResult(feasibility(currentVdot, distance, time, weeks));
    }
  });

  it('returns identical values and fresh objects for identical arguments', () => {
    const first = feasibility(OWNER_VDOT, OWNER_GOAL_DISTANCE_M, OWNER_GOAL_TIME_S, OWNER_WEEKS);
    const second = feasibility(OWNER_VDOT, OWNER_GOAL_DISTANCE_M, OWNER_GOAL_TIME_S, OWNER_WEEKS);

    expect(second).toEqual(first);
    expect(second).not.toBe(first);
    expect(second.bGoalTable).not.toBe(first.bGoalTable);
    expect(second.bGoalTable.length).toBe(5);
    second.bGoalTable.forEach((row, index) => {
      expect(row).not.toBe(first.bGoalTable[index]);
      expect(row).toEqual(first.bGoalTable[index]);
    });
  });

  it('carries no state between calls (a different argument does not change the next result)', () => {
    const baseline = feasibility(OWNER_VDOT, OWNER_GOAL_DISTANCE_M, OWNER_GOAL_TIME_S, OWNER_WEEKS);
    feasibility(35, 5_000, 1_800, 3);
    const repeated = feasibility(OWNER_VDOT, OWNER_GOAL_DISTANCE_M, OWNER_GOAL_TIME_S, OWNER_WEEKS);

    expect(repeated).toEqual(baseline);
    expect(repeated.goalVdot).toBe(baseline.goalVdot);
  });

  it('a copy of FITNESS_CONFIG with the same values produces the identical result', () => {
    const defaults = feasibility(OWNER_VDOT, OWNER_GOAL_DISTANCE_M, OWNER_GOAL_TIME_S, OWNER_WEEKS);
    const withCopy = feasibility(
      OWNER_VDOT,
      OWNER_GOAL_DISTANCE_M,
      OWNER_GOAL_TIME_S,
      OWNER_WEEKS,
      { ...FITNESS_CONFIG },
    );

    expect(withCopy).toEqual(defaults);
  });

  it('returns only the three contracted label ids across the boundary scenarios', () => {
    const results = [
      ownerGoalAtGain(1.5, 10),
      ownerGoalAtGain(1.5000015, 10),
      ownerGoalAtGain(3, 10),
      ownerGoalAtGain(3.000001, 10),
      ownerGoalAtGain(0, 10),
      feasibility(OWNER_VDOT, 5_000, 2_400, OWNER_WEEKS),
    ];

    for (const result of results) {
      expect(LABELS).toContain(result.label);
    }
  });
});

describe('feasibility — barrel re-export (REQ-F05-7)', () => {
  it('re-exports feasibility by identity and serves the owner scenario through the barrel', () => {
    expect(barrel.feasibility).toBe(feasibility);

    const result = barrel.feasibility(
      vdotFromResult(OWNER_HALF_DISTANCE_M, OWNER_HALF_TIME_S),
      OWNER_GOAL_DISTANCE_M,
      OWNER_GOAL_TIME_S,
      OWNER_WEEKS,
    );

    expect(result.label).toBe('ambitious');
    expect(result.bGoalTable).toHaveLength(5);
  });

  it('exposes the contracted result and row shapes to the type system', () => {
    const result: Feasibility = feasibility(
      OWNER_VDOT,
      OWNER_GOAL_DISTANCE_M,
      OWNER_GOAL_TIME_S,
      OWNER_WEEKS,
    );
    const row: BGoalRow = result.bGoalTable[0];
    const label: FeasibilityLabel = result.label;

    expect(label).toBe('ambitious');
    expect(row.ratePerWeek).toBe(FITNESS_CONFIG.bGoalRates[0]);
  });
});
