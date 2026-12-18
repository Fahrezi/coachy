/**
 * F02 QA acceptance — AC-F02-8 barrel surface.
 *
 * REQ-F02-7 / DR-41 A: the public barrel re-exports `equivalentTime` by
 * identity and its exact runtime surface is now the eight contract names
 * `['FITNESS_CONFIG', 'equivalentTime', 'feasibility', 'selectBaselineVdot',
 * 'smoothVdot', 'trainingPaces', 'vdotFromResult', 'volumeReadiness']` — no
 * leak of module-private helpers and no `PACKAGE_NAME`.
 */
import { describe, expect, it } from 'vitest';

import { equivalentTime } from '../../../packages/fitness/src/equivalent-time';
import * as barrel from '../../../packages/fitness/src/index';

describe('AC-F02-8 — the barrel re-exports equivalentTime by identity', () => {
  it('exposes equivalentTime as the same function', () => {
    expect(barrel.equivalentTime).toBe(equivalentTime);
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

  it('has retired PACKAGE_NAME', () => {
    expect('PACKAGE_NAME' in barrel).toBe(false);
    expect(Object.keys(barrel)).not.toContain('PACKAGE_NAME');
  });

  it('does not leak module-private helpers', () => {
    for (const leaked of ['toWholeSeconds', 'assertTargetVdot', 'vo2OfVelocity', 'percentOfMax']) {
      expect(leaked in barrel, `${leaked} must stay module-private`).toBe(false);
    }
  });

  it('serves a working equivalent time through the barrel (Appendix C row 2 half)', () => {
    const v0 = barrel.vdotFromResult(21_097.5, 8542);
    const half = barrel.equivalentTime(v0, 21_097.5);

    expect(Number.isInteger(half)).toBe(true);
    expect(Math.abs(half - 8542)).toBeLessThanOrEqual(1);
  });

  it('keeps the config frozen when reached through the barrel', () => {
    expect(Object.isFrozen(barrel.FITNESS_CONFIG)).toBe(true);
    expect(Object.isFrozen(barrel.FITNESS_CONFIG.bGoalRates)).toBe(true);
  });
});
