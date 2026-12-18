/**
 * F06 QA acceptance — AC-F06-1 owner scenario and happy paths.
 *
 * Card: `docs/reports/phase-03/features/F06-volume-readiness.md`. Appendix A
 * profile (`avgWeeklyKm4w` 20, `longestRecentRunKm` 12) with §4.1 constraints
 * (`maxWeeklyIncreasePct` 10, `allowLongRunShareAbove` 0.6, `maxLongRunKm` 30,
 * `peakLongRunKm` 30, `longRunStepKm` 1) and the card's resolved peak week
 * `peakWeeklyKm` 44 (long 30 + quality 14), 30 weeks available:
 * `weeksNeededVolume` 9, `weeksNeededLongRun` 18, ready, share 0.682, flagged.
 * Also a comfortable case (high current volume, short long run) with weeks to
 * spare and the contracted output shape (eleven keys, numbers/booleans only).
 */
import { describe, expect, it } from 'vitest';

import { volumeReadiness } from '../../../packages/fitness/src/volume';
import {
  OWNER_CONSTRAINTS,
  OWNER_PROFILE,
  OWNER_WEEKS,
  constraints,
  profile,
} from './f06-fixtures';

describe('AC-F06-1 — the owner scenario', () => {
  it('returns the contracted readiness object for 30 weeks', () => {
    const result = volumeReadiness(OWNER_PROFILE, OWNER_CONSTRAINTS, OWNER_WEEKS);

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
  });

  it('the card numbers agree with the documented formulas (anti-vacuity)', () => {
    expect(OWNER_PROFILE.avgWeeklyKm4w).toBe(20);
    expect(OWNER_PROFILE.longestRecentRunKm).toBe(12);
    expect(OWNER_CONSTRAINTS.peakWeeklyKm).toBe(44);
    expect(OWNER_CONSTRAINTS.peakLongRunKm).toBe(30);
    expect(OWNER_CONSTRAINTS.maxWeeklyIncreasePct).toBe(10);
    expect(OWNER_CONSTRAINTS.longRunStepKm).toBe(1);

    // REQ-F06-3: ceil(ln(44 / 20) / ln(1 + 10 / 100)) = ceil(8.273...) = 9.
    expect(Math.ceil(Math.log(44 / 20) / Math.log(1 + 10 / 100))).toBe(9);
    // REQ-F06-4: ceil((30 - 12) / 1) = 18.
    expect(Math.ceil((30 - 12) / 1)).toBe(18);
    // REQ-F06-6: round(30 / 44, 3) = 0.682 and 0.682 > 0.6 (strict).
    expect(30 / 44).toBeGreaterThan(0.68);
    expect(Math.floor((30 / 44) * 1000 + 0.5) / 1000).toBe(0.682);
    expect(0.682 > 0.6).toBe(true);
  });

  it('returns exactly the eleven contracted keys in order', () => {
    const result = volumeReadiness(OWNER_PROFILE, OWNER_CONSTRAINTS, OWNER_WEEKS);

    expect(Object.keys(result)).toEqual([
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
    ]);
  });

  it('produces no string anywhere (numbers and booleans only)', () => {
    const result = volumeReadiness(OWNER_PROFILE, OWNER_CONSTRAINTS, OWNER_WEEKS);
    const strings: Array<{ path: string; value: string }> = [];

    const visit = (value: unknown, path: string) => {
      if (typeof value === 'string') {
        strings.push({ path, value });
      } else if (value !== null && typeof value === 'object') {
        for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
          visit(nested, path === '' ? key : `${path}.${key}`);
        }
      }
    };
    visit(result, '');

    expect(strings).toEqual([]);
  });

  it('the share carries at most three decimals', () => {
    const result = volumeReadiness(OWNER_PROFILE, OWNER_CONSTRAINTS, OWNER_WEEKS);

    expect(
      Math.abs(result.peakLongRunShare * 1000 - Math.round(result.peakLongRunShare * 1000)),
    ).toBeLessThan(1e-9);
  });
});

describe('AC-F06-1 — happy path: comfortable case ready with weeks to spare', () => {
  const comfortableProfile = profile({ avgWeeklyKm4w: 60, longestRecentRunKm: 25 });
  const comfortableConstraints = constraints({
    peakWeeklyKm: 50,
    peakLongRunKm: 30,
    longRunStepKm: 1,
  });

  it('high current volume and a short long run is ready in 10 weeks', () => {
    const result = volumeReadiness(comfortableProfile, comfortableConstraints, 10);

    expect(result).toEqual({
      ready: true,
      volumeReady: true,
      longRunReady: true,
      weeksNeededVolume: 0,
      weeksNeededLongRun: 5,
      volumeMissingWeeks: 0,
      longRunMissingWeeks: 0,
      missingWeeks: 0,
      peakLongRunShare: 0.6,
      longRunShareExceedsLimit: false,
      longRunRampAllowed: false,
    });
  });

  it('a peak week below the current week still needs zero volume weeks', () => {
    const result = volumeReadiness(comfortableProfile, comfortableConstraints, 5);

    expect(result.weeksNeededVolume).toBe(0);
    expect(result.weeksNeededLongRun).toBe(5);
    expect(result.ready).toBe(true);
    expect(result.missingWeeks).toBe(0);
  });

  it('the share exactly at the allowance (30 / 50 with 0.6) is not flagged', () => {
    const result = volumeReadiness(comfortableProfile, comfortableConstraints, 30);

    expect(result.peakLongRunShare).toBe(0.6);
    expect(result.longRunShareExceedsLimit).toBe(false);
    expect(result.longRunRampAllowed).toBe(false);
  });
});
