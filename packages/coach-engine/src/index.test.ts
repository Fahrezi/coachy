import { describe, expect, it } from 'vitest';

import * as barrel from './index';
import { ENGINE_CONFIG } from './config';
import { evaluate } from './evaluate';
import { computeReadiness } from './readiness';
import { RULES } from './rules/registry';

describe('@coach/coach-engine barrel (Phase 08 F04 final surface)', () => {
  it('exposes exactly the nine contracted runtime names', () => {
    expect(Object.keys(barrel).sort()).toEqual([
      'AdjustmentValidationError',
      'ENGINE_CONFIG',
      'RULES',
      'applyAdjustment',
      'computeReadiness',
      'evaluate',
      'proposeAdjustment',
      'undoAdjustment',
      'validateAdjustment',
    ]);
  });

  it('re-exports every runtime value by identity', () => {
    expect(barrel.ENGINE_CONFIG).toBe(ENGINE_CONFIG);
    expect(barrel.computeReadiness).toBe(computeReadiness);
    expect(barrel.evaluate).toBe(evaluate);
    expect(barrel.RULES).toBe(RULES);
  });

  it('does not export individual rule objects', () => {
    expect(Object.keys(barrel).some((name) => /^R\d{2}$/.test(name))).toBe(false);
  });
});
