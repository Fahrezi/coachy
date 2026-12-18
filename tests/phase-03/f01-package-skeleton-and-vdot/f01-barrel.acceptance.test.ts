/**
 * F01 QA acceptance — the public barrel (`packages/fitness/src/index.ts`).
 *
 * AC-F01-8 / REQ-F01-5: the barrel re-exports the package's own modules by
 * identity, `PACKAGE_NAME` is retired, and the runtime surface is exactly the
 * F01 + F02 + F03 + F04 + F05 + F06 symbols (no leak of the module-private
 * helpers).
 */
import { describe, expect, it } from 'vitest';

import { FITNESS_CONFIG } from '../../../packages/fitness/src/config';
import * as barrel from '../../../packages/fitness/src/index';
import { vdotFromResult } from '../../../packages/fitness/src/vdot';

describe('AC-F01-8 — the barrel is the pass-through of the F01 modules', () => {
  it('re-exports FITNESS_CONFIG and vdotFromResult by identity', () => {
    expect(barrel.FITNESS_CONFIG).toBe(FITNESS_CONFIG);
    expect(barrel.vdotFromResult).toBe(vdotFromResult);
  });

  it('exposes exactly the eight F01 + F02 + F03 + F04 + F05 + F06 runtime symbols', () => {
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

  it('has retired PACKAGE_NAME', () => {
    expect('PACKAGE_NAME' in barrel).toBe(false);
    expect(Object.keys(barrel)).not.toContain('PACKAGE_NAME');
  });

  it('does not leak the module-private helpers', () => {
    for (const leaked of ['vo2OfVelocity', 'percentOfMax', 'FitnessConfig']) {
      expect(leaked in barrel, `${leaked} must stay module-private`).toBe(false);
    }
  });

  it('serves a working VDOT through the barrel (Appendix C row 1)', () => {
    const value = barrel.vdotFromResult(21_097.5, 8542);
    expect(Math.abs(value - 29.72)).toBeLessThanOrEqual(0.05);
  });

  it('keeps the config frozen when reached through the barrel', () => {
    expect(Object.isFrozen(barrel.FITNESS_CONFIG)).toBe(true);
    expect(Object.isFrozen(barrel.FITNESS_CONFIG.bGoalRates)).toBe(true);
  });
});
