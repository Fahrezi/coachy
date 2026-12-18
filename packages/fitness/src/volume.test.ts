import { describe, expect, it } from 'vitest';

import * as barrel from './index';
import {
  volumeReadiness,
  type VolumeReadiness,
  type VolumeReadinessConstraints,
  type VolumeReadinessProfile,
} from './volume';

/** Appendix A owner profile: 20 km average over 4 weeks, 12 km longest recent run. */
const OWNER_PROFILE: VolumeReadinessProfile = {
  avgWeeklyKm4w: 20,
  longestRecentRunKm: 12,
};

/** §4.1 template values resolved for the owner (long 30 + quality 14 = 44 km peak week). */
const OWNER_CONSTRAINTS: VolumeReadinessConstraints = {
  maxWeeklyIncreasePct: 10,
  allowLongRunShareAbove: 0.6,
  maxLongRunKm: 30,
  peakWeeklyKm: 44,
  peakLongRunKm: 30,
  longRunStepKm: 1,
};

/** The eleven contracted result keys, in contract order (REQ-F06-1 / Interface Contract). */
const RESULT_KEYS = [
  'ready',
  'volumeReady',
  'longRunReady',
  'weeksNeededVolume',
  'weeksNeededLongRun',
  'volumeMissingWeeks',
  'longRunMissingWeeks',
  'missingWeeks',
  'peakLongRunShare',
  'longRunShareExceedsLimit',
  'longRunRampAllowed',
];

/** Calls `run` and returns the `RangeError` it threw; fails loudly otherwise. */
function rangeErrorFrom(run: () => unknown): RangeError {
  try {
    run();
  } catch (error) {
    if (error instanceof RangeError) {
      return error;
    }
    throw error;
  }
  throw new Error('Expected a RangeError, but the call returned normally');
}

/** A call with the owner profile/constraints overridden as named. */
function ownerCall(
  overrides: {
    profile?: Partial<VolumeReadinessProfile>;
    constraints?: Partial<VolumeReadinessConstraints>;
    weeksAvailable?: number;
  } = {},
): VolumeReadiness {
  return volumeReadiness(
    { ...OWNER_PROFILE, ...overrides.profile },
    { ...OWNER_CONSTRAINTS, ...overrides.constraints },
    overrides.weeksAvailable ?? 30,
  );
}

/** Asserts a successful result has no NaN/Infinity and only non-negative whole weeks. */
function expectValidResult(result: VolumeReadiness): void {
  for (const value of [
    result.weeksNeededVolume,
    result.weeksNeededLongRun,
    result.volumeMissingWeeks,
    result.longRunMissingWeeks,
    result.missingWeeks,
    result.peakLongRunShare,
  ]) {
    expect(Number.isFinite(value)).toBe(true);
    expect(value).toBeGreaterThanOrEqual(0);
  }

  expect(Number.isInteger(result.weeksNeededVolume)).toBe(true);
  expect(Number.isInteger(result.weeksNeededLongRun)).toBe(true);
  expect(Number.isInteger(result.volumeMissingWeeks)).toBe(true);
  expect(Number.isInteger(result.longRunMissingWeeks)).toBe(true);
  expect(Number.isInteger(result.missingWeeks)).toBe(true);

  expect(typeof result.ready).toBe('boolean');
  expect(typeof result.volumeReady).toBe('boolean');
  expect(typeof result.longRunReady).toBe('boolean');
  expect(typeof result.longRunShareExceedsLimit).toBe('boolean');
  expect(typeof result.longRunRampAllowed).toBe('boolean');

  expect(result.missingWeeks).toBe(Math.max(result.volumeMissingWeeks, result.longRunMissingWeeks));
  expect(result.longRunRampAllowed).toBe(result.longRunShareExceedsLimit);
  expect(result.ready).toBe(result.volumeReady && result.longRunReady);
}

/** The volume ramp only: the long run is already at its target. */
function volumeWeeks(avgWeeklyKm4w: number, peakWeeklyKm: number, pct: number): number {
  return volumeReadiness(
    { avgWeeklyKm4w, longestRecentRunKm: 1 },
    {
      maxWeeklyIncreasePct: pct,
      allowLongRunShareAbove: 0.6,
      maxLongRunKm: 30,
      peakWeeklyKm,
      peakLongRunKm: 1,
      longRunStepKm: 1,
    },
    0,
  ).weeksNeededVolume;
}

/** The long-run ramp only: the weekly volume is already at its target. */
function longRunWeeks(peakLongRunKm: number, longestRecentRunKm: number, step: number): number {
  return volumeReadiness(
    { avgWeeklyKm4w: 100, longestRecentRunKm },
    {
      maxWeeklyIncreasePct: 10,
      allowLongRunShareAbove: 0.6,
      maxLongRunKm: 30,
      peakWeeklyKm: 100,
      peakLongRunKm,
      longRunStepKm: step,
    },
    0,
  ).weeksNeededLongRun;
}

describe('volumeReadiness — owner scenario (AC-F06-1)', () => {
  it('reports the exact readiness at 30 weeks with the long-run share flagged, not applied', () => {
    const result = volumeReadiness(OWNER_PROFILE, OWNER_CONSTRAINTS, 30);

    expect(result).toEqual({
      ready: true,
      volumeReady: true,
      longRunReady: true,
      weeksNeededVolume: 9,
      weeksNeededLongRun: 18,
      volumeMissingWeeks: 0,
      longRunMissingWeeks: 0,
      missingWeeks: 0,
      peakLongRunShare: 0.682,
      longRunShareExceedsLimit: true,
      longRunRampAllowed: true,
    });
    expect(result.peakLongRunShare).toBe(0.682);
    expectValidResult(result);
  });

  it('returns exactly the eleven contracted keys in order', () => {
    const result = volumeReadiness(OWNER_PROFILE, OWNER_CONSTRAINTS, 30);

    expect(Object.keys(result)).toEqual(RESULT_KEYS);
  });

  it('a comfortable case (high current volume, short long run) is ready with weeks to spare', () => {
    const result = volumeReadiness(
      { avgWeeklyKm4w: 60, longestRecentRunKm: 25 },
      {
        maxWeeklyIncreasePct: 10,
        allowLongRunShareAbove: 0.6,
        maxLongRunKm: 30,
        peakWeeklyKm: 50,
        peakLongRunKm: 30,
        longRunStepKm: 1,
      },
      10,
    );

    expect(result.weeksNeededVolume).toBe(0);
    expect(result.weeksNeededLongRun).toBe(5);
    expect(result.volumeReady).toBe(true);
    expect(result.longRunReady).toBe(true);
    expect(result.ready).toBe(true);
    expect(result.missingWeeks).toBe(0);
    expect(result.peakLongRunShare).toBe(0.6);
    expect(result.longRunShareExceedsLimit).toBe(false);
    expect(result.longRunRampAllowed).toBe(false);
    expectValidResult(result);
  });
});

describe('volumeReadiness — the +10 % rule bites (AC-F06-2)', () => {
  it('at 8 weeks the volume is 1 week short and the long run 10 weeks short', () => {
    const result = volumeReadiness(OWNER_PROFILE, OWNER_CONSTRAINTS, 8);

    expect(result.weeksNeededVolume).toBe(9);
    expect(result.weeksNeededLongRun).toBe(18);
    expect(result.volumeReady).toBe(false);
    expect(result.longRunReady).toBe(false);
    expect(result.volumeMissingWeeks).toBe(1);
    expect(result.longRunMissingWeeks).toBe(10);
    expect(result.missingWeeks).toBe(10);
    expect(result.ready).toBe(false);
    expect(result.longRunShareExceedsLimit).toBe(true);
    expect(result.longRunRampAllowed).toBe(true);
    expectValidResult(result);
  });

  it('is unchanged by longRunRampAllowed: a template flag never relaxes the +10 % rule', () => {
    const flagged = ownerCall({ weeksAvailable: 8 });
    const unflagged = ownerCall({
      weeksAvailable: 8,
      constraints: { allowLongRunShareAbove: 0.7 },
    });

    expect(flagged.longRunShareExceedsLimit).toBe(true);
    expect(flagged.longRunRampAllowed).toBe(true);
    expect(unflagged.longRunShareExceedsLimit).toBe(false);
    expect(unflagged.longRunRampAllowed).toBe(false);

    expect(flagged.volumeReady).toBe(false);
    expect(flagged.longRunReady).toBe(false);
    expect(flagged.ready).toBe(false);
    expect(flagged.weeksNeededVolume).toBe(unflagged.weeksNeededVolume);
    expect(flagged.weeksNeededLongRun).toBe(unflagged.weeksNeededLongRun);
    expect(flagged.volumeMissingWeeks).toBe(unflagged.volumeMissingWeeks);
    expect(flagged.longRunMissingWeeks).toBe(unflagged.longRunMissingWeeks);
    expect(flagged.missingWeeks).toBe(unflagged.missingWeeks);

    const longFlagged = ownerCall({ weeksAvailable: 18 });
    const longUnflagged = ownerCall({
      weeksAvailable: 18,
      constraints: { allowLongRunShareAbove: 0.7 },
    });
    expect(longFlagged.ready).toBe(true);
    expect(longUnflagged.ready).toBe(true);
  });

  it('at 18 weeks exactly the long run fits and the whole plan is ready', () => {
    const result = volumeReadiness(OWNER_PROFILE, OWNER_CONSTRAINTS, 18);

    expect(result.weeksNeededVolume).toBe(9);
    expect(result.weeksNeededLongRun).toBe(18);
    expect(result.volumeReady).toBe(true);
    expect(result.longRunReady).toBe(true);
    expect(result.ready).toBe(true);
    expect(result.missingWeeks).toBe(0);
    expectValidResult(result);
  });

  it('at 9 weeks only the volume fits: the long run is 9 weeks short', () => {
    const result = volumeReadiness(OWNER_PROFILE, OWNER_CONSTRAINTS, 9);

    expect(result.volumeReady).toBe(true);
    expect(result.longRunReady).toBe(false);
    expect(result.volumeMissingWeeks).toBe(0);
    expect(result.longRunMissingWeeks).toBe(9);
    expect(result.missingWeeks).toBe(9);
    expect(result.ready).toBe(false);
    expectValidResult(result);
  });
});

describe('volumeReadiness — boundaries (AC-F06-3)', () => {
  it('a peak week equal to the current week needs 0 volume weeks', () => {
    const result = volumeReadiness(
      { avgWeeklyKm4w: 20, longestRecentRunKm: 15 },
      {
        maxWeeklyIncreasePct: 10,
        allowLongRunShareAbove: 0.6,
        maxLongRunKm: 30,
        peakWeeklyKm: 20,
        peakLongRunKm: 15,
        longRunStepKm: 1,
      },
      0,
    );

    expect(result.weeksNeededVolume).toBe(0);
    expect(result.weeksNeededLongRun).toBe(0);
    expect(result.volumeReady).toBe(true);
    expect(result.longRunReady).toBe(true);
    expect(result.ready).toBe(true);
    expect(result.missingWeeks).toBe(0);
    expectValidResult(result);
  });

  it('a peak long run equal to the longest recent run needs 0 long-run weeks', () => {
    const result = volumeReadiness(
      { avgWeeklyKm4w: 20, longestRecentRunKm: 10 },
      {
        maxWeeklyIncreasePct: 10,
        allowLongRunShareAbove: 0.6,
        maxLongRunKm: 30,
        peakWeeklyKm: 25,
        peakLongRunKm: 10,
        longRunStepKm: 1,
      },
      1,
    );

    expect(result.weeksNeededVolume).toBe(3);
    expect(result.weeksNeededLongRun).toBe(0);
    expect(result.longRunReady).toBe(true);
    expect(result.volumeReady).toBe(false);
    expect(result.volumeMissingWeeks).toBe(2);
    expect(result.missingWeeks).toBe(2);
    expectValidResult(result);
  });

  it('weeksAvailable exactly equal to the volume need is ready; one week less misses 1', () => {
    const exact = ownerCall({
      profile: { longestRecentRunKm: 10 },
      constraints: { peakLongRunKm: 10 },
      weeksAvailable: 9,
    });
    const short = ownerCall({
      profile: { longestRecentRunKm: 10 },
      constraints: { peakLongRunKm: 10 },
      weeksAvailable: 8,
    });

    expect(exact.weeksNeededVolume).toBe(9);
    expect(exact.weeksNeededLongRun).toBe(0);
    expect(exact.volumeReady).toBe(true);
    expect(exact.ready).toBe(true);
    expect(exact.missingWeeks).toBe(0);

    expect(short.volumeReady).toBe(false);
    expect(short.volumeMissingWeeks).toBe(1);
    expect(short.missingWeeks).toBe(1);
    expect(short.ready).toBe(false);
    expectValidResult(exact);
    expectValidResult(short);
  });

  it('weeksAvailable exactly equal to the long-run need is ready; one week less misses 1', () => {
    const constraints: VolumeReadinessConstraints = {
      ...OWNER_CONSTRAINTS,
      peakWeeklyKm: 44,
    };
    const profile: VolumeReadinessProfile = { avgWeeklyKm4w: 50, longestRecentRunKm: 12 };
    const exact = volumeReadiness(profile, constraints, 18);
    const short = volumeReadiness(profile, constraints, 17);

    expect(exact.weeksNeededVolume).toBe(0);
    expect(exact.weeksNeededLongRun).toBe(18);
    expect(exact.longRunReady).toBe(true);
    expect(exact.ready).toBe(true);
    expect(exact.missingWeeks).toBe(0);

    expect(short.longRunReady).toBe(false);
    expect(short.longRunMissingWeeks).toBe(1);
    expect(short.ready).toBe(false);
    expect(short.missingWeeks).toBe(1);
    expectValidResult(exact);
    expectValidResult(short);
  });

  it('weeksAvailable 0 is ready only when both needs are 0', () => {
    const flat = volumeReadiness(
      { avgWeeklyKm4w: 20, longestRecentRunKm: 20 },
      {
        maxWeeklyIncreasePct: 10,
        allowLongRunShareAbove: 0.6,
        maxLongRunKm: 30,
        peakWeeklyKm: 20,
        peakLongRunKm: 20,
        longRunStepKm: 1,
      },
      0,
    );
    const rising = volumeReadiness(OWNER_PROFILE, OWNER_CONSTRAINTS, 0);

    expect(flat.ready).toBe(true);
    expect(flat.missingWeeks).toBe(0);

    expect(rising.ready).toBe(false);
    expect(rising.volumeReady).toBe(false);
    expect(rising.longRunReady).toBe(false);
    expect(rising.volumeMissingWeeks).toBe(9);
    expect(rising.longRunMissingWeeks).toBe(18);
    expect(rising.missingWeeks).toBe(18);
    expectValidResult(flat);
    expectValidResult(rising);
  });
});

describe('volumeReadiness — formula table (AC-F06-4)', () => {
  const volumeCases: ReadonlyArray<readonly [number, number, number, number]> = [
    [20, 40, 10, 8],
    [20, 40, 20, 4],
    [20, 25, 10, 3],
    [50, 60, 10, 2],
  ];

  it.each(volumeCases)(
    'volume %s → %s km at %s %% takes %s weeks',
    (avgWeeklyKm4w, peakWeeklyKm, pct, expectedWeeks) => {
      expect(volumeWeeks(avgWeeklyKm4w, peakWeeklyKm, pct)).toBe(expectedWeeks);
    },
  );

  const longRunCases: ReadonlyArray<readonly [number, number, number, number]> = [
    [30, 12, 1, 18],
    [30, 12, 2, 9],
    [30, 12, 0.5, 36],
    [30, 12, 5, 4],
  ];

  it.each(longRunCases)(
    'long run 12 → %s km at a %s km/week step from %s km takes %s weeks',
    (peakLongRunKm, longestRecentRunKm, step, expectedWeeks) => {
      expect(longRunWeeks(peakLongRunKm, longestRecentRunKm, step)).toBe(expectedWeeks);
    },
  );
});

describe('volumeReadiness — share edges (AC-F06-5)', () => {
  /** A flat-volume call with the given peak long run and allowance. */
  function shareCall(
    peakWeeklyKm: number,
    peakLongRunKm: number,
    allowLongRunShareAbove: number,
  ): VolumeReadiness {
    return volumeReadiness(
      { avgWeeklyKm4w: peakWeeklyKm, longestRecentRunKm: peakLongRunKm },
      {
        maxWeeklyIncreasePct: 10,
        allowLongRunShareAbove,
        maxLongRunKm: 30,
        peakWeeklyKm,
        peakLongRunKm,
        longRunStepKm: 1,
      },
      0,
    );
  }

  it('a share exactly equal to the allowance is not flagged (strict >)', () => {
    const result = shareCall(50, 30, 0.6);

    expect(result.peakLongRunShare).toBe(0.6);
    expect(result.longRunShareExceedsLimit).toBe(false);
    expect(result.longRunRampAllowed).toBe(false);
  });

  it('a share of 0.601 exceeds a 0.6 allowance', () => {
    const result = shareCall(1000, 601, 0.6);

    expect(result.peakLongRunShare).toBe(0.601);
    expect(result.longRunShareExceedsLimit).toBe(true);
    expect(result.longRunRampAllowed).toBe(true);
  });

  it('a long run as long as the whole week (share 1) exceeds the allowance', () => {
    const result = shareCall(30, 30, 0.6);

    expect(result.peakLongRunShare).toBe(1);
    expect(result.longRunShareExceedsLimit).toBe(true);
    expect(result.longRunRampAllowed).toBe(true);
  });

  it('rounds the share half-up to three decimals before comparing with the allowance', () => {
    expect(shareCall(1000, 301, 0.6).peakLongRunShare).toBe(0.301);
    expect(shareCall(1000, 301, 0.3005).longRunShareExceedsLimit).toBe(true);
    // 30.02 / 50 = 0.6004 rounds to 0.600, which is not above a 0.6 allowance.
    const roundedDown = shareCall(50, 30.02, 0.6);
    expect(roundedDown.peakLongRunShare).toBe(0.6);
    expect(roundedDown.longRunShareExceedsLimit).toBe(false);
    // 30.03 / 50 = 0.6006 rounds to 0.601, which is above a 0.6 allowance.
    const roundedUp = shareCall(50, 30.03, 0.6);
    expect(roundedUp.peakLongRunShare).toBe(0.601);
    expect(roundedUp.longRunShareExceedsLimit).toBe(true);
    // 1 / 3 = 0.3333… rounds to 0.333; 2 / 3 = 0.6666… rounds to 0.667.
    expect(shareCall(3, 1, 0.6).peakLongRunShare).toBe(0.333);
    expect(shareCall(3, 2, 0.6).peakLongRunShare).toBe(0.667);
  });

  it('rejects a peak long run longer than the peak week', () => {
    const error = rangeErrorFrom(() => ownerCall({ constraints: { peakLongRunKm: 45 } }));

    expect(error).toBeInstanceOf(RangeError);
    expect(error.message).toContain('peakLongRunKm');
    expect(error.message).toContain('45');
    expect(error.message).toContain('peakWeeklyKm');
    expect(error.message).toContain('44');
  });
});

describe('volumeReadiness — invalid input guards (AC-F06-6, REQ-F06-8)', () => {
  const nonFiniteValues: ReadonlyArray<readonly [number, string]> = [
    [Number.NaN, 'NaN'],
    [Number.POSITIVE_INFINITY, 'Infinity'],
    [Number.NEGATIVE_INFINITY, '-Infinity'],
  ];

  const peakWeeklyCases: ReadonlyArray<readonly [number, string]> = [
    [0, '0'],
    [-1, '-1'],
    ...nonFiniteValues,
  ];

  it.each(peakWeeklyCases)(
    'rejects peakWeeklyKm %s with RangeError naming peakWeeklyKm and the value',
    (bad, valueText) => {
      const error = rangeErrorFrom(() =>
        volumeReadiness(OWNER_PROFILE, { ...OWNER_CONSTRAINTS, peakWeeklyKm: bad }, 30),
      );

      expect(error).toBeInstanceOf(RangeError);
      expect(error.message).toContain('peakWeeklyKm');
      expect(error.message).toContain(valueText);
    },
  );

  const peakLongRunCases: ReadonlyArray<readonly [number, string]> = [
    [0, '0'],
    [-1, '-1'],
    ...nonFiniteValues,
  ];

  it.each(peakLongRunCases)(
    'rejects peakLongRunKm %s with RangeError naming peakLongRunKm and the value',
    (bad, valueText) => {
      const error = rangeErrorFrom(() =>
        volumeReadiness(OWNER_PROFILE, { ...OWNER_CONSTRAINTS, peakLongRunKm: bad }, 30),
      );

      expect(error).toBeInstanceOf(RangeError);
      expect(error.message).toContain('peakLongRunKm');
      expect(error.message).toContain(valueText);
    },
  );

  const negativeOrNonFiniteCases: ReadonlyArray<readonly [number, string]> = [
    [-1, '-1'],
    [-0.01, '-0.01'],
    ...nonFiniteValues,
  ];

  it.each(negativeOrNonFiniteCases)(
    'rejects avgWeeklyKm4w %s with RangeError naming avgWeeklyKm4w and the value',
    (bad, valueText) => {
      const error = rangeErrorFrom(() =>
        volumeReadiness({ ...OWNER_PROFILE, avgWeeklyKm4w: bad }, OWNER_CONSTRAINTS, 30),
      );

      expect(error).toBeInstanceOf(RangeError);
      expect(error.message).toContain('avgWeeklyKm4w');
      expect(error.message).toContain(valueText);
    },
  );

  it.each(negativeOrNonFiniteCases)(
    'rejects longestRecentRunKm %s with RangeError naming longestRecentRunKm and the value',
    (bad, valueText) => {
      const error = rangeErrorFrom(() =>
        volumeReadiness({ ...OWNER_PROFILE, longestRecentRunKm: bad }, OWNER_CONSTRAINTS, 30),
      );

      expect(error).toBeInstanceOf(RangeError);
      expect(error.message).toContain('longestRecentRunKm');
      expect(error.message).toContain(valueText);
    },
  );

  it.each(negativeOrNonFiniteCases)(
    'rejects maxLongRunKm %s with RangeError naming maxLongRunKm and the value',
    (bad, valueText) => {
      const error = rangeErrorFrom(() =>
        volumeReadiness(OWNER_PROFILE, { ...OWNER_CONSTRAINTS, maxLongRunKm: bad }, 30),
      );

      expect(error).toBeInstanceOf(RangeError);
      expect(error.message).toContain('maxLongRunKm');
      expect(error.message).toContain(valueText);
    },
  );

  it.each(negativeOrNonFiniteCases)(
    'rejects allowLongRunShareAbove %s with RangeError naming allowLongRunShareAbove and the value',
    (bad, valueText) => {
      const error = rangeErrorFrom(() =>
        volumeReadiness(OWNER_PROFILE, { ...OWNER_CONSTRAINTS, allowLongRunShareAbove: bad }, 30),
      );

      expect(error).toBeInstanceOf(RangeError);
      expect(error.message).toContain('allowLongRunShareAbove');
      expect(error.message).toContain(valueText);
    },
  );

  it('rejects avgWeeklyKm4w 0 with a rising target instead of returning infinite weeks', () => {
    const error = rangeErrorFrom(() =>
      volumeReadiness({ ...OWNER_PROFILE, avgWeeklyKm4w: 0 }, OWNER_CONSTRAINTS, 30),
    );

    expect(error).toBeInstanceOf(RangeError);
    expect(error.message).toContain('avgWeeklyKm4w');
    expect(error.message).toContain('0');
  });

  it.each<readonly [number, string]>([
    [0, '0'],
    [-5, '-5'],
    [Number.NaN, 'NaN'],
    [Number.POSITIVE_INFINITY, 'Infinity'],
  ])(
    'rejects maxWeeklyIncreasePct %s while the volume target rises (RangeError naming it)',
    (bad, valueText) => {
      const error = rangeErrorFrom(() =>
        volumeReadiness(OWNER_PROFILE, { ...OWNER_CONSTRAINTS, maxWeeklyIncreasePct: bad }, 30),
      );

      expect(error).toBeInstanceOf(RangeError);
      expect(error.message).toContain('maxWeeklyIncreasePct');
      expect(error.message).toContain(valueText);
    },
  );

  it.each<readonly [number, string]>([
    [0, '0'],
    [-1, '-1'],
    [Number.NaN, 'NaN'],
    [Number.POSITIVE_INFINITY, 'Infinity'],
  ])(
    'rejects longRunStepKm %s while the long-run target rises (RangeError naming it)',
    (bad, valueText) => {
      const error = rangeErrorFrom(() =>
        volumeReadiness(OWNER_PROFILE, { ...OWNER_CONSTRAINTS, longRunStepKm: bad }, 30),
      );

      expect(error).toBeInstanceOf(RangeError);
      expect(error.message).toContain('longRunStepKm');
      expect(error.message).toContain(valueText);
    },
  );

  it('accepts maxWeeklyIncreasePct 0 when the volume target does not rise', () => {
    const result = volumeReadiness(
      { avgWeeklyKm4w: 30, longestRecentRunKm: 12 },
      { ...OWNER_CONSTRAINTS, peakWeeklyKm: 30, maxWeeklyIncreasePct: 0 },
      30,
    );

    expect(result.weeksNeededVolume).toBe(0);
    expect(result.volumeReady).toBe(true);
    expectValidResult(result);
  });

  it('accepts longRunStepKm 0 when the long-run target does not rise', () => {
    const result = volumeReadiness(
      { avgWeeklyKm4w: 20, longestRecentRunKm: 30 },
      { ...OWNER_CONSTRAINTS, peakLongRunKm: 30, longRunStepKm: 0 },
      30,
    );

    expect(result.weeksNeededLongRun).toBe(0);
    expect(result.longRunReady).toBe(true);
    expectValidResult(result);
  });

  const weeksAvailableCases: ReadonlyArray<readonly [number, string]> = [
    [-1, '-1'],
    [-0.5, '-0.5'],
    [1.5, '1.5'],
    [Number.NaN, 'NaN'],
    [Number.POSITIVE_INFINITY, 'Infinity'],
  ];

  it.each(weeksAvailableCases)(
    'rejects weeksAvailable %s with RangeError naming weeksAvailable and the value',
    (bad, valueText) => {
      const error = rangeErrorFrom(() => volumeReadiness(OWNER_PROFILE, OWNER_CONSTRAINTS, bad));

      expect(error).toBeInstanceOf(RangeError);
      expect(error.message).toContain('weeksAvailable');
      expect(error.message).toContain(valueText);
    },
  );

  it('rejects non-number casts with RangeError naming the argument', () => {
    const weeksError = rangeErrorFrom(() =>
      volumeReadiness(OWNER_PROFILE, OWNER_CONSTRAINTS, '30' as unknown as number),
    );
    expect(weeksError.message).toContain('weeksAvailable');
    expect(weeksError.message).toContain('30');

    const avgError = rangeErrorFrom(() =>
      volumeReadiness(
        { ...OWNER_PROFILE, avgWeeklyKm4w: null as unknown as number },
        OWNER_CONSTRAINTS,
        30,
      ),
    );
    expect(avgError.message).toContain('avgWeeklyKm4w');
    expect(avgError.message).toContain('null');
  });

  it('never returns NaN, Infinity or a negative week count on valid inputs', () => {
    const grid: ReadonlyArray<
      readonly [VolumeReadinessProfile, VolumeReadinessConstraints, number]
    > = [
      [OWNER_PROFILE, OWNER_CONSTRAINTS, 30],
      [OWNER_PROFILE, OWNER_CONSTRAINTS, 8],
      [OWNER_PROFILE, OWNER_CONSTRAINTS, 18],
      [OWNER_PROFILE, OWNER_CONSTRAINTS, 0],
      [
        { avgWeeklyKm4w: 60, longestRecentRunKm: 25 },
        { ...OWNER_CONSTRAINTS, peakWeeklyKm: 50 },
        10,
      ],
      [OWNER_PROFILE, { ...OWNER_CONSTRAINTS, longRunStepKm: 0.5 }, 36],
      [OWNER_PROFILE, { ...OWNER_CONSTRAINTS, longRunStepKm: 5 }, 4],
    ];

    for (const [profile, constraints, weeks] of grid) {
      expectValidResult(volumeReadiness(profile, constraints, weeks));
    }
  });
});

describe('volumeReadiness — fail-closed non-finite ramp guards (D-03-F06-1, DR-46)', () => {
  it.each<readonly [number, string]>([
    [1e-15, '1e-15'],
    [Number.MIN_VALUE, '5e-324'],
  ])(
    'rejects maxWeeklyIncreasePct %s when the compounded growth factor collapses to 1',
    (bad, valueText) => {
      const error = rangeErrorFrom(() =>
        volumeReadiness(OWNER_PROFILE, { ...OWNER_CONSTRAINTS, maxWeeklyIncreasePct: bad }, 30),
      );

      expect(error).toBeInstanceOf(RangeError);
      expect(error.message).toContain('maxWeeklyIncreasePct');
      expect(error.message).toContain(valueText);
    },
  );

  it('still succeeds for maxWeeklyIncreasePct 1e-13, where the growth factor is above 1', () => {
    // 1e-13 / 100 = 1e-15, and 1 + 1e-15 is strictly greater than 1 in doubles.
    const result = ownerCall({ constraints: { maxWeeklyIncreasePct: 1e-13 } });

    expect(Number.isFinite(result.weeksNeededVolume)).toBe(true);
    expect(Number.isInteger(result.weeksNeededVolume)).toBe(true);
    expect(result.weeksNeededVolume).toBeGreaterThan(0);
    expectValidResult(result);
  });

  it('rejects avgWeeklyKm4w Number.MIN_VALUE when the volume ratio overflows to Infinity', () => {
    const error = rangeErrorFrom(() =>
      volumeReadiness({ ...OWNER_PROFILE, avgWeeklyKm4w: Number.MIN_VALUE }, OWNER_CONSTRAINTS, 30),
    );

    expect(error).toBeInstanceOf(RangeError);
    expect(error.message).toContain('avgWeeklyKm4w');
    expect(error.message).toContain('5e-324');
  });

  it('still succeeds for the finite-but-huge 1e-9 → 1e9 pair (435 weeks within 1e9 available)', () => {
    const result = volumeReadiness(
      { avgWeeklyKm4w: 1e-9, longestRecentRunKm: 30 },
      { ...OWNER_CONSTRAINTS, peakWeeklyKm: 1e9, peakLongRunKm: 30 },
      1e9,
    );

    expect(result.weeksNeededVolume).toBe(435);
    expect(result.weeksNeededLongRun).toBe(0);
    expect(result.volumeReady).toBe(true);
    expect(result.longRunReady).toBe(true);
    expect(result.ready).toBe(true);
    expect(result.missingWeeks).toBe(0);
    expectValidResult(result);
  });

  it('rejects longRunStepKm Number.MIN_VALUE when the long-run quotient overflows', () => {
    const error = rangeErrorFrom(() =>
      volumeReadiness(OWNER_PROFILE, { ...OWNER_CONSTRAINTS, longRunStepKm: Number.MIN_VALUE }, 30),
    );

    expect(error).toBeInstanceOf(RangeError);
    expect(error.message).toContain('longRunStepKm');
    expect(error.message).toContain('5e-324');
  });

  it('still succeeds for a tiny but finite long-run step (1e-9 km per week)', () => {
    const result = ownerCall({ constraints: { longRunStepKm: 1e-9 } });

    expect(Number.isFinite(result.weeksNeededLongRun)).toBe(true);
    expect(Number.isInteger(result.weeksNeededLongRun)).toBe(true);
    expect(result.weeksNeededLongRun).toBeGreaterThan(1e9);
    expectValidResult(result);
  });

  it('still accepts maxWeeklyIncreasePct 1e-15 and -5 while the volume target is flat', () => {
    for (const maxWeeklyIncreasePct of [1e-15, -5]) {
      const result = volumeReadiness(
        { avgWeeklyKm4w: 30, longestRecentRunKm: 12 },
        { ...OWNER_CONSTRAINTS, peakWeeklyKm: 30, maxWeeklyIncreasePct },
        30,
      );

      expect(result.weeksNeededVolume).toBe(0);
      expect(result.volumeReady).toBe(true);
      expectValidResult(result);
    }
  });

  it('still accepts longRunStepKm Number.MIN_VALUE and -1 while the long-run target is flat', () => {
    for (const longRunStepKm of [Number.MIN_VALUE, -1]) {
      const result = volumeReadiness(
        { avgWeeklyKm4w: 20, longestRecentRunKm: 30 },
        { ...OWNER_CONSTRAINTS, peakLongRunKm: 30, longRunStepKm },
        30,
      );

      expect(result.weeksNeededLongRun).toBe(0);
      expect(result.longRunReady).toBe(true);
      expectValidResult(result);
    }
  });
});

describe('volumeReadiness — determinism, purity and immutability (AC-F06-7)', () => {
  it('returns identical values in fresh objects for identical inputs', () => {
    const first = volumeReadiness(OWNER_PROFILE, OWNER_CONSTRAINTS, 30);
    const second = volumeReadiness(OWNER_PROFILE, OWNER_CONSTRAINTS, 30);

    expect(second).toEqual(first);
    expect(second).not.toBe(first);
    expect(second.peakLongRunShare).toBe(first.peakLongRunShare);
  });

  it('does not mutate deeply frozen input objects', () => {
    const profile: VolumeReadinessProfile = Object.freeze({ ...OWNER_PROFILE });
    const constraints: VolumeReadinessConstraints = Object.freeze({ ...OWNER_CONSTRAINTS });

    const result = volumeReadiness(profile, constraints, 30);

    expect(profile).toEqual(OWNER_PROFILE);
    expect(constraints).toEqual(OWNER_CONSTRAINTS);
    expect(result.ready).toBe(true);
  });

  it('carries no state between calls', () => {
    const baseline = volumeReadiness(OWNER_PROFILE, OWNER_CONSTRAINTS, 30);
    volumeReadiness(OWNER_PROFILE, OWNER_CONSTRAINTS, 1);
    volumeReadiness({ avgWeeklyKm4w: 5, longestRecentRunKm: 1 }, OWNER_CONSTRAINTS, 0);
    const repeated = volumeReadiness(OWNER_PROFILE, OWNER_CONSTRAINTS, 30);

    expect(repeated).toEqual(baseline);
  });

  it('handles a fractional step (0.5) and a large step (5) on both sides of the boundary', () => {
    const fractional = { ...OWNER_CONSTRAINTS, longRunStepKm: 0.5 };
    expect(volumeReadiness(OWNER_PROFILE, fractional, 36).longRunReady).toBe(true);
    const fractionalShort = volumeReadiness(OWNER_PROFILE, fractional, 35);
    expect(fractionalShort.longRunReady).toBe(false);
    expect(fractionalShort.longRunMissingWeeks).toBe(1);

    const large = { ...OWNER_CONSTRAINTS, longRunStepKm: 5 };
    const largeExact = volumeReadiness(OWNER_PROFILE, large, 4);
    expect(largeExact.weeksNeededLongRun).toBe(4);
    expect(largeExact.longRunReady).toBe(true);
    const largeShort = volumeReadiness(OWNER_PROFILE, large, 3);
    expect(largeShort.longRunReady).toBe(false);
    expect(largeShort.longRunMissingWeeks).toBe(1);
    expectValidResult(largeExact);
    expectValidResult(largeShort);
  });
});

describe('volumeReadiness — barrel re-export (REQ-F06-10)', () => {
  it('re-exports volumeReadiness by identity and serves the owner scenario through the barrel', () => {
    expect(barrel.volumeReadiness).toBe(volumeReadiness);

    const result = barrel.volumeReadiness(OWNER_PROFILE, OWNER_CONSTRAINTS, 30);

    expect(result.weeksNeededVolume).toBe(9);
    expect(result.weeksNeededLongRun).toBe(18);
    expect(result.ready).toBe(true);
    expect(result.longRunRampAllowed).toBe(true);
  });

  it('accepts a structural profile with extra fields (a real FitnessProfile fits without a cast)', () => {
    const fitnessProfile = {
      avgWeeklyKm4w: 20,
      longestRecentRunKm: 12,
      runsPerWeek: 2,
      longestRecentRunDate: '2026-11-01',
    };
    const profile: VolumeReadinessProfile = fitnessProfile;
    const constraints: VolumeReadinessConstraints = OWNER_CONSTRAINTS;
    const result: VolumeReadiness = volumeReadiness(profile, constraints, 30);

    expect(result.ready).toBe(true);
  });
});
