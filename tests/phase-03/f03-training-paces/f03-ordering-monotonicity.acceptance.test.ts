/**
 * F03 QA acceptance — AC-F03-4 (ordering invariant), AC-F03-5 (monotonicity)
 * and the card's required boundary coverage (VDOT 15 and 80; interval at 29.7
 * resolves to 355-356 under the half-up choice).
 */
import { describe, expect, it } from 'vitest';

import { trainingPaces } from '../../../packages/fitness/src/paces';
import type { TrainingPaces } from '../../../packages/fitness/src/paces';

const KEYS = ['easySlow', 'easyFast', 'marathon', 'threshold', 'interval', 'repetition'] as const;

const GRID = [15, 20, 29.7, 37.9, 50, 70] as const;

function assertOrderedPositiveIntegers(paces: TrainingPaces): void {
  expect(Object.keys(paces)).toEqual([...KEYS]);

  for (const key of KEYS) {
    const value = paces[key];
    expect(Number.isInteger(value), `${key} must be an integer, got ${value}`).toBe(true);
    expect(value, `${key} must be > 0, got ${value}`).toBeGreaterThan(0);
  }

  for (let index = 0; index < KEYS.length - 1; index += 1) {
    const slower = KEYS[index];
    const faster = KEYS[index + 1];
    expect(
      paces[slower],
      `${slower} (${paces[slower]}) must be strictly slower than ${faster} (${paces[faster]})`,
    ).toBeGreaterThan(paces[faster]);
  }
}

describe('AC-F03-4 — ordering invariant on the VDOT grid {15, 20, 29.7, 37.9, 50, 70}', () => {
  it.each(GRID)('trainingPaces(%s) returns exactly six ordered positive integers', (vdot) => {
    assertOrderedPositiveIntegers(trainingPaces(vdot));
  });

  it('has exactly the six contracted keys and no extras on every grid cell', () => {
    const expected = [...KEYS];

    for (const vdot of GRID) {
      const paces = trainingPaces(vdot);
      expect(Object.keys(paces), `VDOT ${vdot}`).toEqual(expected);
      expect(Object.keys(paces).sort(), `VDOT ${vdot} sorted`).toEqual([...expected].sort());
    }
  });
});

describe('AC-F03-5 — monotonicity: trainingPaces(40) is strictly faster than trainingPaces(30)', () => {
  const slower = trainingPaces(30);
  const faster = trainingPaces(40);

  it.each(KEYS)('%s is strictly smaller at VDOT 40 than at VDOT 30', (key) => {
    expect(faster[key], `${key}: VDOT 40 ${faster[key]} vs VDOT 30 ${slower[key]}`).toBeLessThan(
      slower[key],
    );
  });

  it('both endpoints are valid ordered positive integers', () => {
    assertOrderedPositiveIntegers(slower);
    assertOrderedPositiveIntegers(faster);
  });
});

describe('Required boundaries — low VDOT 15, high VDOT 80 and the half-up interval band', () => {
  it.each([15, 80])(
    'VDOT %s still produces six ordered positive integers and positive paces',
    (vdot) => {
      const paces = trainingPaces(vdot);

      assertOrderedPositiveIntegers(paces);
      for (const key of KEYS) {
        expect(paces[key], `${key} at VDOT ${vdot}`).toBeGreaterThan(0);
      }
    },
  );

  it('interval at VDOT 29.7 resolves inside the card half-up band 355-356 s/km', () => {
    const interval = trainingPaces(29.7).interval;

    expect(Number.isInteger(interval)).toBe(true);
    expect([355, 356], `interval at 29.7: ${interval}`).toContain(interval);
  });
});
