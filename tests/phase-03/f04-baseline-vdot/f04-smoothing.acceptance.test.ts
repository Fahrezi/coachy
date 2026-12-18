/**
 * F04 QA acceptance — AC-F04-6: `smoothVdot(oldVdot, measuredVdot, isRace)`.
 *
 * REQ-F04-4: `isRace === true` returns `measuredVdot` exactly (a race or time
 * trial replaces the value); otherwise `smoothingOldWeight * oldVdot +
 * smoothingMeasuredWeight * measuredVdot` with the 0.7/0.3 weights from
 * `FITNESS_CONFIG`, unrounded. `RangeError` for non-finite or `<= 0` inputs on
 * either side (including when `isRace` is true). The weights come from the
 * config, not from literals — the source scan (`f04-source-scan.test.mjs`)
 * proves the module side.
 */
import { describe, expect, it } from 'vitest';

import { smoothVdot } from '../../../packages/fitness/src/baseline';
import { FITNESS_CONFIG } from '../../../packages/fitness/src/config';

function errorOf(action: () => unknown): unknown {
  try {
    action();
    return undefined;
  } catch (error) {
    return error;
  }
}

function expectRangeError(
  action: () => unknown,
  argument: 'oldVdot' | 'measuredVdot',
  token: string,
) {
  const error = errorOf(action);

  expect(error, `expected a RangeError naming ${argument} = ${token}`).toBeDefined();
  expect(error instanceof RangeError, `expected RangeError, got ${String(error)}`).toBe(true);
  const message = (error as RangeError).message;
  expect(message).toContain(argument);
  expect(message).toContain(token);
}

describe('AC-F04-6 — the 0.7/0.3 blend', () => {
  it('smoothVdot(30, 33, false) is 30.9 within 1e-12', () => {
    expect(smoothVdot(30, 33, false)).toBeCloseTo(30.9, 12);
  });

  it('matches the configured weights exactly (no literal, no rounding)', () => {
    const expected =
      FITNESS_CONFIG.smoothingOldWeight * 30 + FITNESS_CONFIG.smoothingMeasuredWeight * 33;

    expect(Object.is(smoothVdot(30, 33, false), expected)).toBe(true);
    expect(smoothVdot(30, 33, false)).toBe(30.9);
  });

  it('returns exactly 30 when old and measured agree', () => {
    expect(smoothVdot(30, 30, false)).toBe(30);
    expect(smoothVdot(29.7, 29.7, false)).toBeCloseTo(29.7, 12);
  });

  it('is unrounded and stays strictly between unequal inputs (non-race)', () => {
    const value = smoothVdot(29.72, 33.456789, false);

    expect(value).toBeGreaterThan(29.72);
    expect(value).toBeLessThan(33.456789);
    expect(Number.isFinite(value)).toBe(true);
  });

  it('uses the 0.7/0.3 split, not 0.3/0.7 or an average', () => {
    // A 4-point gap must move 30 → 31.2 (0.3 × 4), not 28.8 or 32.
    expect(smoothVdot(30, 34, false)).toBeCloseTo(31.2, 12);
    expect(smoothVdot(30, 30.1, false)).toBeCloseTo(30.03, 12);
  });
});

describe('AC-F04-6 — a race or time trial replaces the value exactly', () => {
  it('smoothVdot(30, 33, true) is exactly 33', () => {
    expect(smoothVdot(30, 33, true)).toBe(33);
  });

  it('returns the measured value unrounded and without blending', () => {
    expect(smoothVdot(29.72, 33.456789, true)).toBe(33.456789);
    expect(smoothVdot(50, 30, true)).toBe(30);
  });

  it('treats isRace as a literal boolean flag (true replaces, false blends)', () => {
    expect(smoothVdot(30, 33, true)).not.toBeCloseTo(30.9, 12);
    expect(smoothVdot(30, 33, false)).not.toBe(33);
  });
});

describe('AC-F04-6 — non-finite and <= 0 inputs throw RangeError', () => {
  it.each([
    [0, 'oldVdot', '0'],
    [-0, 'oldVdot', '0'],
    [-1, 'oldVdot', '-1'],
    [Number.NaN, 'oldVdot', 'NaN'],
    [Number.POSITIVE_INFINITY, 'oldVdot', 'Infinity'],
    [Number.NEGATIVE_INFINITY, 'oldVdot', '-Infinity'],
  ] as const)('smoothVdot(%s, 33, false) rejects %s', (oldVdot, argument, token) => {
    expectRangeError(() => smoothVdot(oldVdot, 33, false), argument, token);
  });

  it.each([
    [0, 'measuredVdot', '0'],
    [-0, 'measuredVdot', '0'],
    [-1, 'measuredVdot', '-1'],
    [Number.NaN, 'measuredVdot', 'NaN'],
    [Number.POSITIVE_INFINITY, 'measuredVdot', 'Infinity'],
    [Number.NEGATIVE_INFINITY, 'measuredVdot', '-Infinity'],
  ] as const)('smoothVdot(30, %s, false) rejects %s', (measuredVdot, argument, token) => {
    expectRangeError(() => smoothVdot(30, measuredVdot, false), argument, token);
  });

  it('validates both sides even when isRace is true', () => {
    for (const value of [0, -1, Number.NaN, Number.POSITIVE_INFINITY, -Infinity]) {
      expectRangeError(
        () => smoothVdot(value, 33, true),
        'oldVdot',
        String(value) === 'NaN' ? 'NaN' : String(value),
      );
      expectRangeError(
        () => smoothVdot(30, value, true),
        'measuredVdot',
        String(value) === 'NaN' ? 'NaN' : String(value),
      );
    }
  });

  it('never escapes as TypeError and never returns NaN/Infinity/silent 0', () => {
    for (const action of [
      () => smoothVdot(0, 33, false),
      () => smoothVdot(30, 0, false),
      () => smoothVdot(Number.NaN, 33, true),
      () => smoothVdot(30, Number.NaN, true),
    ]) {
      const error = errorOf(action);

      expect(error).toBeInstanceOf(RangeError);
      expect(error).not.toBeInstanceOf(TypeError);
    }
  });

  it('has the contracted arity 3', () => {
    expect(smoothVdot.length).toBe(3);
  });
});
