/**
 * `applyAdjustment`, `undoAdjustment` and `AdjustmentValidationError` (Phase 08 F01; DR-97).
 *
 * Applying an adjustment is pure: the input plan is deep-copied, past sessions stay byte-identical,
 * only mutable sessions (`localDate > localDate(now)` and `<= now + 14 days`) change, affected
 * weeks recompute `plannedKm`, and `plan.version`/`updatedAt` are untouched (persistence stamps
 * them in Phase 9). The returned `previous` is a detached deep copy of the input plan, so
 * `undoAdjustment` returns a plan deep-equal to it without mutating the applied result.
 */
import type { Plan } from '@coach/shared';

import { clonePlan, evaluateAdjustment } from './adjustment-validate';
import type {
  AdjustmentContext,
  AdjustmentDraft,
  AppliedAdjustment,
  ValidationViolation,
} from './types';

/** Thrown by `applyAdjustment` when the adjustment fails any guardrail or contract check. */
export class AdjustmentValidationError extends Error {
  readonly violations: ValidationViolation[];

  constructor(violations: ValidationViolation[]) {
    super(
      `Adjustment failed validation: ${violations.map((item) => item.code).join(', ') || 'invalid'}`,
    );
    this.name = 'AdjustmentValidationError';
    this.violations = violations.map((item) => ({
      code: item.code,
      message: item.message,
      ...(item.field === undefined ? {} : { field: item.field }),
    }));
  }
}

export function applyAdjustment(
  plan: Plan,
  adjustment: AdjustmentDraft,
  context: AdjustmentContext,
): AppliedAdjustment {
  const validationContext: AdjustmentContext = { ...context, plan };
  const result = evaluateAdjustment(adjustment, validationContext, { requireRuleId: false });

  if (!result.validation.ok || result.applied === null) {
    throw new AdjustmentValidationError(result.validation.violations);
  }

  return {
    plan: result.applied.plan,
    diff: result.applied.diff,
    previous: clonePlan(plan),
    adjustment: result.adjustment,
  };
}

export function undoAdjustment(applied: AppliedAdjustment): Plan {
  if (
    typeof applied !== 'object' ||
    applied === null ||
    typeof applied.previous !== 'object' ||
    applied.previous === null
  ) {
    throw new RangeError('Expected applied to be an AppliedAdjustment with a previous plan');
  }
  return clonePlan(applied.previous);
}
