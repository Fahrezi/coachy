/**
 * F06 QA acceptance — AC-F06-7 determinism, purity and immutability (runtime
 * half; the source scan and the 8-combination environment matrix are the other
 * two halves). Repeated calls return equal values in fresh objects, inputs are
 * never mutated (deep-frozen fixtures), no state leaks between calls, and
 * mutating a returned result does not change a later call.
 */
import { describe, expect, it } from 'vitest';

import { volumeReadiness } from '../../../packages/fitness/src/volume';
import {
  OWNER_CONSTRAINTS,
  OWNER_PROFILE,
  OWNER_WEEKS,
  constraints,
  deepFreeze,
  profile,
} from './f06-fixtures';

describe('AC-F06-7 — determinism: identical inputs, identical output bytes', () => {
  it('two calls return deeply equal results in fresh objects', () => {
    const first = volumeReadiness(OWNER_PROFILE, OWNER_CONSTRAINTS, OWNER_WEEKS);
    const second = volumeReadiness(OWNER_PROFILE, OWNER_CONSTRAINTS, OWNER_WEEKS);

    expect(second).toEqual(first);
    expect(second).not.toBe(first);
  });

  it('JSON serialization is byte-identical across repeated calls', () => {
    const first = JSON.stringify(volumeReadiness(OWNER_PROFILE, OWNER_CONSTRAINTS, 8));
    const second = JSON.stringify(volumeReadiness(OWNER_PROFILE, OWNER_CONSTRAINTS, 8));

    expect(second).toBe(first);
  });

  it('interleaving different inputs does not leak state between calls', () => {
    const owner = volumeReadiness(OWNER_PROFILE, OWNER_CONSTRAINTS, OWNER_WEEKS);
    const short = volumeReadiness(OWNER_PROFILE, OWNER_CONSTRAINTS, 8);
    const ownerAgain = volumeReadiness(OWNER_PROFILE, OWNER_CONSTRAINTS, OWNER_WEEKS);

    expect(ownerAgain).toEqual(owner);
    expect(ownerAgain).not.toBe(owner);
    expect(short.ready).toBe(false);
    expect(ownerAgain.ready).toBe(true);
    expect(short.missingWeeks).toBe(10);
    expect(ownerAgain.missingWeeks).toBe(0);
  });

  it('mutating a returned result does not change a later call', () => {
    const first = volumeReadiness(OWNER_PROFILE, OWNER_CONSTRAINTS, OWNER_WEEKS);
    const snapshot = JSON.stringify(first);

    first.ready = false;
    first.weeksNeededVolume = 999;
    first.missingWeeks = 999;
    first.peakLongRunShare = 0;

    const second = volumeReadiness(OWNER_PROFILE, OWNER_CONSTRAINTS, OWNER_WEEKS);

    expect(JSON.stringify(second)).toBe(snapshot);
  });
});

describe('AC-F06-7 — inputs are never mutated (deep-frozen fixtures)', () => {
  it('deep-frozen profile and constraints survive every call unchanged', () => {
    const frozenProfile = deepFreeze(profile());
    const frozenConstraints = deepFreeze(constraints());
    const snapshot = JSON.stringify({ frozenProfile, frozenConstraints });

    volumeReadiness(frozenProfile, frozenConstraints, 0);
    volumeReadiness(frozenProfile, frozenConstraints, 8);
    volumeReadiness(frozenProfile, frozenConstraints, 30);

    expect(JSON.stringify({ frozenProfile, frozenConstraints })).toBe(snapshot);
    expect(Object.isFrozen(frozenProfile)).toBe(true);
    expect(Object.isFrozen(frozenConstraints)).toBe(true);
    expect([...Object.keys(frozenProfile)].sort()).toEqual(['avgWeeklyKm4w', 'longestRecentRunKm']);
    expect([...Object.keys(frozenConstraints)].sort()).toEqual([
      'allowLongRunShareAbove',
      'longRunStepKm',
      'maxLongRunKm',
      'maxWeeklyIncreasePct',
      'peakLongRunKm',
      'peakWeeklyKm',
    ]);
  });

  it('a frozen pair still computes the owner result and throws RangeError on invalid input', () => {
    const frozenProfile = deepFreeze(profile());
    const frozenConstraints = deepFreeze(constraints());

    expect(volumeReadiness(frozenProfile, frozenConstraints, 30).ready).toBe(true);
    expect(() => volumeReadiness(frozenProfile, frozenConstraints, -1)).toThrow(RangeError);
  });
});

describe('AC-F06-7 — determinism across the valid grid (two runs deep-equal)', () => {
  const grid = [
    [OWNER_PROFILE, OWNER_CONSTRAINTS, 30],
    [OWNER_PROFILE, OWNER_CONSTRAINTS, 8],
    [OWNER_PROFILE, OWNER_CONSTRAINTS, 18],
    [OWNER_PROFILE, OWNER_CONSTRAINTS, 0],
    [
      profile({ avgWeeklyKm4w: 60, longestRecentRunKm: 25 }),
      constraints({ peakWeeklyKm: 50, peakLongRunKm: 30 }),
      10,
    ],
    [
      profile({ avgWeeklyKm4w: 44, longestRecentRunKm: 12 }),
      constraints({ peakWeeklyKm: 44, peakLongRunKm: 30, longRunStepKm: 0.5 }),
      36,
    ],
    [
      profile({ avgWeeklyKm4w: 44, longestRecentRunKm: 12 }),
      constraints({ peakWeeklyKm: 44, peakLongRunKm: 30, longRunStepKm: 5 }),
      4,
    ],
  ] as const;

  it('every cell matches on every field across two runs', () => {
    for (const [gridProfile, gridConstraints, weeksAvailable] of grid) {
      const first = volumeReadiness(gridProfile, gridConstraints, weeksAvailable);
      const second = volumeReadiness(gridProfile, gridConstraints, weeksAvailable);

      expect(second).toEqual(first);
      expect(second.longRunRampAllowed).toBe(second.longRunShareExceedsLimit);
      expect(second.ready).toBe(second.volumeReady && second.longRunReady);
    }
  });
});
