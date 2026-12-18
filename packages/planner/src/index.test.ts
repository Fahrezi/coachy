import { describe, expect, it } from 'vitest';

import { PLANNER_LIMITS as plannerLimitsModule } from './config';
import * as barrel from './index';
import type { PlannerLimits as PlannerLimitsType } from './index';

describe('@coach/planner public barrel (REQ-F01-5)', () => {
  it('re-exports the one frozen limits object by identity', () => {
    expect(barrel.PLANNER_LIMITS).toBe(plannerLimitsModule);
    expect(Object.isFrozen(barrel.PLANNER_LIMITS)).toBe(true);
    expect(Object.isFrozen(barrel.PLANNER_LIMITS.paceTokens)).toBe(true);
  });

  it('re-exports the PlannerLimits type for a consumer (erased at runtime)', () => {
    const limits: PlannerLimitsType = barrel.PLANNER_LIMITS;

    expect(limits.maxTemplateBytes).toBe(plannerLimitsModule.maxTemplateBytes);
    expect(limits.planPhases).toEqual(plannerLimitsModule.planPhases);
  });

  it('exposes only the runtime contracts and no placeholder PACKAGE_NAME', () => {
    expect(Object.keys(barrel).sort()).toEqual(['PLANNER_LIMITS']);
    expect('PACKAGE_NAME' in barrel).toBe(false);
  });
});
