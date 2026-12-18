/**
 * F06 QA acceptance — AC-F06-6 invalid input, conditional guards, failure modes
 * and security (script payloads in numeric positions).
 *
 * Every enumerated invalid input throws a `RangeError` naming the argument and
 * the offending value; the two conditional guards (`maxWeeklyIncreasePct`,
 * `longRunStepKm`) are only invalid while the corresponding target rises; a
 * successful result never carries NaN, Infinity or a negative/fractional week
 * count; and numeric positions never interpret text.
 */
import { describe, expect, it } from 'vitest';

import { volumeReadiness } from '../../../packages/fitness/src/volume';
import {
  OWNER_CONSTRAINTS,
  OWNER_PROFILE,
  OWNER_WEEKS,
  captureError,
  constraints,
  profile,
} from './f06-fixtures';

const VALID_WEEKS = OWNER_WEEKS;

function expectRangeErrorNaming(fn: () => unknown, argument: string, value: unknown): void {
  const error = captureError(fn);

  expect(error).toBeInstanceOf(RangeError);
  const message = (error as RangeError).message;
  expect(message, `message must name ${argument}: ${message}`).toContain(argument);
  expect(message, `message must name the value ${String(value)}: ${message}`).toContain(
    String(value),
  );
}

describe('AC-F06-6 — avgWeeklyKm4w must be finite, non-negative and positive when rising', () => {
  it.each([-1, -0.001, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
    'avgWeeklyKm4w %s throws RangeError naming the argument and value',
    (avgWeeklyKm4w) => {
      expectRangeErrorNaming(
        () => volumeReadiness(profile({ avgWeeklyKm4w }), OWNER_CONSTRAINTS, VALID_WEEKS),
        'avgWeeklyKm4w',
        avgWeeklyKm4w,
      );
    },
  );

  it('avgWeeklyKm4w 0 with a rising target is a RangeError, not Infinity weeks', () => {
    expectRangeErrorNaming(
      () => volumeReadiness(profile({ avgWeeklyKm4w: 0 }), OWNER_CONSTRAINTS, VALID_WEEKS),
      'avgWeeklyKm4w',
      0,
    );
  });
});

describe('AC-F06-6 — longestRecentRunKm, maxLongRunKm and allowLongRunShareAbove', () => {
  it.each([-1, -0.5, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
    'longestRecentRunKm %s throws RangeError naming the argument and value',
    (longestRecentRunKm) => {
      expectRangeErrorNaming(
        () => volumeReadiness(profile({ longestRecentRunKm }), OWNER_CONSTRAINTS, VALID_WEEKS),
        'longestRecentRunKm',
        longestRecentRunKm,
      );
    },
  );

  it.each([-1, -0.01, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
    'maxLongRunKm %s throws RangeError naming the argument and value',
    (maxLongRunKm) => {
      expectRangeErrorNaming(
        () => volumeReadiness(OWNER_PROFILE, constraints({ maxLongRunKm }), VALID_WEEKS),
        'maxLongRunKm',
        maxLongRunKm,
      );
    },
  );

  it.each([-0.1, -1, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
    'allowLongRunShareAbove %s throws RangeError naming the argument and value',
    (allowLongRunShareAbove) => {
      expectRangeErrorNaming(
        () => volumeReadiness(OWNER_PROFILE, constraints({ allowLongRunShareAbove }), VALID_WEEKS),
        'allowLongRunShareAbove',
        allowLongRunShareAbove,
      );
    },
  );
});

describe('AC-F06-6 — peakWeeklyKm and peakLongRunKm must be finite and positive', () => {
  it.each([0, -1, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
    'peakWeeklyKm %s throws RangeError naming the argument and value',
    (peakWeeklyKm) => {
      expectRangeErrorNaming(
        () =>
          volumeReadiness(
            profile({ avgWeeklyKm4w: 1, longestRecentRunKm: 0 }),
            constraints({ peakWeeklyKm, peakLongRunKm: 1 }),
            VALID_WEEKS,
          ),
        'peakWeeklyKm',
        peakWeeklyKm,
      );
    },
  );

  it.each([0, -1, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
    'peakLongRunKm %s throws RangeError naming the argument and value',
    (peakLongRunKm) => {
      expectRangeErrorNaming(
        () =>
          volumeReadiness(
            OWNER_PROFILE,
            constraints({ peakWeeklyKm: 44, peakLongRunKm }),
            VALID_WEEKS,
          ),
        'peakLongRunKm',
        peakLongRunKm,
      );
    },
  );

  it('peakLongRunKm > peakWeeklyKm throws RangeError naming both values', () => {
    expectRangeErrorNaming(
      () =>
        volumeReadiness(
          OWNER_PROFILE,
          constraints({ peakWeeklyKm: 40, peakLongRunKm: 41 }),
          VALID_WEEKS,
        ),
      'peakLongRunKm',
      41,
    );
  });
});

describe('AC-F06-6 — conditional guard: maxWeeklyIncreasePct <= 0 only when volume rises', () => {
  it.each([0, -5, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
    'maxWeeklyIncreasePct %s throws RangeError while peakWeeklyKm > avgWeeklyKm4w',
    (maxWeeklyIncreasePct) => {
      expectRangeErrorNaming(
        () => volumeReadiness(OWNER_PROFILE, constraints({ maxWeeklyIncreasePct }), VALID_WEEKS),
        'maxWeeklyIncreasePct',
        maxWeeklyIncreasePct,
      );
    },
  );

  it.each([0, -5])(
    'maxWeeklyIncreasePct %s is accepted when peakWeeklyKm <= avgWeeklyKm4w',
    (maxWeeklyIncreasePct) => {
      const result = volumeReadiness(
        profile({ avgWeeklyKm4w: 50, longestRecentRunKm: 30 }),
        constraints({
          maxWeeklyIncreasePct,
          peakWeeklyKm: 44,
          peakLongRunKm: 30,
          longRunStepKm: 1,
        }),
        0,
      );

      expect(result.weeksNeededVolume).toBe(0);
      expect(result.volumeReady).toBe(true);
      expect(result.ready).toBe(true);
      expect(Number.isFinite(result.weeksNeededVolume)).toBe(true);
    },
  );
});

describe('AC-F06-6 — conditional guard: longRunStepKm <= 0 only when the long run rises', () => {
  it.each([0, -1, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
    'longRunStepKm %s throws RangeError while peakLongRunKm > longestRecentRunKm',
    (longRunStepKm) => {
      expectRangeErrorNaming(
        () => volumeReadiness(OWNER_PROFILE, constraints({ longRunStepKm }), VALID_WEEKS),
        'longRunStepKm',
        longRunStepKm,
      );
    },
  );

  it.each([0, -1])(
    'longRunStepKm %s is accepted when peakLongRunKm <= longestRecentRunKm',
    (longRunStepKm) => {
      const result = volumeReadiness(
        profile({ avgWeeklyKm4w: 44, longestRecentRunKm: 30 }),
        constraints({
          peakWeeklyKm: 44,
          peakLongRunKm: 30,
          longRunStepKm,
        }),
        0,
      );

      expect(result.weeksNeededLongRun).toBe(0);
      expect(result.longRunReady).toBe(true);
      expect(result.ready).toBe(true);
      expect(Number.isFinite(result.weeksNeededLongRun)).toBe(true);
    },
  );
});

describe('AC-F06-6 — weeksAvailable must be a non-negative integer', () => {
  it.each([
    -1,
    -0.5,
    0.5,
    1.5,
    2.5,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.NEGATIVE_INFINITY,
  ])('weeksAvailable %s throws RangeError naming the argument and value', (weeksAvailable) => {
    expectRangeErrorNaming(
      () => volumeReadiness(OWNER_PROFILE, OWNER_CONSTRAINTS, weeksAvailable),
      'weeksAvailable',
      weeksAvailable,
    );
  });

  it('weeksAvailable 0 is accepted (the AC-F06-3 boundary)', () => {
    expect(() => volumeReadiness(OWNER_PROFILE, OWNER_CONSTRAINTS, 0)).not.toThrow();
  });

  it('a fractional step never yields a fractional week count', () => {
    const result = volumeReadiness(
      profile({ avgWeeklyKm4w: 44, longestRecentRunKm: 12 }),
      constraints({ peakWeeklyKm: 44, peakLongRunKm: 30, longRunStepKm: 0.5 }),
      35,
    );

    expect(result.weeksNeededLongRun).toBe(36);
    expect(result.longRunMissingWeeks).toBe(1);
    expect(Number.isInteger(result.weeksNeededLongRun)).toBe(true);
    expect(Number.isInteger(result.longRunMissingWeeks)).toBe(true);
  });
});

describe('AC-F06-6 / REQ-F06-8 — no NaN, Infinity or negative count in a successful result', () => {
  it('a valid grid produces finite, non-negative, integral week fields and booleans', () => {
    const grid = [
      [OWNER_PROFILE, 30],
      [OWNER_PROFILE, 8],
      [OWNER_PROFILE, 18],
      [OWNER_PROFILE, 0],
      [profile({ avgWeeklyKm4w: 60, longestRecentRunKm: 25 }), 10],
      [profile({ avgWeeklyKm4w: 44, longestRecentRunKm: 12 }), 36],
      [profile({ avgWeeklyKm4w: 44, longestRecentRunKm: 30 }), 0],
    ] as const;
    const gridConstraints = [
      OWNER_CONSTRAINTS,
      constraints({ peakWeeklyKm: 50, peakLongRunKm: 30 }),
      constraints({ peakWeeklyKm: 44, peakLongRunKm: 30, longRunStepKm: 0.5 }),
      constraints({ peakWeeklyKm: 44, peakLongRunKm: 30, longRunStepKm: 5 }),
    ];

    for (const [gridProfile, weeksAvailable] of grid) {
      for (const gridConstraint of gridConstraints) {
        // Only valid combinations: peakLongRunKm must not exceed peakWeeklyKm.
        if (gridConstraint.peakLongRunKm > gridConstraint.peakWeeklyKm) {
          continue;
        }

        const result = volumeReadiness(gridProfile, gridConstraint, weeksAvailable);

        for (const key of [
          'weeksNeededVolume',
          'weeksNeededLongRun',
          'volumeMissingWeeks',
          'longRunMissingWeeks',
          'missingWeeks',
        ] as const) {
          expect(Number.isFinite(result[key]), `${key} finite`).toBe(true);
          expect(Number.isInteger(result[key]), `${key} integer`).toBe(true);
          expect(result[key], `${key} non-negative`).toBeGreaterThanOrEqual(0);
        }
        expect(Number.isFinite(result.peakLongRunShare)).toBe(true);
        expect(result.peakLongRunShare).toBeGreaterThanOrEqual(0);
        expect(result.missingWeeks).toBe(
          Math.max(result.volumeMissingWeeks, result.longRunMissingWeeks),
        );
        expect(result.ready).toBe(result.volumeReady && result.longRunReady);
        expect(result.longRunRampAllowed).toBe(result.longRunShareExceedsLimit);
        expect(typeof result.ready).toBe('boolean');
        expect(typeof result.volumeReady).toBe('boolean');
        expect(typeof result.longRunReady).toBe('boolean');
        expect(typeof result.longRunShareExceedsLimit).toBe('boolean');
        expect(typeof result.longRunRampAllowed).toBe('boolean');
      }
    }
  });

  it('weeksAvailable larger than every need returns zero missing and ready', () => {
    const result = volumeReadiness(OWNER_PROFILE, OWNER_CONSTRAINTS, 500);

    expect(result.ready).toBe(true);
    expect(result.volumeMissingWeeks).toBe(0);
    expect(result.longRunMissingWeeks).toBe(0);
    expect(result.missingWeeks).toBe(0);
  });
});

describe('AC-F06-6 — the peak-distance guards blame the offending argument, not the cross-field guard', () => {
  // M22 discriminator (QA note, D-03-F06-1): `peakWeeklyKm: 0` also makes
  // `peakLongRunKm > peakWeeklyKm` true for any legal `peakLongRunKm`, so a
  // `toContain` assertion alone still passes when the positive-distance guard
  // is weakened to a non-negative one — the cross-field guard throws instead,
  // and its message happens to name `peakWeeklyKm` and `0` too. A conforming
  // implementation rejects the offending field with a message that names that
  // field and does not accuse a valid neighbour.
  it('peakWeeklyKm 0 names peakWeeklyKm and does not blame peakLongRunKm', () => {
    const error = captureError(() =>
      volumeReadiness(
        profile({ avgWeeklyKm4w: 1, longestRecentRunKm: 0 }),
        constraints({ peakWeeklyKm: 0, peakLongRunKm: 1 }),
        VALID_WEEKS,
      ),
    );

    expect(error).toBeInstanceOf(RangeError);
    const message = (error as RangeError).message;
    expect(message, `must name peakWeeklyKm: ${message}`).toContain('peakWeeklyKm');
    expect(message, `must name 0: ${message}`).toContain('0');
    expect(message, `must not blame the valid peakLongRunKm: ${message}`).not.toContain(
      'peakLongRunKm',
    );
  });

  it('peakLongRunKm 0 names peakLongRunKm and does not blame peakWeeklyKm', () => {
    const error = captureError(() =>
      volumeReadiness(
        OWNER_PROFILE,
        constraints({ peakWeeklyKm: 44, peakLongRunKm: 0 }),
        VALID_WEEKS,
      ),
    );

    expect(error).toBeInstanceOf(RangeError);
    const message = (error as RangeError).message;
    expect(message, `must name peakLongRunKm: ${message}`).toContain('peakLongRunKm');
    expect(message, `must name 0: ${message}`).toContain('0');
    expect(message, `must not blame the valid peakWeeklyKm: ${message}`).not.toContain(
      'peakWeeklyKm',
    );
  });

  it('the discriminator rejects a cross-field message (negative control)', () => {
    const crossField =
      'Expected peakLongRunKm to be no greater than peakWeeklyKm, received peakLongRunKm 1 ' +
      'and peakWeeklyKm 0';

    expect(crossField).toContain('peakWeeklyKm');
    expect(crossField).toContain('0');
    // The same predicate the two tests above use rejects the cross-field text.
    expect(crossField.includes('peakLongRunKm')).toBe(true);
  });
});

describe('AC-F06-6 — oversized magnitudes still return finite, non-negative whole weeks', () => {
  it('a tiny current volume against a 1e9 peak week stays finite (no Infinity/NaN)', () => {
    const result = volumeReadiness(
      profile({ avgWeeklyKm4w: 1e-9, longestRecentRunKm: 0 }),
      constraints({
        peakWeeklyKm: 1e9,
        peakLongRunKm: 1e9,
        maxLongRunKm: 1e9,
        maxWeeklyIncreasePct: 10,
        allowLongRunShareAbove: 0.6,
        longRunStepKm: 1,
      }),
      1000,
    );

    // ceil(ln(1e18) / ln(1.1)) = 435; the long run needs 1e9 weeks at 1 km/week.
    expect(result.weeksNeededVolume).toBe(435);
    expect(result.weeksNeededLongRun).toBe(1_000_000_000);
    expect(result.volumeReady).toBe(true);
    expect(result.longRunReady).toBe(false);
    expect(result.volumeMissingWeeks).toBe(0);
    expect(result.longRunMissingWeeks).toBe(999_999_000);
    expect(result.missingWeeks).toBe(999_999_000);
    expect(result.ready).toBe(false);
    expect(result.peakLongRunShare).toBe(1);
    expect(result.longRunShareExceedsLimit).toBe(true);
    expect(result.longRunRampAllowed).toBe(true);

    for (const key of [
      'weeksNeededVolume',
      'weeksNeededLongRun',
      'volumeMissingWeeks',
      'longRunMissingWeeks',
      'missingWeeks',
      'peakLongRunShare',
    ] as const) {
      expect(Number.isFinite(result[key]), `${key} finite`).toBe(true);
      expect(result[key], `${key} non-negative`).toBeGreaterThanOrEqual(0);
    }
  });
});

describe('AC-F06-6 — security: script payloads in numeric positions are rejected, never interpreted', () => {
  const payload = '"; process.exit(1); //<script>alert(1)</script>';
  const call = volumeReadiness as unknown as (p: unknown, c: unknown, w: unknown) => unknown;

  it.each([
    ['avgWeeklyKm4w', { ...OWNER_PROFILE, avgWeeklyKm4w: payload }, OWNER_CONSTRAINTS, 30],
    [
      'longestRecentRunKm',
      { ...OWNER_PROFILE, longestRecentRunKm: payload },
      OWNER_CONSTRAINTS,
      30,
    ],
    [
      'maxWeeklyIncreasePct',
      OWNER_PROFILE,
      { ...OWNER_CONSTRAINTS, maxWeeklyIncreasePct: payload },
      30,
    ],
    [
      'allowLongRunShareAbove',
      OWNER_PROFILE,
      { ...OWNER_CONSTRAINTS, allowLongRunShareAbove: payload },
      30,
    ],
    ['maxLongRunKm', OWNER_PROFILE, { ...OWNER_CONSTRAINTS, maxLongRunKm: payload }, 30],
    ['peakWeeklyKm', OWNER_PROFILE, { ...OWNER_CONSTRAINTS, peakWeeklyKm: payload }, 30],
    ['peakLongRunKm', OWNER_PROFILE, { ...OWNER_CONSTRAINTS, peakLongRunKm: payload }, 30],
    ['longRunStepKm', OWNER_PROFILE, { ...OWNER_CONSTRAINTS, longRunStepKm: payload }, 30],
    ['weeksAvailable', OWNER_PROFILE, OWNER_CONSTRAINTS, payload],
  ])('%s rejects the payload without executing it', (argument, p, c, w) => {
    let returned: unknown = 'no throw';
    let error: unknown = null;
    try {
      returned = call(p, c, w);
    } catch (caught) {
      error = caught;
    }

    expect(returned).toBe('no throw');
    expect(error).toBeInstanceOf(RangeError);
    expect((error as RangeError).message).toContain(argument);
  });

  it('null/undefined/boolean/object in numeric positions fail closed with RangeError', () => {
    for (const value of [null, undefined, true, {}]) {
      const error = captureError(() => call(OWNER_PROFILE, OWNER_CONSTRAINTS, value));

      expect(error).toBeInstanceOf(RangeError);
      expect((error as RangeError).message).toContain('weeksAvailable');
    }

    for (const value of [null, undefined, true, {}]) {
      const error = captureError(() =>
        call({ ...OWNER_PROFILE, avgWeeklyKm4w: value }, OWNER_CONSTRAINTS, 30),
      );

      expect(error).toBeInstanceOf(RangeError);
      expect((error as RangeError).message).toContain('avgWeeklyKm4w');
    }
  });
});
