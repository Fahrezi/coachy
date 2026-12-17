/**
 * F03 QA acceptance — AC-F03-7 in-process determinism.
 *
 * Identical arguments return identical six paces (`Object.is`), independent of
 * call order and repetition; each call returns a fresh object (no shared
 * mutable state); invalid inputs produce the same RangeError message twice;
 * arity is the contracted 1. The environment half (`NODE_ENV` × `TZ`) is
 * `f03-environment-matrix.test.mjs`; the purity source scan is
 * `f03-source-scan.test.mjs`.
 */
import { describe, expect, it } from 'vitest';

import { trainingPaces } from '../../../packages/fitness/src/paces';
import type { TrainingPaces } from '../../../packages/fitness/src/paces';
import { vdotFromResult } from '../../../packages/fitness/src/vdot';

const KEYS = ['easySlow', 'easyFast', 'marathon', 'threshold', 'interval', 'repetition'] as const;

const VDOTS = [15, 20, 29.7, 37.9, 30, 40, 50, 70, 80] as const;

function messageOf(action: () => unknown): string {
  try {
    action();
    return 'no throw';
  } catch (error) {
    return `${(error as RangeError).name}:${(error as RangeError).message}`;
  }
}

describe('AC-F03-7 — identical arguments always return identical paces', () => {
  it.each(VDOTS)('repeated calls at VDOT %s are bit-identical (5 repeats)', (vdot) => {
    const first = trainingPaces(vdot);

    for (let repeat = 0; repeat < 5; repeat += 1) {
      const again = trainingPaces(vdot);

      for (const key of KEYS) {
        expect(Object.is(again[key], first[key]), `${key} drifted`).toBe(true);
      }
    }
  });

  it('is independent of call order and of the calls that came before', () => {
    const forward = VDOTS.map((vdot) => trainingPaces(vdot));
    const backward = [...VDOTS]
      .reverse()
      .map((vdot) => trainingPaces(vdot))
      .reverse();

    forward.forEach((paces, index) => {
      for (const key of KEYS) {
        expect(
          Object.is(backward[index][key], paces[key]),
          `case ${index} ${key} changed with call order`,
        ).toBe(true);
      }
    });

    // Interleave a composed VDOT and rejected inputs: no hidden state.
    const composed = trainingPaces(vdotFromResult(21_097.5, 8542));
    expect(messageOf(() => trainingPaces(0))).toContain('RangeError');
    expect(messageOf(() => trainingPaces(Number.NaN))).toContain('RangeError');

    VDOTS.forEach((vdot, index) => {
      const again = trainingPaces(vdot);

      for (const key of KEYS) {
        expect(Object.is(again[key], forward[index][key]), `case ${vdot} ${key}`).toBe(true);
      }
    });
    expect(composed.easyFast).toBeLessThan(composed.easySlow);
  });

  it('a multi-VDOT grid is stable across two full passes', () => {
    const pass = () =>
      VDOTS.flatMap((vdot) => {
        const paces = trainingPaces(vdot);
        return KEYS.map((key) => paces[key]);
      });

    const first = pass();
    const second = pass();

    expect(first).toHaveLength(VDOTS.length * KEYS.length);
    first.forEach((value, index) => {
      expect(Object.is(second[index], value), `grid cell ${index} drifted`).toBe(true);
    });
  });

  it('returns a fresh object per call with no shared mutable state', () => {
    const first = trainingPaces(29.7);
    const second = trainingPaces(29.7);

    expect(first).not.toBe(second);
    expect(second).toEqual(first);

    const snapshot: TrainingPaces = { ...first };
    first.easySlow = 1;
    first.repetition = 1;

    const third = trainingPaces(29.7);
    for (const key of KEYS) {
      expect(third[key], `${key} leaked shared state`).toBe(snapshot[key]);
    }
  });

  it('rejects the same invalid input deterministically (same RangeError twice)', () => {
    const actions: ReadonlyArray<() => unknown> = [
      () => trainingPaces(0),
      () => trainingPaces(-1),
      () => trainingPaces(Number.NaN),
      () => trainingPaces(Number.POSITIVE_INFINITY),
      () => trainingPaces(Number.NEGATIVE_INFINITY),
      () => trainingPaces(Number.MAX_VALUE),
    ];

    const firstPass = actions.map(messageOf);
    const secondPass = actions.map(messageOf);

    expect(secondPass).toEqual(firstPass);
    firstPass.forEach((message) => {
      expect(message.startsWith('RangeError:'), message).toBe(true);
    });
  });

  it('has the contracted arity 1', () => {
    expect(trainingPaces.length).toBe(1);
  });
});
