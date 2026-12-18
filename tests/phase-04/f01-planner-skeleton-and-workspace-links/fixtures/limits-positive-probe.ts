/**
 * QA type probe (positive): a consumer reads all ten contracted PlannerLimits
 * fields through the interface and builds a spread override.
 */
import { PLANNER_LIMITS } from '../../../../packages/planner/src/config';
import type { PlannerLimits } from '../../../../packages/planner/src/config';

export const overridden: PlannerLimits = {
  ...PLANNER_LIMITS,
  maxTemplateBytes: 1_024,
  paceTokens: [...PLANNER_LIMITS.paceTokens, 'custom'],
};

export const readAllTenFields: readonly (number | string)[] = [
  overridden.maxTemplateBytes,
  overridden.maxStringLength,
  overridden.maxExpressionDepth,
  overridden.maxPaceOffsetSeconds,
  ...overridden.paceTokens,
  ...overridden.expressionFunctions,
  ...overridden.expressionVariables,
  ...overridden.distanceTokens,
  ...overridden.warningCodes,
  ...overridden.planPhases,
];
