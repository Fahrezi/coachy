import { describe, expect, it } from 'vitest';

import { FITNESS_CONFIG as fitnessConfigModule } from './config';
import * as barrel from './index';
import { vdotFromResult as vdotFromResultModule } from './vdot';

/** Appendix C tolerance for a VDOT value (`COACH_APP_BUILD_PLAN_V2.md` Appendix C). */
const VDOT_TOLERANCE = 0.05;

describe('@coach/fitness public barrel (REQ-F01-5)', () => {
  it('re-exports the one frozen config object by identity', () => {
    expect(barrel.FITNESS_CONFIG).toBe(fitnessConfigModule);
    expect(Object.isFrozen(barrel.FITNESS_CONFIG)).toBe(true);
    expect(Object.isFrozen(barrel.FITNESS_CONFIG.bGoalRates)).toBe(true);
  });

  it('re-exports vdotFromResult by identity with the contracted arity', () => {
    expect(barrel.vdotFromResult).toBe(vdotFromResultModule);
    expect(barrel.vdotFromResult.length).toBe(2);
  });

  it('computes the Appendix A half marathon through the barrel', () => {
    const vdot = barrel.vdotFromResult(21_097.5, 8542);
    expect(Math.abs(vdot - 29.72)).toBeLessThanOrEqual(VDOT_TOLERANCE);
  });

  it('exposes only the runtime contracts and no placeholder PACKAGE_NAME', () => {
    expect(Object.keys(barrel).sort()).toEqual([
      'FITNESS_CONFIG',
      'INSIGHTS_CONFIG',
      'buildRaceOutlook',
      'equivalentTime',
      'estimateRaceTimes',
      'feasibility',
      'selectBaselineVdot',
      'smoothVdot',
      'summarizeActuals',
      'summarizePlanRequirements',
      'trainingPaces',
      'vdotFromResult',
      'volumeReadiness',
    ]);
    expect('PACKAGE_NAME' in barrel).toBe(false);
  });
});
