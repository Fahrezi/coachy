/**
 * F05 QA acceptance — AC-F05-8 / REQ-F05-7 barrel surface.
 *
 * `src/index.ts` re-exports `feasibility` by identity and the three types
 * (`FeasibilityLabel`, `BGoalRow`, `Feasibility` — erased at runtime, proven
 * by the `tsc --strict` probes in `f05-package-contract.test.mjs`). The exact
 * runtime surface is the eight names
 * `['FITNESS_CONFIG', 'equivalentTime', 'feasibility', 'selectBaselineVdot',
 * 'smoothVdot', 'trainingPaces', 'vdotFromResult', 'volumeReadiness']` (the
 * F06 extension, DR-45 B); `PACKAGE_NAME` is retired
 * and no module-private helper leaks.
 */
import { describe, expect, it } from 'vitest';

import { feasibility as feasibilityModule } from '../../../packages/fitness/src/feasibility';
import * as barrel from '../../../packages/fitness/src/index';
import { vdotFromResult } from '../../../packages/fitness/src/vdot';

describe('AC-F05-8 — the barrel re-exports feasibility by identity', () => {
  it('exposes feasibility as the same function with the contracted arity', () => {
    expect(barrel.feasibility).toBe(feasibilityModule);
    expect(barrel.feasibility.length).toBe(4);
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

  it('keeps the earlier exports reachable by identity alongside F05', () => {
    expect(barrel.vdotFromResult).toBe(vdotFromResult);
    expect(typeof barrel.FITNESS_CONFIG).toBe('object');
    expect(typeof barrel.equivalentTime).toBe('function');
    expect(typeof barrel.trainingPaces).toBe('function');
    expect(typeof barrel.selectBaselineVdot).toBe('function');
    expect(typeof barrel.smoothVdot).toBe('function');
  });

  it('has retired PACKAGE_NAME', () => {
    expect('PACKAGE_NAME' in barrel).toBe(false);
    expect(Object.keys(barrel)).not.toContain('PACKAGE_NAME');
  });

  it('erases the three F05 types and leaks no module-private helper', () => {
    for (const erased of [
      'Feasibility',
      'FeasibilityLabel',
      'BGoalRow',
      'classifyRate',
      'buildBGoalTable',
      'resolveConfig',
      'assertCurrentVdot',
      'assertGoalDistance',
      'assertGoalTime',
      'assertWeeksAvailable',
      'MAX_DISTANCE_M',
      'MAX_TIME_S',
    ]) {
      expect(erased in barrel, `${erased} must not be a runtime export`).toBe(false);
    }
  });

  it('serves the owner acceptance through the barrel', () => {
    const currentVdot = barrel.vdotFromResult(21_097.5, 8542);
    const result = barrel.feasibility(currentVdot, 42_195, 14_400, 30);

    expect(result.label).toBe('ambitious');
    expect(Math.abs(result.goalVdot - 37.9)).toBeLessThanOrEqual(0.05);
    expect(Math.abs(result.neededRate - 0.2727)).toBeLessThanOrEqual(0.002);
    expect(result.bGoalTable).toHaveLength(5);
  });

  it('keeps the config frozen when reached through the barrel', () => {
    expect(Object.isFrozen(barrel.FITNESS_CONFIG)).toBe(true);
    expect(Object.isFrozen(barrel.FITNESS_CONFIG.bGoalRates)).toBe(true);
  });
});
