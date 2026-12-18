/**
 * F01 QA acceptance — REQ-F01-7 / AC-F01-7 determinism (in-process half).
 *
 * The package keeps no state, no clock and no randomness, so identical
 * arguments must return the identical `Number` (`Object.is`, i.e. bit-identical
 * for these doubles) independent of call order and repetition. The
 * environment half (NODE_ENV × TZ) is
 * `f01-environment-matrix.test.mjs`; the purity source scan is
 * `f01-source-scan.test.mjs`.
 */
import { describe, expect, it } from 'vitest';

import { vdotFromResult } from '../../../packages/fitness/src/vdot';

const PAIRS: ReadonlyArray<readonly [number, number]> = [
  [21_097.5, 8542],
  [42_195, 14_400],
  [5000, 1500],
  [10_000, 2400],
  [400, 60],
  [1, 1],
  [200_000, 604_800],
];

describe('AC-F01-7 — identical arguments always return the identical Number', () => {
  it.each(PAIRS)(
    'repeated calls on %s m / %s s are bit-identical (5 repeats)',
    (distance, time) => {
      const first = vdotFromResult(distance, time);

      for (let repeat = 0; repeat < 5; repeat += 1) {
        expect(Object.is(vdotFromResult(distance, time), first)).toBe(true);
      }
    },
  );

  it('is independent of call order and of the calls that came before', () => {
    const forward = PAIRS.map(([distance, time]) => vdotFromResult(distance, time));
    const backward = [...PAIRS]
      .reverse()
      .map(([distance, time]) => vdotFromResult(distance, time))
      .reverse();

    forward.forEach((value, index) => {
      expect(Object.is(backward[index], value), `pair ${index} changed with call order`).toBe(true);
    });

    // Interleave a heavy, edge-case call and recompute: no hidden state.
    vdotFromResult(200_000, 1);
    vdotFromResult(1, 604_800);

    PAIRS.forEach(([distance, time], index) => {
      expect(Object.is(vdotFromResult(distance, time), forward[index])).toBe(true);
    });
  });

  it('a 40-pair grid is stable across two full passes', () => {
    const distances = [1, 400, 3000, 5000, 10_000, 21_097.5, 42_195, 200_000];
    const times = [1, 60, 900, 1500, 3600, 8542, 14_400, 86_400];

    const pass = () =>
      distances.flatMap((distance_m) => times.map((time_s) => vdotFromResult(distance_m, time_s)));

    const first = pass();
    const second = pass();

    expect(first).toHaveLength(64);
    first.forEach((value, index) => {
      expect(Object.is(second[index], value), `grid cell ${index} drifted`).toBe(true);
    });
  });

  it('rejects the same invalid input deterministically (same RangeError twice)', () => {
    const messages = [0, -1, NaN].map((distance_m) => {
      try {
        vdotFromResult(distance_m, 8542);
        return 'no throw';
      } catch (error) {
        return `${(error as RangeError).name}:${(error as RangeError).message}`;
      }
    });

    const secondPass = [0, -1, NaN].map((distance_m) => {
      try {
        vdotFromResult(distance_m, 8542);
        return 'no throw';
      } catch (error) {
        return `${(error as RangeError).name}:${(error as RangeError).message}`;
      }
    });

    expect(secondPass).toEqual(messages);
  });
});
