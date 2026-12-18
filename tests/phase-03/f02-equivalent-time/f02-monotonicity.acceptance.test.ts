/**
 * F02 QA acceptance — AC-F02-4 monotonicity.
 *
 * At a fixed distance a higher VDOT gives a strictly smaller (faster) time; at
 * a fixed VDOT a longer distance gives a strictly larger time (two tables).
 */
import { describe, expect, it } from 'vitest';

import { equivalentTime } from '../../../packages/fitness/src/equivalent-time';

const VDOT_LADDER = [15, 25, 29.7247, 37.9, 50, 70] as const;
const DISTANCE_LADDER = [1000, 5000, 10_000, 21_097.5, 42_195, 100_000] as const;

describe('AC-F02-4 — higher VDOT gives a strictly smaller time at a fixed distance', () => {
  it.each([5000, 21_097.5] as const)('at %s m the predictions strictly speed up', (distance_m) => {
    const times = VDOT_LADDER.map((vdot) => equivalentTime(vdot, distance_m));

    for (let index = 0; index < times.length; index += 1) {
      expect(Number.isInteger(times[index]), `d=${distance_m}: non-integer ${times[index]}`).toBe(
        true,
      );
    }
    for (let index = 1; index < times.length; index += 1) {
      expect(
        times[index],
        `d=${distance_m}: v=${VDOT_LADDER[index]} (${times[index]} s) must be faster than ` +
          `v=${VDOT_LADDER[index - 1]} (${times[index - 1]} s)`,
      ).toBeLessThan(times[index - 1]);
    }
  });
});

describe('AC-F02-4 — a longer distance gives a strictly larger time at a fixed VDOT', () => {
  it.each([15, 29.7247, 50] as const)('at VDOT %s the predictions strictly lengthen', (vdot) => {
    const times = DISTANCE_LADDER.map((distance_m) => equivalentTime(vdot, distance_m));

    for (let index = 0; index < times.length; index += 1) {
      expect(Number.isInteger(times[index]), `v=${vdot}: non-integer ${times[index]}`).toBe(true);
    }
    for (let index = 1; index < times.length; index += 1) {
      expect(
        times[index],
        `v=${vdot}: d=${DISTANCE_LADDER[index]} (${times[index]} s) must be longer than ` +
          `d=${DISTANCE_LADDER[index - 1]} (${times[index - 1]} s)`,
      ).toBeGreaterThan(times[index - 1]);
    }
  });
});
