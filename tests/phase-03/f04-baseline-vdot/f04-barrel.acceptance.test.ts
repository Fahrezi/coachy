/**
 * F04 QA acceptance — AC-F04-8 barrel surface (runtime half).
 *
 * REQ-F04-6: `src/index.ts` re-exports `selectBaselineVdot`, `smoothVdot` and
 * the three types. The runtime surface is exactly the eight names
 * `['FITNESS_CONFIG', 'equivalentTime', 'feasibility', 'selectBaselineVdot',
 * 'smoothVdot', 'trainingPaces', 'vdotFromResult', 'volumeReadiness']` (the
 * F06 extension, DR-45 B); the types are erased (no
 * `RunResultLike`, `BaselineConfidence` or `BaselineVdot` runtime key), no
 * `PACKAGE_NAME`, no module-private helper, and the functions are the same
 * bindings as the module's.
 */
import { describe, expect, it } from 'vitest';

import { selectBaselineVdot, smoothVdot } from '../../../packages/fitness/src/baseline';
import * as barrel from '../../../packages/fitness/src/index';
import { vdotFromResult } from '../../../packages/fitness/src/vdot';

describe('AC-F04-8 — the barrel re-exports both F04 functions by identity', () => {
  it('exposes selectBaselineVdot and smoothVdot as the same functions', () => {
    expect(barrel.selectBaselineVdot).toBe(selectBaselineVdot);
    expect(barrel.smoothVdot).toBe(smoothVdot);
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

  it('keeps the earlier exports reachable by identity', () => {
    expect(barrel.vdotFromResult).toBe(vdotFromResult);
    expect(barrel.selectBaselineVdot.length).toBe(2);
    expect(barrel.smoothVdot.length).toBe(3);
  });

  it('has retired PACKAGE_NAME', () => {
    expect('PACKAGE_NAME' in barrel).toBe(false);
  });

  it('erases the three F04 types at runtime and leaks no private helper', () => {
    for (const erased of [
      'RunResultLike',
      'BaselineConfidence',
      'BaselineVdot',
      'keepHigherVdot',
      'keepMoreRecent',
      'assertPositiveFinite',
      'dayNumberOf',
      'isLeapYear',
      'lengthOfMonth',
    ]) {
      expect(erased in barrel, `${erased} must not be a runtime export`).toBe(false);
    }
  });

  it('serves the Appendix A owner scenario through the barrel', () => {
    const owner = [{ distance_m: 21_097.5, time_s: 8542, date: '2026-08-23', allOut: true }];
    const selected = barrel.selectBaselineVdot(owner, '2026-12-17');

    expect(selected?.confidence).toBe('stale');
    expect(selected?.result).toBe(owner[0]);
    expect(Math.abs((selected as NonNullable<typeof selected>).vdot - 29.72)).toBeLessThanOrEqual(
      0.05,
    );
  });

  it('serves the smoothing rule through the barrel', () => {
    expect(barrel.smoothVdot(30, 33, false)).toBe(30.9);
    expect(barrel.smoothVdot(30, 33, true)).toBe(33);
  });
});
