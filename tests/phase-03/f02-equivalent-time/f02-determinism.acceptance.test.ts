/**
 * F02 QA acceptance — AC-F02-7 in-process determinism.
 *
 * Identical arguments return the identical Number (`Object.is`), independent
 * of call order and repetition, and repeated failures produce the same
 * RangeError message. The environment half (`NODE_ENV` × `TZ`) is
 * `f02-environment-matrix.test.mjs`; the purity source scan is
 * `f02-source-scan.test.mjs`.
 */
import { describe, expect, it } from 'vitest';

import { equivalentTime } from '../../../packages/fitness/src/equivalent-time';
import { vdotFromResult } from '../../../packages/fitness/src/vdot';

const CASES: ReadonlyArray<readonly [number, number]> = [
  [vdotFromResult(21_097.5, 8542), 5000],
  [vdotFromResult(21_097.5, 8542), 10_000],
  [vdotFromResult(21_097.5, 8542), 21_097.5],
  [vdotFromResult(21_097.5, 8542), 42_195],
  [vdotFromResult(42_195, 14_400), 5000],
  [vdotFromResult(42_195, 14_400), 21_097.5],
  [vdotFromResult(42_195, 14_400), 42_195],
  [50, 1000],
  [15, 42_195],
  [30, 200_000],
  [70, 5000],
];

function messageOf(action: () => unknown): string {
  try {
    action();
    return 'no throw';
  } catch (error) {
    return `${(error as RangeError).name}:${(error as RangeError).message}`;
  }
}

describe('AC-F02-7 — identical arguments always return the identical Number', () => {
  it.each(CASES)(
    'repeated calls on v=%s / d=%s are bit-identical (5 repeats)',
    (vdot, distance_m) => {
      const first = equivalentTime(vdot, distance_m);

      for (let repeat = 0; repeat < 5; repeat += 1) {
        expect(Object.is(equivalentTime(vdot, distance_m), first)).toBe(true);
      }
    },
  );

  it('is independent of call order and of the calls that came before', () => {
    const forward = CASES.map(([vdot, distance_m]) => equivalentTime(vdot, distance_m));
    const backward = [...CASES]
      .reverse()
      .map(([vdot, distance_m]) => equivalentTime(vdot, distance_m))
      .reverse();

    forward.forEach((value, index) => {
      expect(Object.is(backward[index], value), `case ${index} changed with call order`).toBe(true);
    });

    // Interleave edge cases and bracket failures: no hidden state.
    equivalentTime(5, 1);
    expect(messageOf(() => equivalentTime(30, 1))).toContain('RangeError');
    expect(messageOf(() => equivalentTime(5, 200_000))).toContain('RangeError');

    CASES.forEach(([vdot, distance_m], index) => {
      expect(Object.is(equivalentTime(vdot, distance_m), forward[index])).toBe(true);
    });
  });

  it('a 64-cell grid is stable across two full passes', () => {
    const distances = [1000, 4000, 5000, 10_000, 21_097.5, 42_195, 100_000, 200_000];
    const vdots = [15, 25, 29.7247, 37.9, 50, 70, 17, 60];

    const pass = () =>
      distances.flatMap((distance_m) => vdots.map((vdot) => equivalentTime(vdot, distance_m)));

    const first = pass();
    const second = pass();

    expect(first).toHaveLength(64);
    first.forEach((value, index) => {
      expect(Object.is(second[index], value), `grid cell ${index} drifted`).toBe(true);
    });
  });

  it('rejects the same invalid input deterministically (same RangeError twice)', () => {
    const actions: ReadonlyArray<() => unknown> = [
      () => equivalentTime(0, 5000),
      () => equivalentTime(-1, 5000),
      () => equivalentTime(NaN, 5000),
      () => equivalentTime(30, 0),
      () => equivalentTime(30, 200_001),
      () => equivalentTime(30, 1),
      () => equivalentTime(5, 200_000),
    ];

    const firstPass = actions.map(messageOf);
    const secondPass = actions.map(messageOf);

    expect(secondPass).toEqual(firstPass);
    firstPass.forEach((message) => {
      expect(message.startsWith('RangeError:'), message).toBe(true);
    });
  });

  it('has arity 2 and returns a whole number for every valid grid cell', () => {
    expect(equivalentTime.length).toBe(2);

    for (const distance_m of [1000, 5000, 10_000, 21_097.5, 42_195, 100_000]) {
      for (const vdot of [15, 29.7247, 50, 70]) {
        const value = equivalentTime(vdot, distance_m);
        expect(Number.isInteger(value), `v=${vdot}, d=${distance_m}: ${value}`).toBe(true);
      }
    }
  });
});
