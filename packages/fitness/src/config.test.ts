import { describe, expect, it } from 'vitest';

import { FITNESS_CONFIG, type FitnessConfig } from './config';

describe('FITNESS_CONFIG — the single threshold object (REQ-F01-2)', () => {
  it('carries exactly the contracted keys and values', () => {
    expect(FITNESS_CONFIG).toEqual({
      baselineWindowWeeks: 8,
      realisticMaxRate: 0.15,
      ambitiousMaxRate: 0.3,
      bGoalRates: [0.1, 0.15, 0.2, 0.25, 0.3],
      easyFastFraction: 0.74,
      easySlowFraction: 0.59,
      thresholdFraction: 0.88,
      intervalFraction: 0.98,
      repetitionFraction: 1.05,
      smoothingOldWeight: 0.7,
      smoothingMeasuredWeight: 0.3,
      bisectionIterations: 200,
      equivalentTimeMinSeconds: 1,
      equivalentTimeMaxSeconds: 172_800,
      predictionDistancesM: [5000, 10_000, 21_097.5, 42_195],
    });
  });

  it('exposes the fifteen contracted keys and no sixteenth', () => {
    expect(Object.keys(FITNESS_CONFIG).sort()).toEqual([
      'ambitiousMaxRate',
      'bGoalRates',
      'baselineWindowWeeks',
      'bisectionIterations',
      'easyFastFraction',
      'easySlowFraction',
      'equivalentTimeMaxSeconds',
      'equivalentTimeMinSeconds',
      'intervalFraction',
      'predictionDistancesM',
      'realisticMaxRate',
      'repetitionFraction',
      'smoothingMeasuredWeight',
      'smoothingOldWeight',
      'thresholdFraction',
    ]);
  });
});

describe('FITNESS_CONFIG — frozen at every level (AC-F01-5)', () => {
  it('the object and both arrays are frozen', () => {
    expect(Object.isFrozen(FITNESS_CONFIG)).toBe(true);
    expect(Object.isFrozen(FITNESS_CONFIG.bGoalRates)).toBe(true);
    expect(Object.isFrozen(FITNESS_CONFIG.predictionDistancesM)).toBe(true);
  });

  it('a scalar cannot be reassigned', () => {
    const mutable = FITNESS_CONFIG as unknown as { baselineWindowWeeks: number };
    expect(() => {
      mutable.baselineWindowWeeks = 9;
    }).toThrow(TypeError);
    expect(FITNESS_CONFIG.baselineWindowWeeks).toBe(8);
  });

  it('the arrays cannot be mutated', () => {
    const rates = FITNESS_CONFIG.bGoalRates as unknown as number[];
    const distances = FITNESS_CONFIG.predictionDistancesM as unknown as number[];

    expect(() => rates.push(0.35)).toThrow(TypeError);
    expect(() => rates.sort()).toThrow(TypeError);
    expect(() => distances.push(100_000)).toThrow(TypeError);
    expect(() => {
      distances[0] = 1;
    }).toThrow(TypeError);

    expect(FITNESS_CONFIG.bGoalRates).toEqual([0.1, 0.15, 0.2, 0.25, 0.3]);
    expect(FITNESS_CONFIG.predictionDistancesM).toEqual([5000, 10_000, 21_097.5, 42_195]);
  });

  it('a new key cannot be added', () => {
    const mutable = FITNESS_CONFIG as unknown as Record<string, unknown>;
    expect(() => {
      mutable.extraThreshold = 1;
    }).toThrow(TypeError);
    expect(Object.keys(FITNESS_CONFIG)).toHaveLength(15);
  });
});

describe('FITNESS_CONFIG — internal consistency', () => {
  it('the B-goal rates ascend', () => {
    const rates = FITNESS_CONFIG.bGoalRates;
    expect(rates).toHaveLength(5);
    for (let index = 1; index < rates.length; index += 1) {
      expect(rates[index]).toBeGreaterThan(rates[index - 1]);
    }
    // §3.3's table starts at 0.10 and its top row is the `ambitious` ceiling.
    expect(rates[0]).toBe(0.1);
    expect(rates[rates.length - 1]).toBe(FITNESS_CONFIG.ambitiousMaxRate);
  });

  it('the prediction distances ascend and match the four §3.3 display distances', () => {
    const distances = FITNESS_CONFIG.predictionDistancesM;
    expect(distances).toHaveLength(4);
    for (let index = 1; index < distances.length; index += 1) {
      expect(distances[index]).toBeGreaterThan(distances[index - 1]);
    }
    expect(distances[0]).toBe(5000);
    expect(distances[1]).toBe(10_000);
    expect(distances[2]).toBe(21_097.5);
    expect(distances[3]).toBe(42_195);
  });

  it('the easy range runs from the slow fraction up to the fast fraction', () => {
    expect(FITNESS_CONFIG.easySlowFraction).toBeLessThan(FITNESS_CONFIG.easyFastFraction);
    expect(FITNESS_CONFIG.thresholdFraction).toBeGreaterThan(FITNESS_CONFIG.easyFastFraction);
    expect(FITNESS_CONFIG.intervalFraction).toBeGreaterThan(FITNESS_CONFIG.thresholdFraction);
    expect(FITNESS_CONFIG.repetitionFraction).toBeGreaterThan(FITNESS_CONFIG.intervalFraction);
  });

  it('the smoothing weights add up to one', () => {
    const total = FITNESS_CONFIG.smoothingOldWeight + FITNESS_CONFIG.smoothingMeasuredWeight;
    expect(Math.abs(total - 1)).toBeLessThanOrEqual(Number.EPSILON);
  });

  it('the equivalent-time bracket is ordered and the iteration count is a positive integer', () => {
    expect(FITNESS_CONFIG.equivalentTimeMinSeconds).toBeLessThan(
      FITNESS_CONFIG.equivalentTimeMaxSeconds,
    );
    expect(Number.isInteger(FITNESS_CONFIG.bisectionIterations)).toBe(true);
    expect(FITNESS_CONFIG.bisectionIterations).toBeGreaterThan(0);
    expect(Number.isInteger(FITNESS_CONFIG.baselineWindowWeeks)).toBe(true);
    expect(FITNESS_CONFIG.baselineWindowWeeks).toBeGreaterThan(0);
  });
});

describe('FITNESS_CONFIG — widened types for a config override (DR-37)', () => {
  it('a spread copy with one changed threshold satisfies FitnessConfig', () => {
    const overridden: FitnessConfig = { ...FITNESS_CONFIG, ambitiousMaxRate: 0.2 };
    expect(overridden.ambitiousMaxRate).toBe(0.2);
    expect(FITNESS_CONFIG.ambitiousMaxRate).toBe(0.3);
  });

  it('a spread copy gives a mutable array without touching the frozen original', () => {
    const rates = [...FITNESS_CONFIG.bGoalRates];
    rates.push(0.35);
    expect(rates).toHaveLength(6);
    expect(FITNESS_CONFIG.bGoalRates).toHaveLength(5);
  });
});
