/**
 * F06 QA acceptance — AC-F06-2 (+10 % rule bites, flag never relaxes it) and
 * AC-F06-4 (formula exactness on a QA-computed table).
 */
import { describe, expect, it } from 'vitest';

import { volumeReadiness } from '../../../packages/fitness/src/volume';
import { OWNER_CONSTRAINTS, OWNER_PROFILE, constraints, profile } from './f06-fixtures';

describe('AC-F06-2 — the +10 % rule bites and the flag never relaxes it', () => {
  it('8 weeks available: volume misses 1 week, long run 10, overall missing 10, not ready', () => {
    const result = volumeReadiness(OWNER_PROFILE, OWNER_CONSTRAINTS, 8);

    expect(result).toEqual({
      ready: false,
      volumeReady: false,
      longRunReady: false,
      weeksNeededVolume: 9,
      weeksNeededLongRun: 18,
      volumeMissingWeeks: 1,
      longRunMissingWeeks: 10,
      missingWeeks: 10,
      peakLongRunShare: 0.682,
      longRunShareExceedsLimit: true,
      longRunRampAllowed: true,
    });
  });

  it('18 weeks available: ready exactly at the long-run need', () => {
    const result = volumeReadiness(OWNER_PROFILE, OWNER_CONSTRAINTS, 18);

    expect(result.ready).toBe(true);
    expect(result.volumeReady).toBe(true);
    expect(result.longRunReady).toBe(true);
    expect(result.volumeMissingWeeks).toBe(0);
    expect(result.longRunMissingWeeks).toBe(0);
    expect(result.missingWeeks).toBe(0);
  });

  it('9 weeks available: volume is ready, the long run is 9 weeks short', () => {
    const result = volumeReadiness(OWNER_PROFILE, OWNER_CONSTRAINTS, 9);

    expect(result.volumeReady).toBe(true);
    expect(result.longRunReady).toBe(false);
    expect(result.volumeMissingWeeks).toBe(0);
    expect(result.longRunMissingWeeks).toBe(9);
    expect(result.missingWeeks).toBe(9);
    expect(result.ready).toBe(false);
  });

  it('a longRunRampAllowed flag does not relax the volume ramp (allowance 0.6 vs 0.7 vs 1)', () => {
    const flagged = volumeReadiness(OWNER_PROFILE, constraints({ allowLongRunShareAbove: 0.6 }), 8);
    const unflagged = volumeReadiness(
      OWNER_PROFILE,
      constraints({ allowLongRunShareAbove: 0.7 }),
      8,
    );
    const generous = volumeReadiness(OWNER_PROFILE, constraints({ allowLongRunShareAbove: 1 }), 8);

    expect(flagged.longRunRampAllowed).toBe(true);
    expect(unflagged.longRunRampAllowed).toBe(false);
    expect(generous.longRunRampAllowed).toBe(false);

    for (const other of [unflagged, generous]) {
      expect(other.volumeReady).toBe(flagged.volumeReady);
      expect(other.volumeReady).toBe(false);
      expect(other.longRunReady).toBe(flagged.longRunReady);
      expect(other.weeksNeededVolume).toBe(flagged.weeksNeededVolume);
      expect(other.weeksNeededLongRun).toBe(flagged.weeksNeededLongRun);
      expect(other.volumeMissingWeeks).toBe(flagged.volumeMissingWeeks);
      expect(other.volumeMissingWeeks).toBe(1);
      expect(other.longRunMissingWeeks).toBe(flagged.longRunMissingWeeks);
      expect(other.missingWeeks).toBe(flagged.missingWeeks);
      expect(other.missingWeeks).toBe(10);
      expect(other.ready).toBe(flagged.ready);
      expect(other.ready).toBe(false);
    }
  });

  it('an allowance >= the share still cannot relax a too-slow volume ramp', () => {
    const slow = constraints({ maxWeeklyIncreasePct: 2, allowLongRunShareAbove: 1 });
    const flagged = volumeReadiness(OWNER_PROFILE, slow, 20);

    expect(flagged.longRunShareExceedsLimit).toBe(false);
    expect(flagged.longRunRampAllowed).toBe(false);
    // ceil(ln(2.2) / ln(1.02)) = ceil(39.816...) = 40 weeks.
    expect(Math.ceil(Math.log(44 / 20) / Math.log(1.02))).toBe(40);
    expect(flagged.weeksNeededVolume).toBe(40);
    expect(flagged.volumeReady).toBe(false);
    expect(flagged.volumeMissingWeeks).toBe(20);
    expect(flagged.weeksNeededLongRun).toBe(18);
    expect(flagged.longRunReady).toBe(true);
    expect(flagged.longRunMissingWeeks).toBe(0);
    expect(flagged.missingWeeks).toBe(20);
    expect(flagged.ready).toBe(false);

    const allowed = volumeReadiness(
      OWNER_PROFILE,
      constraints({ maxWeeklyIncreasePct: 2, allowLongRunShareAbove: 0.6 }),
      20,
    );

    expect(allowed.longRunRampAllowed).toBe(true);
    expect(allowed.volumeReady).toBe(false);
    expect(allowed.volumeMissingWeeks).toBe(20);
    expect(allowed.missingWeeks).toBe(20);
    expect(allowed.ready).toBe(false);
  });

  it('the flag is reported, never applied: ready is unaffected by the share itself', () => {
    const flagged = volumeReadiness(OWNER_PROFILE, OWNER_CONSTRAINTS, 30);
    const unflagged = volumeReadiness(
      OWNER_PROFILE,
      constraints({ allowLongRunShareAbove: 0.7 }),
      30,
    );

    expect(flagged.ready).toBe(true);
    expect(unflagged.ready).toBe(true);
    expect(unflagged.volumeReady).toBe(flagged.volumeReady);
    expect(unflagged.longRunReady).toBe(flagged.longRunReady);
    expect(unflagged.missingWeeks).toBe(flagged.missingWeeks);
    expect(flagged.longRunShareExceedsLimit).toBe(true);
    expect(unflagged.longRunShareExceedsLimit).toBe(false);
  });
});

describe('AC-F06-4 — formula exactness on the QA-computed table', () => {
  it.each([
    {
      label: '20 -> 40 km at 10 %',
      avgWeeklyKm4w: 20,
      peakWeeklyKm: 40,
      maxWeeklyIncreasePct: 10,
      expected: 8,
    },
    {
      label: '20 -> 40 km at 20 %',
      avgWeeklyKm4w: 20,
      peakWeeklyKm: 40,
      maxWeeklyIncreasePct: 20,
      expected: 4,
    },
    {
      label: '20 -> 25 km at 10 %',
      avgWeeklyKm4w: 20,
      peakWeeklyKm: 25,
      maxWeeklyIncreasePct: 10,
      expected: 3,
    },
    {
      label: '50 -> 60 km at 10 %',
      avgWeeklyKm4w: 50,
      peakWeeklyKm: 60,
      maxWeeklyIncreasePct: 10,
      expected: 2,
    },
  ])(
    'volume ramp $label -> $expected weeks',
    ({ avgWeeklyKm4w, peakWeeklyKm, maxWeeklyIncreasePct, expected }) => {
      const volumeProfile = profile({ avgWeeklyKm4w, longestRecentRunKm: 12 });
      const volumeConstraints = constraints({
        maxWeeklyIncreasePct,
        peakWeeklyKm,
        peakLongRunKm: 12,
        longRunStepKm: 1,
      });

      // Anti-vacuity: the table value is the formula value.
      expect(
        Math.ceil(
          Math.log(peakWeeklyKm / avgWeeklyKm4w) / Math.log(1 + maxWeeklyIncreasePct / 100),
        ),
      ).toBe(expected);

      const exact = volumeReadiness(volumeProfile, volumeConstraints, expected);

      expect(exact.weeksNeededVolume).toBe(expected);
      expect(exact.volumeReady).toBe(true);
      expect(exact.weeksNeededLongRun).toBe(0);
      expect(exact.ready).toBe(true);

      const short = volumeReadiness(volumeProfile, volumeConstraints, expected - 1);

      expect(short.weeksNeededVolume).toBe(expected);
      expect(short.volumeMissingWeeks).toBe(1);
      expect(short.missingWeeks).toBe(1);
      expect(short.ready).toBe(false);
    },
  );

  it.each([
    { step: 1, expected: 18 },
    { step: 2, expected: 9 },
    { step: 0.5, expected: 36 },
    { step: 5, expected: 4 },
  ])('long-run ramp 12 -> 30 km at step $step -> $expected weeks', ({ step, expected }) => {
    const longProfile = profile({ avgWeeklyKm4w: 44, longestRecentRunKm: 12 });
    const longConstraints = constraints({
      peakWeeklyKm: 44,
      peakLongRunKm: 30,
      longRunStepKm: step,
    });

    expect(Math.ceil((30 - 12) / step)).toBe(expected);

    const result = volumeReadiness(longProfile, longConstraints, expected);

    expect(result.weeksNeededLongRun).toBe(expected);
    expect(result.weeksNeededVolume).toBe(0);
    expect(result.longRunReady).toBe(true);
    expect(result.ready).toBe(true);

    const short = volumeReadiness(longProfile, longConstraints, expected - 1);

    expect(short.weeksNeededLongRun).toBe(expected);
    expect(short.longRunMissingWeeks).toBe(1);
    expect(short.missingWeeks).toBe(1);
    expect(short.longRunReady).toBe(false);
    expect(short.ready).toBe(false);
  });

  it('a fractional step (0.5) and a large step (5) keep exact integer week counts', () => {
    const fractional = volumeReadiness(
      profile({ avgWeeklyKm4w: 44, longestRecentRunKm: 12 }),
      constraints({ peakWeeklyKm: 44, peakLongRunKm: 30, longRunStepKm: 0.5 }),
      36,
    );
    const large = volumeReadiness(
      profile({ avgWeeklyKm4w: 44, longestRecentRunKm: 12 }),
      constraints({ peakWeeklyKm: 44, peakLongRunKm: 30, longRunStepKm: 5 }),
      4,
    );

    expect(fractional.weeksNeededLongRun).toBe(36);
    expect(Number.isInteger(fractional.weeksNeededLongRun)).toBe(true);
    expect(fractional.ready).toBe(true);
    expect(large.weeksNeededLongRun).toBe(4);
    expect(Number.isInteger(large.weeksNeededLongRun)).toBe(true);
    expect(large.ready).toBe(true);
  });
});
