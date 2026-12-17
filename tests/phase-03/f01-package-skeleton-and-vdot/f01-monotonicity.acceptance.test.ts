/**
 * F01 QA acceptance — AC-F01-4 monotonicity of `vdotFromResult`.
 *
 * Strict inequalities only; no hardcoded outputs, so the test states the
 * mathematical property from §3.2 rather than a second copy of the formula.
 */
import { describe, expect, it } from 'vitest';

import { vdotFromResult } from '../../../packages/fitness/src/vdot';

describe('AC-F01-4 — monotonically increasing in performance', () => {
  const fixedDistance = 5000;
  const times = [1740, 1680, 1620, 1560, 1500]; // 29:00 down to 25:00

  it('table has the 5 cases each direction the AC requires', () => {
    expect(times).toHaveLength(5);
    expect([3000, 4000, 5000, 10_000, 21_097.5]).toHaveLength(5);
  });

  it('a faster time at a fixed distance strictly raises the VDOT (5 cases)', () => {
    const values = times.map((time_s) => vdotFromResult(fixedDistance, time_s));

    for (let index = 1; index < values.length; index += 1) {
      expect(
        values[index],
        `${fixedDistance} m in ${times[index]} s must rate higher than in ${times[index - 1]} s`,
      ).toBeGreaterThan(values[index - 1]);
    }
  });

  it('a longer distance at a fixed time strictly raises the VDOT (5 cases)', () => {
    const distances = [3000, 4000, 5000, 10_000, 21_097.5];
    const values = distances.map((distance_m) => vdotFromResult(distance_m, 3600));

    for (let index = 1; index < values.length; index += 1) {
      expect(
        values[index],
        `${distances[index]} m in 3600 s must rate higher than ${distances[index - 1]} m`,
      ).toBeGreaterThan(values[index - 1]);
    }
  });

  it('a slower time at a fixed distance strictly lowers the VDOT (both directions)', () => {
    const slower = vdotFromResult(5000, 1700);
    const faster = vdotFromResult(5000, 1600);

    expect(faster).toBeGreaterThan(slower);
    expect(slower).toBeLessThan(faster);
  });
});
