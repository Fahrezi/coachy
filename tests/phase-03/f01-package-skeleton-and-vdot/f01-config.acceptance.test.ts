/**
 * F01 QA acceptance — the single `FITNESS_CONFIG` threshold object
 * (`packages/fitness/src/config.ts`).
 *
 * Values are copied from REQ-F01-2 / the card's Interface Contract, not from
 * the implementation. Covers the runtime half of AC-F01-5 (deep freeze +
 * exactly these keys/values) and the widened-type contract of REQ-F01-2 /
 * DR-37 (the type-level half is compiled by
 * `f01-package-contract.test.mjs`).
 */
import { describe, expect, it } from 'vitest';

import { FITNESS_CONFIG } from '../../../packages/fitness/src/config';
import type { FitnessConfig } from '../../../packages/fitness/src/config';

/** REQ-F01-2, verbatim. */
const EXPECTED = {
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
} as const;

const EXPECTED_KEYS = Object.keys(EXPECTED).sort();

function captureThrown(action: () => void): unknown {
  try {
    action();
    return undefined;
  } catch (error) {
    return error;
  }
}

describe('AC-F01-5 — FITNESS_CONFIG carries exactly the contracted keys and values', () => {
  it('has exactly the 15 REQ-F01-2 keys', () => {
    expect(EXPECTED_KEYS).toHaveLength(15);
    expect(Object.keys(FITNESS_CONFIG).sort()).toEqual(EXPECTED_KEYS);
  });

  it('has exactly the REQ-F01-2 values (no extra, missing or reordered value)', () => {
    expect(FITNESS_CONFIG).toEqual(EXPECTED);
  });

  it('keeps the five B-goal rates ascending and the four prediction distances ascending', () => {
    expect([...FITNESS_CONFIG.bGoalRates]).toEqual([0.1, 0.15, 0.2, 0.25, 0.3]);
    expect([...FITNESS_CONFIG.predictionDistancesM]).toEqual([5000, 10_000, 21_097.5, 42_195]);
  });

  it('pins the §3.3 classification thresholds and the §3.2 8-week / 200-iteration values', () => {
    expect(FITNESS_CONFIG.realisticMaxRate).toBe(0.15);
    expect(FITNESS_CONFIG.ambitiousMaxRate).toBe(0.3);
    expect(FITNESS_CONFIG.baselineWindowWeeks).toBe(8);
    expect(FITNESS_CONFIG.bisectionIterations).toBe(200);
    expect(FITNESS_CONFIG.equivalentTimeMinSeconds).toBe(1);
    expect(FITNESS_CONFIG.equivalentTimeMaxSeconds).toBe(172_800);
  });
});

describe('AC-F01-5 — FITNESS_CONFIG is frozen at every level', () => {
  it('is frozen at the object and at both array levels', () => {
    expect(Object.isFrozen(FITNESS_CONFIG)).toBe(true);
    expect(Object.isFrozen(FITNESS_CONFIG.bGoalRates)).toBe(true);
    expect(Object.isFrozen(FITNESS_CONFIG.predictionDistancesM)).toBe(true);
  });

  it('rejects a scalar write with a TypeError and keeps the value', () => {
    const mutable = FITNESS_CONFIG as unknown as Record<string, number>;
    const thrown = captureThrown(() => {
      mutable.baselineWindowWeeks = 9;
    });

    expect(thrown).toBeInstanceOf(TypeError);
    expect(FITNESS_CONFIG.baselineWindowWeeks).toBe(8);
  });

  it('rejects push, sort, splice and element writes on bGoalRates', () => {
    const rates = FITNESS_CONFIG.bGoalRates as unknown as number[];

    for (const action of [
      () => rates.push(0.35),
      () => rates.sort(),
      () => rates.splice(0, 1),
      () => {
        rates[0] = 0.5;
      },
      () => {
        rates.length = 0;
      },
    ]) {
      expect(captureThrown(action)).toBeInstanceOf(TypeError);
    }

    expect([...FITNESS_CONFIG.bGoalRates]).toEqual([0.1, 0.15, 0.2, 0.25, 0.3]);
  });

  it('rejects writes on predictionDistancesM and on a new key', () => {
    const distances = FITNESS_CONFIG.predictionDistancesM as unknown as number[];
    expect(
      captureThrown(() => {
        distances[0] = 1;
      }),
    ).toBeInstanceOf(TypeError);

    const extensible = FITNESS_CONFIG as unknown as Record<string, unknown>;
    expect(
      captureThrown(() => {
        extensible.extraThreshold = 1;
      }),
    ).toBeInstanceOf(TypeError);

    expect([...FITNESS_CONFIG.predictionDistancesM]).toEqual([5000, 10_000, 21_097.5, 42_195]);
    expect(Object.keys(FITNESS_CONFIG).sort()).toEqual(EXPECTED_KEYS);
  });

  it('throws TypeError (never a silent no-op) rather than mutating', () => {
    expect(
      captureThrown(() => {
        (FITNESS_CONFIG as unknown as Record<string, number>).ambitiousMaxRate = 0.2;
      }),
    ).toBeInstanceOf(TypeError);
    expect(FITNESS_CONFIG.ambitiousMaxRate).toBe(0.3);
  });
});

describe('REQ-F01-2 / DR-37 — the config types are widened for callers', () => {
  it('accepts a spread override without touching the frozen original', () => {
    const overridden: FitnessConfig = { ...FITNESS_CONFIG, ambitiousMaxRate: 0.2 };

    expect(overridden.ambitiousMaxRate).toBe(0.2);
    expect(overridden.realisticMaxRate).toBe(0.15);
    expect(FITNESS_CONFIG.ambitiousMaxRate).toBe(0.3);
    expect(Object.isFrozen(overridden)).toBe(false);
  });

  it('accepts a caller-supplied readonly number[] where the package passes one through', () => {
    const custom: FitnessConfig = { ...FITNESS_CONFIG, bGoalRates: [0.05, 0.5] };

    expect(custom.bGoalRates).toEqual([0.05, 0.5]);
    expect([...FITNESS_CONFIG.bGoalRates]).toEqual([0.1, 0.15, 0.2, 0.25, 0.3]);
  });
});
