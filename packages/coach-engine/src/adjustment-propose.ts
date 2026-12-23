/**
 * `proposeAdjustment` — the one entry point every rule/source uses to create an adjustment draft
 * (Phase 08 F01; build plan Phase 8, Addendum 11C, DR-97).
 *
 * It normalizes `source: 'engine'`, validates `ruleId` presence and the shared flat `params` /
 * bounded plain-text `reason` contract, then runs the full guardrail validation. It never mutates
 * its input or the context, and invalid input is fail-closed with a violation code — nothing is
 * repaired, clamped or truncated.
 */
import { evaluateAdjustment } from './adjustment-validate';
import type { AdjustmentContext, AdjustmentDraft, ValidationResult } from './types';

export function proposeAdjustment(
  input: unknown,
  context: AdjustmentContext,
): { adjustment: AdjustmentDraft; validation: ValidationResult } {
  const result = evaluateAdjustment(input, context, { requireRuleId: true });
  return { adjustment: result.adjustment, validation: result.validation };
}
