/**
 * F03 QA acceptance — AC-F03-6: invalid input guards and failure modes.
 *
 * `0`, negative values, `NaN`, `Infinity` and `-Infinity` must throw
 * `RangeError` naming the offending value (no `NaN`, no `Infinity`, no
 * non-integer, no silent clamp, no TypeError). A sweep of valid VDOTs must
 * always return six positive whole integers. Runtime non-number casts and
 * script payloads are rejected with `RangeError` without execution.
 */
import { describe, expect, it } from 'vitest';

import { trainingPaces } from '../../../packages/fitness/src/paces';
import type { TrainingPaces } from '../../../packages/fitness/src/paces';

const KEYS = ['easySlow', 'easyFast', 'marathon', 'threshold', 'interval', 'repetition'] as const;

function capture(value: unknown): { value?: TrainingPaces; error?: unknown } {
  try {
    return { value: trainingPaces(value as number) };
  } catch (error) {
    return { error };
  }
}

function assertRangeErrorNaming(value: unknown, expectedToken: string): void {
  const outcome = capture(value);

  expect(outcome.error, `trainingPaces(${String(value)}) must throw`).toBeDefined();
  expect(
    outcome.error instanceof RangeError,
    `must be RangeError, got ${String(outcome.error)}`,
  ).toBe(true);
  const message = (outcome.error as RangeError).message;
  expect(message).toContain(expectedToken);
}

describe('AC-F03-6 — 0, negative, NaN and ±Infinity throw RangeError naming the value', () => {
  const INVALID: ReadonlyArray<readonly [number, string]> = [
    [0, '0'],
    [-0, '0'],
    [-1, '-1'],
    [-0.5, '-0.5'],
    [-1000, '-1000'],
    [Number.NaN, 'NaN'],
    [Number.POSITIVE_INFINITY, 'Infinity'],
    [Number.NEGATIVE_INFINITY, '-Infinity'],
  ];

  it.each(INVALID)('trainingPaces(%s) throws RangeError naming %s', (value, token) => {
    assertRangeErrorNaming(value, token);
  });

  it('never escapes as a non-RangeError for the card invalid list', () => {
    for (const [value] of INVALID) {
      const outcome = capture(value);
      expect(outcome.error, `${String(value)}`).toBeInstanceOf(RangeError);
      expect(outcome.error, `${String(value)}`).not.toBeInstanceOf(TypeError);
    }
  });
});

describe('AC-F03-6 — no call returns NaN, Infinity, a non-integer or a non-positive pace', () => {
  const VDOTS = [10, 15, 20, 29.7, 37.9, 50, 70, 80] as const;

  it.each(VDOTS)('VDOT %s returns six finite positive integers', (vdot) => {
    const paces = trainingPaces(vdot);

    for (const key of KEYS) {
      const value = paces[key];
      expect(Number.isFinite(value), `${key} finite`).toBe(true);
      expect(Number.isInteger(value), `${key} integer`).toBe(true);
      expect(value, `${key} >= 1`).toBeGreaterThanOrEqual(1);
    }
  });

  it('a dense sweep of valid VDOTs never throws or emits an invalid pace', () => {
    for (let vdot = 15; vdot <= 80; vdot += 0.5) {
      const paces = trainingPaces(vdot);

      expect(Object.keys(paces)).toEqual([...KEYS]);
      for (const key of KEYS) {
        const value = paces[key];
        expect(Number.isFinite(value), `vdot ${vdot} ${key} finite`).toBe(true);
        expect(Number.isInteger(value), `vdot ${vdot} ${key} integer`).toBe(true);
        expect(value, `vdot ${vdot} ${key} >= 1`).toBeGreaterThanOrEqual(1);
      }
    }
  });
});

describe('AC-F03-6 / security — non-number casts and script payloads are rejected', () => {
  const PAYLOADS: ReadonlyArray<unknown> = [
    '29.7',
    '',
    '<script>alert(1)</script>',
    '30; process.exit(1)',
    '${__proto__}',
    null,
    undefined,
    {},
    [],
    true,
    42n,
  ];

  it.each(PAYLOADS.map((payload) => [String(payload), payload]))(
    'non-number input %s throws RangeError, never TypeError, and executes nothing',
    (_label, payload) => {
      const outcome = capture(payload);

      expect(outcome.error, `payload ${String(payload)} must throw`).toBeDefined();
      expect(outcome.error instanceof RangeError, `got ${String(outcome.error)}`).toBe(true);
      expect(outcome.value).toBeUndefined();
    },
  );

  it('a valid call still works after a script payload was rejected', () => {
    const outcome = capture('<script>alert(1)</script>');
    expect(outcome.error).toBeInstanceOf(RangeError);

    const paces = trainingPaces(29.7);
    expect(Math.abs(paces.easySlow - 526)).toBeLessThanOrEqual(2);
  });
});

describe('AC-F03-6 — extreme finite VDOTs never produce an invalid pace', () => {
  it('overflowing finite VDOTs throw RangeError rather than 0, NaN or Infinity', () => {
    for (const value of [1e21, Number.MAX_VALUE]) {
      const outcome = capture(value);

      expect(outcome.error, `trainingPaces(${value})`).toBeInstanceOf(RangeError);
      expect(capture(value).value).toBeUndefined();
    }
  });

  it('tiny positive finite VDOTs either throw RangeError or return six positive integers', () => {
    for (const value of [Number.MIN_VALUE, 1e-300, 1e-12]) {
      const outcome = capture(value);

      if (outcome.error !== undefined) {
        expect(outcome.error, `trainingPaces(${value})`).toBeInstanceOf(RangeError);
        continue;
      }

      const paces = outcome.value as TrainingPaces;
      expect(Object.keys(paces)).toEqual([...KEYS]);
      for (const key of KEYS) {
        expect(Number.isFinite(paces[key]), `${key} finite at ${value}`).toBe(true);
        expect(Number.isInteger(paces[key]), `${key} integer at ${value}`).toBe(true);
        expect(paces[key], `${key} >= 1 at ${value}`).toBeGreaterThanOrEqual(1);
      }
    }
  });
});
