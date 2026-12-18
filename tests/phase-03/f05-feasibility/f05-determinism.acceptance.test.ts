/**
 * F05 QA acceptance — AC-F05-7 determinism, purity and output invariants
 * (runtime half; the source scan and the environment matrix are the other two
 * halves). Repeated calls return equal values in fresh objects, the inputs are
 * never mutated, no module state leaks between calls, and the output is stable
 * across a varied grid including the card's endpoints.
 */
import { describe, expect, it } from 'vitest';

import { FITNESS_CONFIG } from '../../../packages/fitness/src/config';
import { feasibility } from '../../../packages/fitness/src/feasibility';
import { vdotFromResult } from '../../../packages/fitness/src/vdot';

const OWNER_VDOT = vdotFromResult(21_097.5, 8542);

describe('AC-F05-7 — determinism: identical inputs, identical output bytes', () => {
  it('two calls return deeply equal results in fresh objects', () => {
    const first = feasibility(OWNER_VDOT, 42_195, 14_400, 30);
    const second = feasibility(OWNER_VDOT, 42_195, 14_400, 30);

    expect(second).toEqual(first);
    expect(second).not.toBe(first);
    expect(second.bGoalTable).not.toBe(first.bGoalTable);
    for (let index = 0; index < first.bGoalTable.length; index += 1) {
      expect(second.bGoalTable[index]).not.toBe(first.bGoalTable[index]);
      expect(second.bGoalTable[index]).toEqual(first.bGoalTable[index]);
    }
  });

  it('JSON serialization is byte-identical across repeated calls', () => {
    const first = JSON.stringify(feasibility(OWNER_VDOT, 42_195, 14_400, 30));
    const second = JSON.stringify(feasibility(OWNER_VDOT, 42_195, 14_400, 30));

    expect(second).toBe(first);
  });

  it('interleaving different inputs does not leak state between calls', () => {
    const owner = feasibility(OWNER_VDOT, 42_195, 14_400, 30);
    const other = feasibility(OWNER_VDOT, 5_000, 1_000, 12);
    const ownerAgain = feasibility(OWNER_VDOT, 42_195, 14_400, 30);

    expect(ownerAgain).toEqual(owner);
    expect(other.goalVdot).not.toBe(owner.goalVdot);
    expect(ownerAgain.label).toBe('ambitious');
  });

  it('mutating a returned result does not change a later call', () => {
    const first = feasibility(OWNER_VDOT, 42_195, 14_400, 30);
    const snapshot = JSON.stringify(first);

    first.bGoalTable[0].marathonTime_s = 1;
    first.label = 'unlikely' as typeof first.label;
    first.bGoalTable.length = 0;

    const second = feasibility(OWNER_VDOT, 42_195, 14_400, 30);

    expect(JSON.stringify(second)).toBe(snapshot);
  });
});

describe('AC-F05-7 — inputs are never mutated', () => {
  it('the default config stays deep-frozen after calls', () => {
    feasibility(OWNER_VDOT, 42_195, 14_400, 30);

    expect(Object.isFrozen(FITNESS_CONFIG)).toBe(true);
    expect(Object.isFrozen(FITNESS_CONFIG.bGoalRates)).toBe(true);
    expect(Object.isFrozen(FITNESS_CONFIG.predictionDistancesM)).toBe(true);
    expect(Object.isFrozen(FITNESS_CONFIG)).toBe(true);
    expect([...FITNESS_CONFIG.bGoalRates]).toEqual([0.1, 0.15, 0.2, 0.25, 0.3]);
  });

  it('a shallow-frozen override config is not mutated either', () => {
    const override = Object.freeze({ ...FITNESS_CONFIG, bGoalRates: [0.1, 0.2] });

    feasibility(OWNER_VDOT, 42_195, 14_400, 30, override);

    expect([...override.bGoalRates]).toEqual([0.1, 0.2]);
    expect(override.realisticMaxRate).toBe(0.15);
    expect(override.ambitiousMaxRate).toBe(0.3);
  });
});

describe('AC-F05-7 — output invariants across the valid grid', () => {
  const grid = [
    [OWNER_VDOT, 42_195, 14_400, 30],
    [OWNER_VDOT, 10_000, 3_780, 12],
    [OWNER_VDOT, 5_000, 2_400, 30],
    [30, 1, 1, 1],
    [70, 200_000, 172_800, 52],
    [15, 100, 60, 4],
  ] as const;

  it('every cell has finite numbers, a valid label id and five ordered rows', () => {
    for (const [vdot, distance, time, weeks] of grid) {
      const result = feasibility(vdot, distance, time, weeks);

      expect(Number.isFinite(result.goalVdot)).toBe(true);
      expect(Number.isFinite(result.neededGain)).toBe(true);
      expect(Number.isFinite(result.neededRate)).toBe(true);
      expect(['realistic', 'ambitious', 'unlikely']).toContain(result.label);
      expect(result.bGoalTable).toHaveLength(FITNESS_CONFIG.bGoalRates.length);

      for (const row of result.bGoalTable) {
        expect(Number.isFinite(row.vdotAfterWeeks)).toBe(true);
        for (const key of ['fiveKTime_s', 'tenKTime_s', 'halfTime_s', 'marathonTime_s'] as const) {
          expect(Number.isInteger(row[key])).toBe(true);
          expect(row[key]).toBeGreaterThan(0);
        }
        expect(row.marathonTime_s).toBeGreaterThan(row.halfTime_s);
        expect(row.halfTime_s).toBeGreaterThan(row.tenKTime_s);
        expect(row.tenKTime_s).toBeGreaterThan(row.fiveKTime_s);
      }
    }
  });

  it('is deterministic for every grid cell (two runs deep-equal)', () => {
    for (const [vdot, distance, time, weeks] of grid) {
      expect(feasibility(vdot, distance, time, weeks)).toEqual(
        feasibility(vdot, distance, time, weeks),
      );
    }
  });
});
