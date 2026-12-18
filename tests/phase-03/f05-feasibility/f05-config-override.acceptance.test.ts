/**
 * F05 QA acceptance — AC-F05-5 config overrides, fallback and immutability.
 *
 * The owner's 0.2727 rate is classified by the *passed* config's thresholds,
 * `bGoalRates` drives exactly the table rows, and `goalVdot`, `neededGain`
 * and `neededRate` are identical in every case (thresholds never move the
 * arithmetic). An explicit `undefined` — and a `null` cast, per the card's
 * Required Test Coverage — falls back to `FITNESS_CONFIG`; a supplied config
 * is never mutated.
 */
import { describe, expect, it } from 'vitest';

import { FITNESS_CONFIG } from '../../../packages/fitness/src/config';
import type { FitnessConfig } from '../../../packages/fitness/src/config';
import { feasibility } from '../../../packages/fitness/src/feasibility';
import { vdotFromResult } from '../../../packages/fitness/src/vdot';

const CURRENT_VDOT = vdotFromResult(21_097.5, 8542);
const GOAL_DISTANCE_M = 42_195;
const GOAL_TIME_S = 14_400;
const WEEKS = 30;

const owner = feasibility(CURRENT_VDOT, GOAL_DISTANCE_M, GOAL_TIME_S, WEEKS);

describe('AC-F05-5 — thresholds come from the config argument', () => {
  it('the default owner rate is 0.2727 (ambitious)', () => {
    expect(owner.neededRate).toBeCloseTo(0.2727, 3);
    expect(owner.label).toBe('ambitious');
  });

  it('{ realisticMaxRate: 0.30, ambitiousMaxRate: 0.30 } → realistic', () => {
    const result = feasibility(CURRENT_VDOT, GOAL_DISTANCE_M, GOAL_TIME_S, WEEKS, {
      ...FITNESS_CONFIG,
      realisticMaxRate: 0.3,
      ambitiousMaxRate: 0.3,
    });

    expect(result.label).toBe('realistic');
    expect(result.goalVdot).toBe(owner.goalVdot);
    expect(result.neededGain).toBe(owner.neededGain);
    expect(result.neededRate).toBe(owner.neededRate);
    expect(result.bGoalTable).toEqual(owner.bGoalTable);
  });

  it('{ ambitiousMaxRate: 0.20 } → unlikely', () => {
    const result = feasibility(CURRENT_VDOT, GOAL_DISTANCE_M, GOAL_TIME_S, WEEKS, {
      ...FITNESS_CONFIG,
      ambitiousMaxRate: 0.2,
    });

    expect(result.label).toBe('unlikely');
    expect(result.goalVdot).toBe(owner.goalVdot);
    expect(result.neededGain).toBe(owner.neededGain);
    expect(result.neededRate).toBe(owner.neededRate);
    expect(result.bGoalTable).toEqual(owner.bGoalTable);
  });

  it('{ bGoalRates: [0.1, 0.2] } yields exactly two rows with those rates verbatim', () => {
    const result = feasibility(CURRENT_VDOT, GOAL_DISTANCE_M, GOAL_TIME_S, WEEKS, {
      ...FITNESS_CONFIG,
      bGoalRates: [0.1, 0.2],
    });

    expect(result.bGoalTable).toHaveLength(2);
    expect(result.bGoalTable.map((row) => row.ratePerWeek)).toEqual([0.1, 0.2]);
    expect(result.goalVdot).toBe(owner.goalVdot);
    expect(result.neededGain).toBe(owner.neededGain);
    expect(result.neededRate).toBe(owner.neededRate);
    expect(result.label).toBe('ambitious');
  });

  it('the arithmetic is identical across all three override configs', () => {
    const configs = [
      { ...FITNESS_CONFIG, realisticMaxRate: 0.3, ambitiousMaxRate: 0.3 },
      { ...FITNESS_CONFIG, ambitiousMaxRate: 0.2 },
      { ...FITNESS_CONFIG, bGoalRates: [0.1, 0.2] },
    ];

    for (const config of configs) {
      const result = feasibility(CURRENT_VDOT, GOAL_DISTANCE_M, GOAL_TIME_S, WEEKS, config);
      expect(result.goalVdot).toBe(owner.goalVdot);
      expect(result.neededGain).toBe(owner.neededGain);
      expect(result.neededRate).toBe(owner.neededRate);
    }
  });

  it('a custom bGoalRates list maps the four distances and computes new rows', () => {
    const custom = feasibility(CURRENT_VDOT, GOAL_DISTANCE_M, GOAL_TIME_S, WEEKS, {
      ...FITNESS_CONFIG,
      bGoalRates: [0.05, 0.35],
    });

    expect(custom.bGoalTable.map((row) => row.ratePerWeek)).toEqual([0.05, 0.35]);
    for (const row of custom.bGoalTable) {
      expect(row.vdotAfterWeeks).toBeCloseTo(CURRENT_VDOT + row.ratePerWeek * WEEKS, 12);
      expect(row.marathonTime_s).toBeGreaterThan(0);
    }
    expect(custom.bGoalTable[0].vdotAfterWeeks).toBeLessThan(custom.bGoalTable[1].vdotAfterWeeks);
  });

  it('a config with realisticMaxRate 0 classifies a tiny positive rate as ambitious', () => {
    const result = feasibility(CURRENT_VDOT, GOAL_DISTANCE_M, GOAL_TIME_S, WEEKS, {
      ...FITNESS_CONFIG,
      realisticMaxRate: 0,
    });

    expect(result.neededRate).toBeGreaterThan(0);
    expect(result.label).toBe('ambitious');
  });
});

describe('AC-F05-5 / Required coverage — config fallback and immutability', () => {
  it('explicit undefined falls back to FITNESS_CONFIG', () => {
    const explicit = feasibility(CURRENT_VDOT, GOAL_DISTANCE_M, GOAL_TIME_S, WEEKS, undefined);

    expect(explicit).toEqual(owner);
  });

  it('a null cast falls back to FITNESS_CONFIG (no throw)', () => {
    const nullish = feasibility(
      CURRENT_VDOT,
      GOAL_DISTANCE_M,
      GOAL_TIME_S,
      WEEKS,
      null as unknown as FitnessConfig,
    );

    expect(nullish).toEqual(owner);
  });

  it('a supplied config is not mutated (deep-frozen config stays intact)', () => {
    const frozen = Object.freeze({
      ...FITNESS_CONFIG,
      bGoalRates: Object.freeze([0.1, 0.2]),
    }) as FitnessConfig;
    const before = JSON.stringify(frozen);

    const result = feasibility(CURRENT_VDOT, GOAL_DISTANCE_M, GOAL_TIME_S, WEEKS, frozen);

    expect(JSON.stringify(frozen)).toBe(before);
    expect(result.bGoalTable.map((row) => row.ratePerWeek)).toEqual([0.1, 0.2]);
  });

  it('a copy of FITNESS_CONFIG produces the identical result', () => {
    const copy = feasibility(CURRENT_VDOT, GOAL_DISTANCE_M, GOAL_TIME_S, WEEKS, {
      ...FITNESS_CONFIG,
      bGoalRates: [...FITNESS_CONFIG.bGoalRates],
    });

    expect(copy).toEqual(owner);
  });

  it('an override for one call does not leak into the next default call', () => {
    feasibility(CURRENT_VDOT, GOAL_DISTANCE_M, GOAL_TIME_S, WEEKS, {
      ...FITNESS_CONFIG,
      ambitiousMaxRate: 0.2,
      bGoalRates: [0.2],
    });

    expect(feasibility(CURRENT_VDOT, GOAL_DISTANCE_M, GOAL_TIME_S, WEEKS)).toEqual(owner);
  });
});
