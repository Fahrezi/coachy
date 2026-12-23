import { describe, expect, it } from 'vitest';

import * as barrel from './index';
import { ENGINE_CONFIG } from './config';
import { computeReadiness } from './readiness';

describe('@coach/coach-engine barrel (Phase 08 F01)', () => {
  it('exposes exactly the contracted runtime surface', () => {
    expect(Object.keys(barrel).sort()).toEqual([
      'AdjustmentValidationError',
      'ENGINE_CONFIG',
      'applyAdjustment',
      'computeReadiness',
      'proposeAdjustment',
      'undoAdjustment',
      'validateAdjustment',
    ]);
  });

  it('re-exports the config object by identity', () => {
    expect(barrel.ENGINE_CONFIG).toBe(ENGINE_CONFIG);
  });
});

describe('@coach/coach-engine barrel (Phase 08 F03 additive export)', () => {
  it('re-exports computeReadiness by identity', () => {
    expect(barrel.computeReadiness).toBe(computeReadiness);
    expect(typeof barrel.computeReadiness).toBe('function');
  });
});
