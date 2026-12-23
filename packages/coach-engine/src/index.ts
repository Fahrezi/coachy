export { AdjustmentValidationError, applyAdjustment, undoAdjustment } from './adjustment-apply';
export { proposeAdjustment } from './adjustment-propose';
export { validateAdjustment } from './adjustment-validate';
export { ENGINE_CONFIG } from './config';
export { evaluate } from './evaluate';
export { computeReadiness } from './readiness';
export { RULES } from './rules/registry';
export type {
  AdjustmentContext,
  AdjustmentDiff,
  AdjustmentDiffValue,
  AdjustmentDraft,
  AppliedAdjustment,
  EngineAdvice,
  EvaluateContext,
  FitnessContext,
  PastAdvice,
  ReadinessReason,
  ReadinessResult,
  ReadinessStatus,
  Rule,
  RuleResult,
  RuleSeverity,
  SessionFieldDiff,
  StrengthContext,
  ValidationResult,
  ValidationViolation,
  WeekDiffEntry,
} from './types';
