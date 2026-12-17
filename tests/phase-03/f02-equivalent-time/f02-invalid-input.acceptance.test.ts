/**
 * F02 QA acceptance — AC-F02-6 invalid input, REQ-F02-5 guards and the
 * security surface (numbers only; untrusted strings are rejected, never
 * parsed or evaluated).
 *
 * Every rejected value throws `RangeError` naming the argument and the
 * offending value; no `TypeError`, `NaN`, `Infinity` or silent `0` escapes.
 */
import { describe, expect, it } from 'vitest';

import { equivalentTime } from '../../../packages/fitness/src/equivalent-time';

interface Rejection {
  readonly label: string;
  readonly vdot: number;
  readonly distance_m: number;
  readonly argument: 'vdot' | 'distance_m';
  readonly valuePattern: RegExp;
}

const REJECTIONS: readonly Rejection[] = [
  { label: 'vdot 0', vdot: 0, distance_m: 5000, argument: 'vdot', valuePattern: /0/ },
  { label: 'vdot -0', vdot: -0, distance_m: 5000, argument: 'vdot', valuePattern: /0/ },
  { label: 'vdot -1', vdot: -1, distance_m: 5000, argument: 'vdot', valuePattern: /-1/ },
  { label: 'vdot NaN', vdot: NaN, distance_m: 5000, argument: 'vdot', valuePattern: /NaN/ },
  {
    label: 'vdot Infinity',
    vdot: Infinity,
    distance_m: 5000,
    argument: 'vdot',
    valuePattern: /Infinity/,
  },
  {
    label: 'vdot -Infinity',
    vdot: -Infinity,
    distance_m: 5000,
    argument: 'vdot',
    valuePattern: /-Infinity/,
  },
  { label: 'distance 0', vdot: 30, distance_m: 0, argument: 'distance_m', valuePattern: /0/ },
  { label: 'distance -0', vdot: 30, distance_m: -0, argument: 'distance_m', valuePattern: /0/ },
  { label: 'distance -5', vdot: 30, distance_m: -5, argument: 'distance_m', valuePattern: /-5/ },
  {
    label: 'distance NaN',
    vdot: 30,
    distance_m: NaN,
    argument: 'distance_m',
    valuePattern: /NaN/,
  },
  {
    label: 'distance Infinity',
    vdot: 30,
    distance_m: Infinity,
    argument: 'distance_m',
    valuePattern: /Infinity/,
  },
  {
    label: 'distance -Infinity',
    vdot: 30,
    distance_m: -Infinity,
    argument: 'distance_m',
    valuePattern: /-Infinity/,
  },
  {
    label: 'distance 200001 m',
    vdot: 30,
    distance_m: 200_001,
    argument: 'distance_m',
    valuePattern: /200001/,
  },
];

function captureThrown(action: () => unknown): unknown {
  try {
    action();
    return undefined;
  } catch (error) {
    return error;
  }
}

describe('AC-F02-6 — invalid vdot and distance throw RangeError naming the argument', () => {
  it.each(REJECTIONS)('$label throws a RangeError naming $argument and the value', (rejection) => {
    const thrown = captureThrown(() => equivalentTime(rejection.vdot, rejection.distance_m));

    expect(thrown, `${rejection.label} did not throw`).toBeInstanceOf(RangeError);
    expect(thrown).not.toBeInstanceOf(TypeError);

    const error = thrown as RangeError;
    expect(error.name).toBe('RangeError');
    expect(error.message).toContain(rejection.argument);
    expect(error.message).toMatch(rejection.valuePattern);
  });

  it('only RangeError ever escapes from the whole rejection matrix', () => {
    for (const rejection of REJECTIONS) {
      const thrown = captureThrown(() => equivalentTime(rejection.vdot, rejection.distance_m));

      expect(thrown, `${rejection.label}: expected an error`).toBeDefined();
      expect(thrown instanceof RangeError, `${rejection.label}: ${String(thrown)}`).toBe(true);
    }
  });

  it('a valid call does not throw (control for the matrix above)', () => {
    expect(captureThrown(() => equivalentTime(29.7247, 5000))).toBeUndefined();
  });
});

describe('AC-F02-6 — non-numeric input a casted caller can produce is rejected', () => {
  const NON_NUMERIC: readonly unknown[] = [
    '30',
    '   ',
    'abc',
    null,
    undefined,
    {},
    [5000],
    true,
    false,
    30n,
  ];

  it.each(NON_NUMERIC.map((value) => ({ value, label: String(value) })))(
    'vdot = $label throws RangeError naming vdot',
    ({ value }) => {
      const thrown = captureThrown(() => equivalentTime(value as number, 5000));

      expect(thrown, `vdot ${String(value)} did not throw`).toBeInstanceOf(RangeError);
      expect((thrown as RangeError).message).toContain('vdot');
    },
  );

  it.each(NON_NUMERIC.map((value) => ({ value, label: String(value) })))(
    'distance_m = $label throws RangeError naming distance_m',
    ({ value }) => {
      const thrown = captureThrown(() => equivalentTime(30, value as number));

      expect(thrown, `distance_m ${String(value)} did not throw`).toBeInstanceOf(RangeError);
      expect((thrown as RangeError).message).toContain('distance_m');
    },
  );

  it('never leaks a TypeError or a non-RangeError from the non-numeric matrix', () => {
    for (const value of NON_NUMERIC) {
      for (const action of [
        () => equivalentTime(value as number, 5000),
        () => equivalentTime(30, value as number),
      ]) {
        const thrown = captureThrown(action);
        expect(thrown instanceof RangeError, `${String(value)}: ${String(thrown)}`).toBe(true);
      }
    }
  });
});

describe('AC-F02-6 / security — untrusted text never reaches the arithmetic', () => {
  const PAYLOADS = [
    '<script>alert(1)</script>',
    '30; process.exit(1)',
    "'; DROP TABLE users; --",
    '${__proto__}',
    '0x10',
    '1e400',
  ];

  it.each(PAYLOADS.map((payload) => ({ payload })))(
    'the payload $payload in either argument throws RangeError and is never evaluated',
    ({ payload }) => {
      for (const [action, argument] of [
        [() => equivalentTime(payload as unknown as number, 5000), 'vdot'],
        [() => equivalentTime(30, payload as unknown as number), 'distance_m'],
      ] as ReadonlyArray<readonly [() => unknown, string]>) {
        const thrown = captureThrown(action);
        expect(thrown, `${payload} did not throw`).toBeInstanceOf(RangeError);
        expect((thrown as RangeError).message).toContain(argument);
      }

      // Nothing was executed and no state changed: a valid call still works.
      expect(equivalentTime(29.7247, 5000)).toBeGreaterThan(0);
    },
  );
});
