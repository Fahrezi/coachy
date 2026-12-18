/**
 * F06 QA acceptance — `D-03-F06-1` closure (rework loop 1, DR-46 / gate R-01).
 *
 * Card clauses under test: REQ-F06-8 ("No `NaN`, no `Infinity`, no negative
 * week count") and AC-F06-6 ("no `NaN`/`Infinity`/negative week count in a
 * successful result").
 *
 * Round-1 QA evidence proved the pre-rework module *returned* `Infinity` week
 * counts for three guard-valid positive-magnitude classes:
 *   (a) `maxWeeklyIncreasePct` small enough that `1 + pct / 100 === 1`
 *       (`Math.log(1) === 0` → the ramp quotient is `Infinity`);
 *   (b) `avgWeeklyKm4w` small enough that `peakWeeklyKm / avgWeeklyKm4w`
 *       overflows (`Number.MIN_VALUE`);
 *   (c) `longRunStepKm` small enough that the long-run quotient overflows
 *       (`Number.MIN_VALUE`).
 * DR-46 rules the outcome: **fail closed with a `RangeError`** naming the
 * responsible argument and its value — no clamp, no saturation, no formula
 * rewrite (`Math.log1p` is forbidden by the card). The line between accepted
 * and rejected is **finiteness, not magnitude**: finite-but-huge answers must
 * still succeed (`maxWeeklyIncreasePct` 1e-13, `avgWeeklyKm4w` 1e-9 →
 * `peakWeeklyKm` 1e9 at 10 % → 435 weeks, `longRunStepKm` 1e-9).
 *
 * The pins are one-sided by design: the two-sided fail-before evidence is QA's
 * recorded pre-rework repro (three calls returned `Infinity`, see the test
 * report's rework-round-1 addendum). Expected numbers come from the card
 * formulas (REQ-F06-3/4) and DR-46, never from implementation output.
 */
import { describe, expect, it } from 'vitest';

import {
  volumeReadiness,
  type VolumeReadiness,
  type VolumeReadinessConstraints,
  type VolumeReadinessProfile,
} from '../../../packages/fitness/src/volume';
import {
  OWNER_CONSTRAINTS,
  OWNER_PROFILE,
  OWNER_WEEKS,
  captureError,
  constraints,
  profile,
} from './f06-fixtures';
import { mulberry32 } from './f06-oracle';

const VALID_WEEKS = OWNER_WEEKS;

/** The six numeric fields of the contracted eleven-field result (REQ-F06-5/6). */
const NUMBER_FIELDS = [
  'weeksNeededVolume',
  'weeksNeededLongRun',
  'volumeMissingWeeks',
  'longRunMissingWeeks',
  'missingWeeks',
  'peakLongRunShare',
] as const;

/** The five whole-week fields that may never be fractional or negative. */
const WHOLE_WEEK_FIELDS = [
  'weeksNeededVolume',
  'weeksNeededLongRun',
  'volumeMissingWeeks',
  'longRunMissingWeeks',
  'missingWeeks',
] as const;

function expectRangeErrorNaming(fn: () => unknown, argument: string, value: unknown): void {
  const error = captureError(fn);

  expect(error).toBeInstanceOf(RangeError);
  const message = (error as RangeError).message;
  expect(message, `message must name ${argument}: ${message}`).toContain(argument);
  expect(message, `message must name the value ${String(value)}: ${message}`).toContain(
    String(value),
  );
}

/** The AC-F06-6 "successful result" invariant, collected as failure strings. */
function resultViolations(result: VolumeReadiness, label: string): string[] {
  const violations: string[] = [];

  for (const key of NUMBER_FIELDS) {
    const value = result[key];
    if (!Number.isFinite(value)) {
      violations.push(`${label}: ${key} is not finite (${String(value)})`);
    }
    if (!(value >= 0)) {
      violations.push(`${label}: ${key} is negative (${String(value)})`);
    }
  }

  for (const key of WHOLE_WEEK_FIELDS) {
    if (!Number.isInteger(result[key])) {
      violations.push(`${label}: ${key} is not a whole number of weeks (${String(result[key])})`);
    }
  }

  if (result.peakLongRunShare > 1) {
    violations.push(`${label}: peakLongRunShare exceeds 1 (${String(result.peakLongRunShare)})`);
  }
  if (result.missingWeeks !== Math.max(result.volumeMissingWeeks, result.longRunMissingWeeks)) {
    violations.push(`${label}: missingWeeks is not the max of the two missing-week counts`);
  }
  if (result.ready !== (result.volumeReady && result.longRunReady)) {
    violations.push(`${label}: ready is not volumeReady && longRunReady`);
  }
  if (result.longRunRampAllowed !== result.longRunShareExceedsLimit) {
    violations.push(`${label}: longRunRampAllowed is not the strict share flag`);
  }
  for (const key of [
    'ready',
    'volumeReady',
    'longRunReady',
    'longRunShareExceedsLimit',
    'longRunRampAllowed',
  ] as const) {
    if (typeof result[key] !== 'boolean') {
      violations.push(`${label}: ${key} is not a boolean`);
    }
  }

  return violations;
}

const pick = <T>(next: () => number, values: readonly T[]): T =>
  values[Math.floor(next() * values.length)];

describe('AC-F06-6 / REQ-F06-8 — D-03-F06-1 repro classes now fail closed with RangeError (DR-46)', () => {
  it('(a) maxWeeklyIncreasePct 1e-15 collapses the growth factor to 1 → RangeError, never Infinity', () => {
    expectRangeErrorNaming(
      () => volumeReadiness(profile(), constraints({ maxWeeklyIncreasePct: 1e-15 }), VALID_WEEKS),
      'maxWeeklyIncreasePct',
      1e-15,
    );
  });

  it('(a) maxWeeklyIncreasePct Number.MIN_VALUE collapses the growth factor to 1 → RangeError', () => {
    expectRangeErrorNaming(
      () =>
        volumeReadiness(
          profile(),
          constraints({ maxWeeklyIncreasePct: Number.MIN_VALUE }),
          VALID_WEEKS,
        ),
      'maxWeeklyIncreasePct',
      Number.MIN_VALUE,
    );
  });

  it('(a) maxWeeklyIncreasePct 1e-14 also collapses (1 + 1e-16 === 1) → RangeError', () => {
    expectRangeErrorNaming(
      () => volumeReadiness(profile(), constraints({ maxWeeklyIncreasePct: 1e-14 }), VALID_WEEKS),
      'maxWeeklyIncreasePct',
      1e-14,
    );
  });

  it('(b) avgWeeklyKm4w Number.MIN_VALUE overflows the volume ratio → RangeError naming avgWeeklyKm4w', () => {
    expectRangeErrorNaming(
      () =>
        volumeReadiness(
          profile({ avgWeeklyKm4w: Number.MIN_VALUE }),
          OWNER_CONSTRAINTS,
          VALID_WEEKS,
        ),
      'avgWeeklyKm4w',
      Number.MIN_VALUE,
    );
  });

  it('(c) longRunStepKm Number.MIN_VALUE overflows the long-run quotient → RangeError naming longRunStepKm', () => {
    expectRangeErrorNaming(
      () =>
        volumeReadiness(
          OWNER_PROFILE,
          constraints({ longRunStepKm: Number.MIN_VALUE }),
          VALID_WEEKS,
        ),
      'longRunStepKm',
      Number.MIN_VALUE,
    );
  });

  it('the three repro calls return nothing (no Infinity-bearing result object)', () => {
    const calls = [
      () => volumeReadiness(profile(), constraints({ maxWeeklyIncreasePct: 1e-15 }), VALID_WEEKS),
      () =>
        volumeReadiness(
          profile({ avgWeeklyKm4w: Number.MIN_VALUE }),
          OWNER_CONSTRAINTS,
          VALID_WEEKS,
        ),
      () =>
        volumeReadiness(
          OWNER_PROFILE,
          constraints({ longRunStepKm: Number.MIN_VALUE }),
          VALID_WEEKS,
        ),
    ];

    for (const call of calls) {
      const error = captureError(call);
      expect(error).toBeInstanceOf(RangeError);
    }
  });
});

describe('AC-F06-6 — the guard line is finiteness, not magnitude: tiny-but-valid inputs still succeed', () => {
  it('maxWeeklyIncreasePct 1e-13 (growth factor > 1) returns the card formula answer as a finite whole-week count', () => {
    const result = volumeReadiness(
      profile(),
      constraints({ maxWeeklyIncreasePct: 1e-13 }),
      VALID_WEEKS,
    );
    const expected = Math.ceil(Math.log(44 / 20) / Math.log(1 + 1e-13 / 100));

    // Anti-vacuity: the expected value is re-derived from REQ-F06-3 in the test.
    expect(Number.isFinite(expected)).toBe(true);
    expect(expected).toBeGreaterThan(1e12);
    expect(result.weeksNeededVolume).toBe(expected);
    expect(result.volumeReady).toBe(false);
    expect(result.longRunReady).toBe(true);
    expect(result.longRunMissingWeeks).toBe(0);
    expect(result.ready).toBe(false);
    expect(resultViolations(result, 'pct 1e-13')).toEqual([]);
  });

  it('avgWeeklyKm4w 1e-9 → peakWeeklyKm 1e9 at 10 % still returns 435 weeks (finiteness, not magnitude)', () => {
    const result = volumeReadiness(
      profile({ avgWeeklyKm4w: 1e-9, longestRecentRunKm: 1e9 }),
      constraints({
        maxWeeklyIncreasePct: 10,
        allowLongRunShareAbove: 0.6,
        maxLongRunKm: 1e9,
        peakWeeklyKm: 1e9,
        peakLongRunKm: 1e9,
        longRunStepKm: 1,
      }),
      1_000_000_000,
    );

    // Re-derived from REQ-F06-3: ceil(ln(1e9 / 1e-9) / ln(1.1)) = 435.
    expect(Math.ceil(Math.log(1e9 / 1e-9) / Math.log(1.1))).toBe(435);
    expect(result.weeksNeededVolume).toBe(435);
    expect(result.weeksNeededLongRun).toBe(0);
    expect(result.volumeReady).toBe(true);
    expect(result.longRunReady).toBe(true);
    expect(result.ready).toBe(true);
    expect(result.volumeMissingWeeks).toBe(0);
    expect(result.longRunMissingWeeks).toBe(0);
    expect(result.missingWeeks).toBe(0);
    expect(result.peakLongRunShare).toBe(1);
    expect(result.longRunShareExceedsLimit).toBe(true);
    expect(result.longRunRampAllowed).toBe(true);
    expect(resultViolations(result, 'avg 1e-9 → peak 1e9')).toEqual([]);
  });

  it('longRunStepKm 1e-9 (finite tiny step) returns a finite whole-week count of 18e9 weeks', () => {
    const result = volumeReadiness(
      profile({ longestRecentRunKm: 12 }),
      constraints({ longRunStepKm: 1e-9 }),
      1_000_000_000,
    );

    // Re-derived from REQ-F06-4: ceil((30 - 12) / 1e-9) = 18e9.
    expect(Math.ceil((30 - 12) / 1e-9)).toBe(18_000_000_000);
    expect(result.weeksNeededLongRun).toBe(18_000_000_000);
    expect(result.longRunReady).toBe(false);
    expect(result.longRunMissingWeeks).toBe(17_000_000_000);
    expect(result.volumeMissingWeeks).toBe(0);
    expect(result.missingWeeks).toBe(17_000_000_000);
    expect(result.ready).toBe(false);
    expect(resultViolations(result, 'step 1e-9')).toEqual([]);
  });

  it('the volume ratio boundary is finiteness: a 1e308 ratio succeeds, a 1e309 ratio throws', () => {
    const finiteRatio = volumeReadiness(
      profile({ avgWeeklyKm4w: 1e-8, longestRecentRunKm: 12 }),
      constraints({
        maxWeeklyIncreasePct: 10,
        allowLongRunShareAbove: 0.6,
        maxLongRunKm: 1e300,
        peakWeeklyKm: 1e300,
        peakLongRunKm: 30,
        longRunStepKm: 1,
      }),
      0,
    );
    const expected = Math.ceil(Math.log(1e300 / 1e-8) / Math.log(1.1));

    // Anti-vacuity: 1e300 / 1e-8 = 1e308 is a finite double (< 1.7977e308).
    expect(Number.isFinite(1e300 / 1e-8)).toBe(true);
    expect(Number.isFinite(expected)).toBe(true);
    expect(finiteRatio.weeksNeededVolume).toBe(expected);
    expect(finiteRatio.volumeMissingWeeks).toBe(expected);
    expect(finiteRatio.missingWeeks).toBe(expected);
    expect(resultViolations(finiteRatio, 'peak 1e300 / avg 1e-8')).toEqual([]);

    // One decade smaller an average overflows the ratio (1e309) and fails closed.
    expectRangeErrorNaming(
      () =>
        volumeReadiness(
          profile({ avgWeeklyKm4w: 1e-9, longestRecentRunKm: 12 }),
          constraints({
            maxWeeklyIncreasePct: 10,
            allowLongRunShareAbove: 0.6,
            maxLongRunKm: 1e300,
            peakWeeklyKm: 1e300,
            peakLongRunKm: 30,
            longRunStepKm: 1,
          }),
          0,
        ),
      'avgWeeklyKm4w',
      1e-9,
    );
  });
});

describe('AC-F06-6 — the new guards never fire while the corresponding target is flat', () => {
  it.each([1e-15, 1e-16, Number.MIN_VALUE])(
    'maxWeeklyIncreasePct %s is accepted with a flat volume target (0 volume weeks)',
    (maxWeeklyIncreasePct) => {
      const result = volumeReadiness(
        profile({ avgWeeklyKm4w: 20, longestRecentRunKm: 20 }),
        constraints({
          maxWeeklyIncreasePct,
          peakWeeklyKm: 20,
          peakLongRunKm: 12,
          longRunStepKm: 1,
        }),
        0,
      );

      expect(result.weeksNeededVolume).toBe(0);
      expect(result.weeksNeededLongRun).toBe(0);
      expect(result.ready).toBe(true);
      expect(resultViolations(result, `flat volume, pct ${String(maxWeeklyIncreasePct)}`)).toEqual(
        [],
      );
    },
  );

  it.each([1e-15, Number.MIN_VALUE])(
    'longRunStepKm %s is accepted with a flat long-run target (0 long-run weeks)',
    (longRunStepKm) => {
      const result = volumeReadiness(
        profile({ longestRecentRunKm: 30 }),
        constraints({ peakLongRunKm: 30, longRunStepKm }),
        0,
      );

      expect(result.weeksNeededLongRun).toBe(0);
      expect(result.weeksNeededVolume).toBe(9);
      expect(resultViolations(result, `flat long run, step ${String(longRunStepKm)}`)).toEqual([]);
    },
  );
});

describe('AC-F06-6 — finite-result invariant over a valid grid (every field finite on every success)', () => {
  const GRID_PROFILES: readonly VolumeReadinessProfile[] = [
    { avgWeeklyKm4w: 20, longestRecentRunKm: 12 },
    { avgWeeklyKm4w: 60, longestRecentRunKm: 25 },
    { avgWeeklyKm4w: 44, longestRecentRunKm: 30 },
    { avgWeeklyKm4w: 1e-9, longestRecentRunKm: 12 },
    { avgWeeklyKm4w: 1e9, longestRecentRunKm: 0 },
  ];
  const GRID_CONSTRAINTS: readonly VolumeReadinessConstraints[] = [
    {
      maxWeeklyIncreasePct: 10,
      allowLongRunShareAbove: 0.6,
      maxLongRunKm: 30,
      peakWeeklyKm: 44,
      peakLongRunKm: 30,
      longRunStepKm: 1,
    },
    {
      maxWeeklyIncreasePct: 10,
      allowLongRunShareAbove: 0.7,
      maxLongRunKm: 30,
      peakWeeklyKm: 44,
      peakLongRunKm: 30,
      longRunStepKm: 1,
    },
    {
      maxWeeklyIncreasePct: 20,
      allowLongRunShareAbove: 0.6,
      maxLongRunKm: 30,
      peakWeeklyKm: 44,
      peakLongRunKm: 30,
      longRunStepKm: 1,
    },
    {
      maxWeeklyIncreasePct: 10,
      allowLongRunShareAbove: 0.6,
      maxLongRunKm: 30,
      peakWeeklyKm: 44,
      peakLongRunKm: 30,
      longRunStepKm: 0.5,
    },
    {
      maxWeeklyIncreasePct: 10,
      allowLongRunShareAbove: 0.6,
      maxLongRunKm: 30,
      peakWeeklyKm: 44,
      peakLongRunKm: 30,
      longRunStepKm: 5,
    },
    {
      maxWeeklyIncreasePct: 10,
      allowLongRunShareAbove: 0.6,
      maxLongRunKm: 30,
      peakWeeklyKm: 50,
      peakLongRunKm: 30,
      longRunStepKm: 1,
    },
    {
      maxWeeklyIncreasePct: 10,
      allowLongRunShareAbove: 0.6,
      maxLongRunKm: 30,
      peakWeeklyKm: 30,
      peakLongRunKm: 30,
      longRunStepKm: 1,
    },
    {
      maxWeeklyIncreasePct: 1e-13,
      allowLongRunShareAbove: 0.6,
      maxLongRunKm: 30,
      peakWeeklyKm: 44,
      peakLongRunKm: 30,
      longRunStepKm: 1,
    },
  ];
  const GRID_WEEKS = [0, 9, 18, 30, 1_000_000_000] as const;

  it('175 valid grid combinations all succeed with finite, whole-week, consistent results', () => {
    const violations: string[] = [];
    let calls = 0;

    for (const gridProfile of GRID_PROFILES) {
      for (const gridConstraints of GRID_CONSTRAINTS) {
        for (const weeksAvailable of GRID_WEEKS) {
          calls += 1;
          const label = `avg ${gridProfile.avgWeeklyKm4w} / peak ${gridConstraints.peakWeeklyKm} / pct ${gridConstraints.maxWeeklyIncreasePct} / step ${gridConstraints.longRunStepKm} / weeks ${weeksAvailable}`;

          let result: VolumeReadiness | null = null;
          let error: unknown = null;
          try {
            result = volumeReadiness(gridProfile, gridConstraints, weeksAvailable);
          } catch (caught) {
            error = caught;
          }

          if (error !== null || result === null) {
            violations.push(`${label}: unexpected throw ${String(error)}`);
            continue;
          }

          violations.push(...resultViolations(result, label));
        }
      }
    }

    expect(calls).toBe(5 * 8 * 5);
    expect(violations).toEqual([]);
  });
});

describe('AC-F06-6 / REQ-F06-8 — 10,000 seeded extreme-magnitude cases never return a non-finite value', () => {
  it('either throws a RangeError naming the responsible argument and its value, or returns an all-finite result', () => {
    const next = mulberry32(0x0f06c0de);

    const AVG_POOL = [
      Number.MIN_VALUE,
      1e-320,
      1e-300,
      1e-9,
      0.5,
      20,
      60,
      1e9,
      1e300,
      Number.MAX_VALUE,
    ] as const;
    const PCT_POOL = [
      Number.MIN_VALUE,
      1e-16,
      1e-15,
      1e-14,
      1.11e-14,
      2.3e-14,
      1e-13,
      1e-9,
      0.5,
      10,
      1e6,
      Number.MAX_VALUE,
    ] as const;
    const STEP_POOL = [
      Number.MIN_VALUE,
      1e-320,
      1e-300,
      1e-12,
      1e-9,
      0.5,
      1,
      5,
      1e9,
      Number.MAX_VALUE,
    ] as const;
    const PEAK_POOL = [
      Number.MIN_VALUE,
      1e-300,
      1e-9,
      0.5,
      30,
      44,
      1e9,
      1e300,
      Number.MAX_VALUE,
    ] as const;
    const ALLOW_POOL = [0, 0.6, 1.5, Number.MAX_VALUE] as const;
    const MAX_LONG_POOL = [0, 30, Number.MAX_VALUE] as const;
    const WEEKS_POOL = [0, 1, 30, 1_000_000_000, Number.MAX_SAFE_INTEGER] as const;

    const seen = {
      successes: 0,
      finiteInvariantThrow: 0,
      unexpectedThrow: 0,
    };
    const guardThrows = {
      maxWeeklyIncreasePct: 0,
      avgWeeklyKm4w: 0,
      longRunStepKm: 0,
    };
    const failures: string[] = [];

    for (let caseIndex = 0; caseIndex < 10_000; caseIndex += 1) {
      const peakLongRunKm = pick(next, PEAK_POOL);
      const drawnWeeklyKm = pick(next, PEAK_POOL);
      // A long run can never be longer than the week (REQ-F06-8); raise the week instead so
      // only the DR-46 guards (a)-(c) and the finite-result invariant can decide the case.
      const peakWeeklyKm = drawnWeeklyKm < peakLongRunKm ? peakLongRunKm : drawnWeeklyKm;
      const longestRecentRunKm = next() < 0.7 ? peakLongRunKm * (next() * 0.9) : peakLongRunKm;

      const caseProfile: VolumeReadinessProfile = {
        avgWeeklyKm4w: pick(next, AVG_POOL),
        longestRecentRunKm,
      };
      const caseConstraints: VolumeReadinessConstraints = {
        maxWeeklyIncreasePct: pick(next, PCT_POOL),
        allowLongRunShareAbove: pick(next, ALLOW_POOL),
        maxLongRunKm: pick(next, MAX_LONG_POOL),
        peakWeeklyKm,
        peakLongRunKm,
        longRunStepKm: pick(next, STEP_POOL),
      };
      const weeksAvailable = pick(next, WEEKS_POOL);

      let result: VolumeReadiness | null = null;
      let error: unknown = null;
      try {
        result = volumeReadiness(caseProfile, caseConstraints, weeksAvailable);
      } catch (caught) {
        error = caught;
      }

      if (error !== null || result === null) {
        if (!(error instanceof RangeError)) {
          failures.push(`case ${caseIndex}: threw ${String(error)} instead of RangeError`);
        } else {
          const message = error.message;
          const guard = (['maxWeeklyIncreasePct', 'avgWeeklyKm4w', 'longRunStepKm'] as const).find(
            (argument) => message.includes(argument),
          );

          if (guard !== undefined) {
            const offendingValue =
              guard === 'maxWeeklyIncreasePct'
                ? caseConstraints.maxWeeklyIncreasePct
                : guard === 'avgWeeklyKm4w'
                  ? caseProfile.avgWeeklyKm4w
                  : caseConstraints.longRunStepKm;
            guardThrows[guard] += 1;
            if (!message.includes(String(offendingValue))) {
              failures.push(
                `case ${caseIndex}: ${guard} message does not echo ${String(offendingValue)}: ${message}`,
              );
            }
          } else if (
            message.includes('weeksNeededVolume') ||
            message.includes('weeksNeededLongRun')
          ) {
            seen.finiteInvariantThrow += 1;
          } else {
            seen.unexpectedThrow += 1;
            failures.push(`case ${caseIndex}: unexpected RangeError message: ${message}`);
          }
        }
        if (failures.length >= 10) {
          break;
        }
        continue;
      }

      seen.successes += 1;
      failures.push(...resultViolations(result, `case ${caseIndex}`));
      if (failures.length >= 10) {
        break;
      }
    }

    expect(failures).toEqual([]);

    // Anti-vacuity: both outcomes were actually exercised, including each DR-46 guard.
    expect(seen.successes).toBeGreaterThan(0);
    expect(guardThrows.maxWeeklyIncreasePct).toBeGreaterThan(0);
    expect(guardThrows.avgWeeklyKm4w).toBeGreaterThan(0);
    expect(guardThrows.longRunStepKm).toBeGreaterThan(0);
    expect(seen.unexpectedThrow).toBe(0);
  }, 120_000);
});
