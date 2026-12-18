/**
 * F06 QA acceptance — AC-F06-3 boundaries and AC-F06-5 share edges.
 *
 * Every boundary is pinned on both sides: a peak week equal to (and below) the
 * current week needs 0 weeks; a long run equal to (and below) the current
 * longest needs 0 weeks; `weeksAvailable` equal to a need is ready and one week
 * less misses exactly 1 on that side; `weeksAvailable: 0` is ready only when
 * both needs are 0. The share comparison is strict (`>` on the rounded
 * 3-decimal share), so exactly at the allowance is not flagged.
 */
import { describe, expect, it } from 'vitest';

import { volumeReadiness } from '../../../packages/fitness/src/volume';
import { OWNER_CONSTRAINTS, OWNER_PROFILE, constraints, profile } from './f06-fixtures';

describe('AC-F06-3 — boundary: peak week equal to / below the current week', () => {
  it('peakWeeklyKm === avgWeeklyKm4w needs 0 volume weeks', () => {
    const result = volumeReadiness(
      profile({ avgWeeklyKm4w: 50, longestRecentRunKm: 12 }),
      constraints({ peakWeeklyKm: 50, peakLongRunKm: 30, longRunStepKm: 1 }),
      30,
    );

    expect(result.weeksNeededVolume).toBe(0);
    expect(result.volumeReady).toBe(true);
    expect(result.volumeMissingWeeks).toBe(0);
    expect(result.weeksNeededLongRun).toBe(18);
    expect(result.ready).toBe(true);
  });

  it('peakWeeklyKm < avgWeeklyKm4w also needs 0 volume weeks', () => {
    const result = volumeReadiness(
      profile({ avgWeeklyKm4w: 60, longestRecentRunKm: 12 }),
      constraints({ peakWeeklyKm: 50, peakLongRunKm: 30 }),
      30,
    );

    expect(result.weeksNeededVolume).toBe(0);
    expect(result.volumeReady).toBe(true);
  });
});

describe('AC-F06-3 — boundary: peak long run equal to / below the current longest', () => {
  it('peakLongRunKm === longestRecentRunKm needs 0 long-run weeks', () => {
    const result = volumeReadiness(
      profile({ avgWeeklyKm4w: 20, longestRecentRunKm: 30 }),
      constraints({ peakWeeklyKm: 44, peakLongRunKm: 30, longRunStepKm: 1 }),
      30,
    );

    expect(result.weeksNeededLongRun).toBe(0);
    expect(result.longRunReady).toBe(true);
    expect(result.longRunMissingWeeks).toBe(0);
    expect(result.weeksNeededVolume).toBe(9);
    expect(result.ready).toBe(true);
  });

  it('peakLongRunKm < longestRecentRunKm also needs 0 long-run weeks', () => {
    const result = volumeReadiness(
      profile({ avgWeeklyKm4w: 20, longestRecentRunKm: 34 }),
      constraints({ peakWeeklyKm: 44, peakLongRunKm: 30 }),
      30,
    );

    expect(result.weeksNeededLongRun).toBe(0);
    expect(result.longRunReady).toBe(true);
  });
});

describe('AC-F06-3 — boundary: weeksAvailable equal to each need, one less misses 1', () => {
  // Long run already at peak: only the volume side bites (needs exactly 9).
  const volumeOnlyProfile = profile({ avgWeeklyKm4w: 20, longestRecentRunKm: 30 });
  const volumeOnlyConstraints = constraints({
    peakWeeklyKm: 44,
    peakLongRunKm: 30,
    longRunStepKm: 1,
  });

  // Volume already at peak: only the long-run side bites (needs exactly 18).
  const longOnlyProfile = profile({ avgWeeklyKm4w: 44, longestRecentRunKm: 12 });
  const longOnlyConstraints = constraints({
    peakWeeklyKm: 44,
    peakLongRunKm: 30,
    longRunStepKm: 1,
  });

  it('weeksAvailable === weeksNeededVolume (9) is ready with nothing missing', () => {
    const result = volumeReadiness(volumeOnlyProfile, volumeOnlyConstraints, 9);

    expect(result.weeksNeededVolume).toBe(9);
    expect(result.weeksNeededLongRun).toBe(0);
    expect(result.volumeReady).toBe(true);
    expect(result.longRunReady).toBe(true);
    expect(result.volumeMissingWeeks).toBe(0);
    expect(result.missingWeeks).toBe(0);
    expect(result.ready).toBe(true);
  });

  it('weeksAvailable === weeksNeededVolume - 1 misses exactly 1 volume week', () => {
    const result = volumeReadiness(volumeOnlyProfile, volumeOnlyConstraints, 8);

    expect(result.volumeReady).toBe(false);
    expect(result.longRunReady).toBe(true);
    expect(result.volumeMissingWeeks).toBe(1);
    expect(result.longRunMissingWeeks).toBe(0);
    expect(result.missingWeeks).toBe(1);
    expect(result.ready).toBe(false);
  });

  it('weeksAvailable === weeksNeededLongRun (18) is ready with nothing missing', () => {
    const result = volumeReadiness(longOnlyProfile, longOnlyConstraints, 18);

    expect(result.weeksNeededVolume).toBe(0);
    expect(result.weeksNeededLongRun).toBe(18);
    expect(result.volumeReady).toBe(true);
    expect(result.longRunReady).toBe(true);
    expect(result.longRunMissingWeeks).toBe(0);
    expect(result.missingWeeks).toBe(0);
    expect(result.ready).toBe(true);
  });

  it('weeksAvailable === weeksNeededLongRun - 1 misses exactly 1 long-run week', () => {
    const result = volumeReadiness(longOnlyProfile, longOnlyConstraints, 17);

    expect(result.volumeReady).toBe(true);
    expect(result.longRunReady).toBe(false);
    expect(result.volumeMissingWeeks).toBe(0);
    expect(result.longRunMissingWeeks).toBe(1);
    expect(result.missingWeeks).toBe(1);
    expect(result.ready).toBe(false);
  });
});

describe('AC-F06-3 — boundary: weeksAvailable 0', () => {
  it('is ready only when both needs are 0', () => {
    const result = volumeReadiness(
      profile({ avgWeeklyKm4w: 44, longestRecentRunKm: 30 }),
      constraints({ peakWeeklyKm: 44, peakLongRunKm: 30, longRunStepKm: 1 }),
      0,
    );

    expect(result.weeksNeededVolume).toBe(0);
    expect(result.weeksNeededLongRun).toBe(0);
    expect(result.volumeReady).toBe(true);
    expect(result.longRunReady).toBe(true);
    expect(result.volumeMissingWeeks).toBe(0);
    expect(result.longRunMissingWeeks).toBe(0);
    expect(result.missingWeeks).toBe(0);
    expect(result.ready).toBe(true);
  });

  it('reports missingWeeks equal to the larger need when a side needs weeks', () => {
    const owner = volumeReadiness(OWNER_PROFILE, OWNER_CONSTRAINTS, 0);

    expect(owner.weeksNeededVolume).toBe(9);
    expect(owner.weeksNeededLongRun).toBe(18);
    expect(owner.volumeMissingWeeks).toBe(9);
    expect(owner.longRunMissingWeeks).toBe(18);
    expect(owner.missingWeeks).toBe(18);
    expect(owner.volumeReady).toBe(false);
    expect(owner.longRunReady).toBe(false);
    expect(owner.ready).toBe(false);

    const volumeOnly = volumeReadiness(
      profile({ avgWeeklyKm4w: 20, longestRecentRunKm: 30 }),
      constraints({ peakWeeklyKm: 44, peakLongRunKm: 30, longRunStepKm: 1 }),
      0,
    );

    expect(volumeOnly.volumeMissingWeeks).toBe(9);
    expect(volumeOnly.longRunMissingWeeks).toBe(0);
    expect(volumeOnly.missingWeeks).toBe(9);
    expect(volumeOnly.ready).toBe(false);
  });
});

describe('AC-F06-5 — share edges', () => {
  it('a share exactly equal to the allowance (30 / 50 with 0.6) is not flagged', () => {
    const result = volumeReadiness(
      profile({ avgWeeklyKm4w: 50, longestRecentRunKm: 30 }),
      constraints({ peakWeeklyKm: 50, peakLongRunKm: 30, allowLongRunShareAbove: 0.6 }),
      0,
    );

    expect(result.peakLongRunShare).toBe(0.6);
    expect(result.longRunShareExceedsLimit).toBe(false);
    expect(result.longRunRampAllowed).toBe(false);
  });

  it('a share of 0.601 exceeds 0.6 and is flagged', () => {
    const result = volumeReadiness(
      profile({ avgWeeklyKm4w: 1000, longestRecentRunKm: 601 }),
      constraints({
        peakWeeklyKm: 1000,
        peakLongRunKm: 601,
        allowLongRunShareAbove: 0.6,
        maxLongRunKm: 1000,
      }),
      60,
    );

    expect(result.peakLongRunShare).toBe(0.601);
    expect(result.longRunShareExceedsLimit).toBe(true);
    expect(result.longRunRampAllowed).toBe(true);
  });

  it('peakLongRunKm === peakWeeklyKm (share 1) exceeds the allowance', () => {
    const result = volumeReadiness(
      profile({ avgWeeklyKm4w: 30, longestRecentRunKm: 30 }),
      constraints({ peakWeeklyKm: 30, peakLongRunKm: 30, allowLongRunShareAbove: 0.6 }),
      0,
    );

    expect(result.peakLongRunShare).toBe(1);
    expect(result.longRunShareExceedsLimit).toBe(true);
    expect(result.longRunRampAllowed).toBe(true);
  });

  it('peakLongRunKm > peakWeeklyKm throws RangeError naming both fields', () => {
    expect(() =>
      volumeReadiness(
        profile({ avgWeeklyKm4w: 20, longestRecentRunKm: 12 }),
        constraints({ peakWeeklyKm: 44, peakLongRunKm: 45 }),
        30,
      ),
    ).toThrow(RangeError);

    try {
      volumeReadiness(
        profile({ avgWeeklyKm4w: 20, longestRecentRunKm: 12 }),
        constraints({ peakWeeklyKm: 44, peakLongRunKm: 45 }),
        30,
      );
    } catch (error) {
      const message = (error as RangeError).message;

      expect(message).toContain('peakLongRunKm');
      expect(message).toContain('peakWeeklyKm');
      expect(message).toContain('45');
      expect(message).toContain('44');
    }
  });

  it('rounds to 3 decimals before comparing (30.02 / 50 = 0.6004 -> 0.6, not flagged)', () => {
    const result = volumeReadiness(
      profile({ avgWeeklyKm4w: 50, longestRecentRunKm: 30 }),
      constraints({ peakWeeklyKm: 50, peakLongRunKm: 30.02, allowLongRunShareAbove: 0.6 }),
      0,
    );

    expect(result.peakLongRunShare).toBe(0.6);
    expect(result.longRunShareExceedsLimit).toBe(false);
  });

  it('rounds to 3 decimals before comparing (30.03 / 50 = 0.6006 -> 0.601, flagged)', () => {
    const result = volumeReadiness(
      profile({ avgWeeklyKm4w: 50, longestRecentRunKm: 30 }),
      constraints({ peakWeeklyKm: 50, peakLongRunKm: 30.03, allowLongRunShareAbove: 0.6 }),
      0,
    );

    expect(result.peakLongRunShare).toBe(0.601);
    expect(result.longRunShareExceedsLimit).toBe(true);
  });

  it('half-up rounding of repeating decimals: 1 / 3 -> 0.333 and 2 / 3 -> 0.667', () => {
    const oneThird = volumeReadiness(
      profile({ avgWeeklyKm4w: 30, longestRecentRunKm: 1 }),
      constraints({ peakWeeklyKm: 30, peakLongRunKm: 10, allowLongRunShareAbove: 0.6 }),
      0,
    );
    const twoThirds = volumeReadiness(
      profile({ avgWeeklyKm4w: 30, longestRecentRunKm: 20 }),
      constraints({ peakWeeklyKm: 30, peakLongRunKm: 20, allowLongRunShareAbove: 0.6 }),
      0,
    );

    expect(oneThird.peakLongRunShare).toBe(0.333);
    expect(twoThirds.peakLongRunShare).toBe(0.667);
  });

  it('an allowance above 1 never flags (strict > with no invented upper bound)', () => {
    const result = volumeReadiness(
      profile({ avgWeeklyKm4w: 30, longestRecentRunKm: 30 }),
      constraints({ peakWeeklyKm: 30, peakLongRunKm: 30, allowLongRunShareAbove: 1.5 }),
      0,
    );

    expect(result.peakLongRunShare).toBe(1);
    expect(result.longRunShareExceedsLimit).toBe(false);
    expect(result.longRunRampAllowed).toBe(false);
  });

  it('a zero allowance flags any positive share (1 / 30 -> 0.033)', () => {
    const result = volumeReadiness(
      profile({ avgWeeklyKm4w: 30, longestRecentRunKm: 1 }),
      constraints({ peakWeeklyKm: 30, peakLongRunKm: 1, allowLongRunShareAbove: 0 }),
      0,
    );

    expect(result.peakLongRunShare).toBe(0.033);
    expect(result.longRunShareExceedsLimit).toBe(true);
    expect(result.longRunRampAllowed).toBe(true);
  });

  it('the shared fixture is not mutated by any boundary call', () => {
    const before = JSON.stringify({ OWNER_CONSTRAINTS, OWNER_PROFILE });

    volumeReadiness(OWNER_PROFILE, OWNER_CONSTRAINTS, 0);
    volumeReadiness(OWNER_PROFILE, OWNER_CONSTRAINTS, 30);

    expect(JSON.stringify({ OWNER_CONSTRAINTS, OWNER_PROFILE })).toBe(before);
  });
});
