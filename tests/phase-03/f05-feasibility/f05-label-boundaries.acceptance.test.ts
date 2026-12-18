/**
 * F05 QA acceptance — AC-F05-3 label boundaries (DR-38 item 2) and AC-F05-4
 * goal slower than the current level.
 *
 * Engineered fixtures: `goalVdot = vdotFromResult(42195, 14400)` and
 * `currentVdot = goalVdot - gain` with a 10-week horizon so
 * `neededRate = gain / 10`:
 *   - `gain = 1.5`  → `neededRate === 0.15` exactly → `'realistic'`
 *   - `gain = 1.50001` → `0.15 + ε` → `'ambitious'`
 *   - `gain = 3`    → `neededRate === 0.30` exactly → `'ambitious'`
 *   - `gain = 3.0001` → `0.30 + ε` → `'unlikely'`
 *   - `gain = 0`    → `neededRate === 0` → `'realistic'`
 * The fixture arithmetic is asserted first so the boundary proof cannot go
 * vacuous.
 */
import { describe, expect, it } from 'vitest';

import { FITNESS_CONFIG } from '../../../packages/fitness/src/config';
import { feasibility } from '../../../packages/fitness/src/feasibility';
import { vdotFromResult } from '../../../packages/fitness/src/vdot';

const GOAL_DISTANCE_M = 42_195;
const GOAL_TIME_S = 14_400;
const WEEKS = 10;
const GOAL_VDOT = vdotFromResult(GOAL_DISTANCE_M, GOAL_TIME_S);

describe('AC-F05-3 — default config thresholds are the contracted 0.15 / 0.30', () => {
  it('FITNESS_CONFIG carries realisticMaxRate 0.15 and ambitiousMaxRate 0.30', () => {
    expect(FITNESS_CONFIG.realisticMaxRate).toBe(0.15);
    expect(FITNESS_CONFIG.ambitiousMaxRate).toBe(0.3);
  });
});

describe('AC-F05-3 — exact boundary fixtures', () => {
  it('neededRate exactly 0.15 is realistic (inclusive upper bound)', () => {
    const currentVdot = GOAL_VDOT - 1.5;
    expect((GOAL_VDOT - currentVdot) / WEEKS).toBe(0.15);

    const result = feasibility(currentVdot, GOAL_DISTANCE_M, GOAL_TIME_S, WEEKS);

    expect(result.neededRate).toBe(0.15);
    expect(result.label).toBe('realistic');
  });

  it('neededRate 0.15 + ε is ambitious', () => {
    const currentVdot = GOAL_VDOT - 1.50001;
    expect((GOAL_VDOT - currentVdot) / WEEKS).toBeGreaterThan(0.15);
    expect((GOAL_VDOT - currentVdot) / WEEKS).toBeLessThan(0.3);

    const result = feasibility(currentVdot, GOAL_DISTANCE_M, GOAL_TIME_S, WEEKS);

    expect(result.neededRate).toBeGreaterThan(FITNESS_CONFIG.realisticMaxRate);
    expect(result.label).toBe('ambitious');
  });

  it('neededRate exactly 0.30 is ambitious (inclusive upper bound)', () => {
    const currentVdot = GOAL_VDOT - 3;
    expect((GOAL_VDOT - currentVdot) / WEEKS).toBe(0.3);

    const result = feasibility(currentVdot, GOAL_DISTANCE_M, GOAL_TIME_S, WEEKS);

    expect(result.neededRate).toBe(0.3);
    expect(result.label).toBe('ambitious');
  });

  it('neededRate 0.30 + ε is unlikely', () => {
    const currentVdot = GOAL_VDOT - 3.0001;
    expect((GOAL_VDOT - currentVdot) / WEEKS).toBeGreaterThan(0.3);

    const result = feasibility(currentVdot, GOAL_DISTANCE_M, GOAL_TIME_S, WEEKS);

    expect(result.neededRate).toBeGreaterThan(FITNESS_CONFIG.ambitiousMaxRate);
    expect(result.label).toBe('unlikely');
  });

  it('neededGain === 0 gives neededRate === 0 and realistic', () => {
    const currentVdot = vdotFromResult(21_097.5, 8542);

    const result = feasibility(currentVdot, 21_097.5, 8542, 30);

    expect(result.goalVdot).toBe(currentVdot);
    expect(result.neededGain).toBe(0);
    expect(result.neededRate).toBe(0);
    expect(result.label).toBe('realistic');
  });

  it('the boundaries use the unrounded rate (no pre-rounding to 2 dp)', () => {
    // 0.15000000000000002 vs 0.15: a rate a hair above the threshold must
    // still classify ambitious. `gain = 1.500000012` over 10 weeks = 0.1500000012.
    const currentVdot = GOAL_VDOT - 1.500000012;
    const expectedRate = (GOAL_VDOT - currentVdot) / WEEKS;

    expect(expectedRate).toBeGreaterThan(0.15);
    expect(expectedRate.toFixed(2)).toBe('0.15');
    expect(feasibility(currentVdot, GOAL_DISTANCE_M, GOAL_TIME_S, WEEKS).label).toBe('ambitious');
  });
});

describe('AC-F05-3 — horizons change the rate, not the gain', () => {
  it('weeksAvailable === 1 makes the rate large and the goal unlikely', () => {
    const currentVdot = vdotFromResult(21_097.5, 8542);
    const result = feasibility(currentVdot, GOAL_DISTANCE_M, GOAL_TIME_S, 1);

    expect(result.neededGain).toBeGreaterThan(0);
    expect(result.neededRate).toBeCloseTo(result.neededGain, 12);
    expect(result.neededRate).toBeGreaterThan(FITNESS_CONFIG.ambitiousMaxRate);
    expect(result.label).toBe('unlikely');
  });

  it('the same goal at 12 vs 30 weeks keeps gain and moves the rate/label', () => {
    const currentVdot = vdotFromResult(21_097.5, 8542);
    const twelve = feasibility(currentVdot, GOAL_DISTANCE_M, GOAL_TIME_S, 12);
    const thirty = feasibility(currentVdot, GOAL_DISTANCE_M, GOAL_TIME_S, 30);

    expect(twelve.goalVdot).toBe(thirty.goalVdot);
    expect(twelve.neededGain).toBe(thirty.neededGain);
    expect(twelve.neededRate).toBeCloseTo(twelve.neededGain / 12, 12);
    expect(thirty.neededRate).toBeCloseTo(thirty.neededGain / 30, 12);
    expect(twelve.neededRate).toBeGreaterThan(thirty.neededRate);
    expect(twelve.label).toBe('unlikely');
    expect(thirty.label).toBe('ambitious');
    expect(thirty.bGoalTable[0].vdotAfterWeeks).toBeGreaterThan(
      twelve.bGoalTable[0].vdotAfterWeeks,
    );
  });
});

describe('AC-F05-4 — a goal slower than the current level', () => {
  it('feasibility(v0, 5000, 2400, 30) → negative gain/rate, realistic, five rows', () => {
    const currentVdot = vdotFromResult(21_097.5, 8542);
    const result = feasibility(currentVdot, 5000, 2400, 30);

    expect(result.neededGain).toBeLessThan(0);
    expect(result.neededRate).toBeLessThan(0);
    expect(result.neededRate).toBeCloseTo(result.neededGain / 30, 12);
    expect(result.label).toBe('realistic');
    expect(result.bGoalTable).toHaveLength(5);
    for (const row of result.bGoalTable) {
      expect(Number.isFinite(row.vdotAfterWeeks)).toBe(true);
      expect(Number.isInteger(row.marathonTime_s)).toBe(true);
      expect(row.marathonTime_s).toBeGreaterThan(0);
    }
  });

  it('a deeply negative rate is still realistic (never unlikely through a sign error)', () => {
    const currentVdot = 70;
    const result = feasibility(currentVdot, 42_195, 36_000, 1);

    expect(result.neededGain).toBeLessThan(-10);
    expect(result.neededRate).toBeLessThan(-10);
    expect(result.label).toBe('realistic');
  });

  it('negative gain keeps the goalVdot composition exact', () => {
    const currentVdot = vdotFromResult(21_097.5, 8542);
    const result = feasibility(currentVdot, 5000, 2400, 30);

    expect(result.goalVdot).toBe(vdotFromResult(5000, 2400));
    expect(result.neededGain).toBe(result.goalVdot - currentVdot);
  });
});
