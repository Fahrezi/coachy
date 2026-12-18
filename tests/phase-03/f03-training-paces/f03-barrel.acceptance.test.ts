/**
 * F03 QA acceptance — AC-F03-8 barrel surface.
 *
 * REQ-F03-7: the public barrel re-exports `trainingPaces` by identity (and the
 * `TrainingPaces` type, proven by the `tsc --strict` probe in
 * `f03-package-contract.test.mjs`). Runtime surface is exactly the eight names
 * `['FITNESS_CONFIG', 'equivalentTime', 'feasibility', 'selectBaselineVdot',
 * 'smoothVdot', 'trainingPaces', 'vdotFromResult', 'volumeReadiness']` (the
 * F06 extension, DR-45 B) — no `PACKAGE_NAME`, no leaked module-private
 * helpers, type erased.
 */
import { describe, expect, it } from 'vitest';

import { equivalentTime } from '../../../packages/fitness/src/equivalent-time';
import * as barrel from '../../../packages/fitness/src/index';
import { trainingPaces } from '../../../packages/fitness/src/paces';
import { vdotFromResult } from '../../../packages/fitness/src/vdot';

describe('AC-F03-8 — the barrel re-exports trainingPaces by identity', () => {
  it('exposes trainingPaces as the same function', () => {
    expect(barrel.trainingPaces).toBe(trainingPaces);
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

  it('keeps the F01/F02 exports reachable by identity alongside F03', () => {
    expect(barrel.equivalentTime).toBe(equivalentTime);
    expect(barrel.vdotFromResult).toBe(vdotFromResult);
    expect(typeof barrel.FITNESS_CONFIG).toBe('object');
  });

  it('has retired PACKAGE_NAME', () => {
    expect('PACKAGE_NAME' in barrel).toBe(false);
    expect(Object.keys(barrel)).not.toContain('PACKAGE_NAME');
  });

  it('does not leak module-private helpers and erases the type', () => {
    const privateNames = [
      'TrainingPaces',
      'paceAtFraction',
      'velocityForVo2',
      'paceFromVelocity',
      'marathonPace',
      'roundHalfUp',
      'assertWholePace',
      'assertVdot',
      'easySlow',
      'easyFast',
    ];

    for (const leaked of privateNames) {
      expect(leaked in barrel, `${leaked} must stay module-private`).toBe(false);
    }
  });

  it('serves a working Appendix C row 3 through the barrel', () => {
    const paces = barrel.trainingPaces(29.7);

    expect(Math.abs(paces.easySlow - 526)).toBeLessThanOrEqual(2);
    expect(Math.abs(paces.easyFast - 443)).toBeLessThanOrEqual(2);
    expect(Math.abs(paces.marathon - 415)).toBeLessThanOrEqual(2);
    expect(Math.abs(paces.threshold - 387)).toBeLessThanOrEqual(2);
    expect(Math.abs(paces.interval - 355)).toBeLessThanOrEqual(2);
    expect(Math.abs(paces.repetition - 336)).toBeLessThanOrEqual(2);
    expect(paces.easyFast).toBeLessThan(paces.easySlow);
  });

  it('keeps the config frozen when reached through the barrel', () => {
    expect(Object.isFrozen(barrel.FITNESS_CONFIG)).toBe(true);
    expect(Object.isFrozen(barrel.FITNESS_CONFIG.bGoalRates)).toBe(true);
  });
});
