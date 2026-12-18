/**
 * F06 QA acceptance — AC-F06-8 / REQ-F06-10 barrel surface.
 *
 * `src/index.ts` re-exports `volumeReadiness` by identity and the three types
 * (`VolumeReadinessProfile`, `VolumeReadinessConstraints`, `VolumeReadiness` —
 * erased at runtime, proven by the `tsc --strict` probes in
 * `f06-package-contract.test.mjs`). The exact runtime surface is the eight
 * names `['FITNESS_CONFIG', 'equivalentTime', 'feasibility',
 * 'selectBaselineVdot', 'smoothVdot', 'trainingPaces', 'vdotFromResult',
 * 'volumeReadiness']`; `PACKAGE_NAME` is retired and no module-private helper
 * leaks.
 */
import { describe, expect, it } from 'vitest';

import * as barrel from '../../../packages/fitness/src/index';
import { volumeReadiness as volumeReadinessModule } from '../../../packages/fitness/src/volume';
import { OWNER_CONSTRAINTS, OWNER_PROFILE, OWNER_WEEKS, constraints } from './f06-fixtures';

describe('AC-F06-8 — the barrel re-exports volumeReadiness by identity', () => {
  it('exposes volumeReadiness as the same function with the contracted arity', () => {
    expect(barrel.volumeReadiness).toBe(volumeReadinessModule);
    expect(barrel.volumeReadiness.length).toBe(3);
  });

  it('exposes exactly the eight contracted runtime symbols (exact set)', () => {
    expect(Object.keys(barrel).sort()).toEqual([
      'FITNESS_CONFIG',
      'equivalentTime',
      'feasibility',
      'selectBaselineVdot',
      'smoothVdot',
      'trainingPaces',
      'vdotFromResult',
      'volumeReadiness',
    ]);
  });

  it('keeps the earlier exports reachable by identity alongside F06', () => {
    expect(typeof barrel.FITNESS_CONFIG).toBe('object');
    expect(typeof barrel.equivalentTime).toBe('function');
    expect(typeof barrel.trainingPaces).toBe('function');
    expect(typeof barrel.selectBaselineVdot).toBe('function');
    expect(typeof barrel.smoothVdot).toBe('function');
    expect(typeof barrel.feasibility).toBe('function');
    expect(typeof barrel.vdotFromResult).toBe('function');
  });

  it('has retired PACKAGE_NAME', () => {
    expect('PACKAGE_NAME' in barrel).toBe(false);
    expect(Object.keys(barrel)).not.toContain('PACKAGE_NAME');
  });

  it('erases the three F06 types and leaks no module-private helper', () => {
    for (const erased of [
      'VolumeReadiness',
      'VolumeReadinessConstraints',
      'VolumeReadinessProfile',
      'weeksForVolume',
      'weeksForLongRun',
      'roundShare',
      'assertFiniteNumber',
      'assertFiniteNonNegative',
      'assertPositiveFinite',
      'assertWeeksAvailable',
      'PERCENT_SCALE',
      'SHARE_SCALE',
      'HALF_UNIT',
      'NO_WEEKS',
    ]) {
      expect(erased in barrel, `${erased} must not be a runtime export`).toBe(false);
    }
  });

  it('serves the owner scenario through the barrel', () => {
    const result = barrel.volumeReadiness(OWNER_PROFILE, OWNER_CONSTRAINTS, OWNER_WEEKS);

    expect(result.ready).toBe(true);
    expect(result.weeksNeededVolume).toBe(9);
    expect(result.weeksNeededLongRun).toBe(18);
    expect(result.peakLongRunShare).toBe(0.682);
    expect(result.longRunShareExceedsLimit).toBe(true);
    expect(result.longRunRampAllowed).toBe(true);
  });

  it('serves the +10 % rule bite and the flag interaction through the barrel', () => {
    const eight = barrel.volumeReadiness(OWNER_PROFILE, OWNER_CONSTRAINTS, 8);
    const unflagged = barrel.volumeReadiness(
      OWNER_PROFILE,
      constraints({ allowLongRunShareAbove: 0.7 }),
      8,
    );

    expect(eight.volumeReady).toBe(false);
    expect(eight.volumeMissingWeeks).toBe(1);
    expect(eight.missingWeeks).toBe(10);
    expect(unflagged.longRunRampAllowed).toBe(false);
    expect(unflagged.volumeReady).toBe(false);
    expect(unflagged.volumeMissingWeeks).toBe(1);
  });

  it('keeps the config frozen when reached through the barrel', () => {
    expect(Object.isFrozen(barrel.FITNESS_CONFIG)).toBe(true);
    expect(Object.isFrozen(barrel.FITNESS_CONFIG.bGoalRates)).toBe(true);
  });
});
