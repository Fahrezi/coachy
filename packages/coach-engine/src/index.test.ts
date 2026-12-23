import { describe, expect, it } from 'vitest';

import * as barrel from './index';
import { ENGINE_CONFIG } from './config';

describe('@coach/coach-engine barrel (Phase 08 F01)', () => {
  it('exposes exactly the contracted runtime surface', () => {
    expect(Object.keys(barrel).sort()).toEqual([
      'AdjustmentValidationError',
      'ENGINE_CONFIG',
      'applyAdjustment',
      'proposeAdjustment',
      'undoAdjustment',
      'validateAdjustment',
    ]);
  });

  it('re-exports the config object by identity', () => {
    expect(barrel.ENGINE_CONFIG).toBe(ENGINE_CONFIG);
  });
});
