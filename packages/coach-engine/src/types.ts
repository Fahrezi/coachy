import type { BaselineVdot, TrainingPaces } from '@coach/fitness';
import type {
  Activity,
  Adjustment,
  AdjustmentType,
  FitnessProfile,
  Goal,
  NextDayFollowUp,
  Plan,
  PlannedTarget,
  RunReview,
  StrengthReview,
  StrengthSession,
  Template,
} from '@coach/shared';

/**
 * Shared engine contracts (Phase 08 F01, plan.md §Interface Contracts; DR-97).
 *
 * Types only: no runtime code, no imports outside the two workspace packages. Every context
 * carries the injected `now` instant (never a clock read) and every record list is readonly so
 * a rule or the adjustment pipeline can never mutate its caller's input.
 */

/** How loudly an advice line speaks on the plan, home and review cards. */
export type RuleSeverity = 'info' | 'warn' | 'alert';

/** Fitness facts a rule may read: the baseline VDOT and the six derived training paces. */
export interface FitnessContext {
  baseline: BaselineVdot;
  paces: TrainingPaces;
}

/** Strength facts of the last four weeks: logged sessions, reviews and next-day follow-ups. */
export interface StrengthContext {
  sessions: readonly StrengthSession[];
  reviews: readonly StrengthReview[];
  followUps: readonly NextDayFollowUp[];
}

/** One previously emitted advice line, used by the R16 cooldown. */
export interface PastAdvice {
  ruleId: string;
  date: string;
  key: string | null;
}

/** Everything a rule or the adjustment pipeline needs to evaluate a new activity. */
export interface EvaluateContext {
  profile: FitnessProfile;
  goal: Goal;
  fitness: FitnessContext;
  plan: Plan;
  activities: readonly Activity[];
  strength: StrengthContext;
  runReviews: readonly RunReview[];
  recentAdvice?: readonly PastAdvice[];
  /** ISO-8601 instant with `Z` or `±HH:MM`; its calendar date is the local date (DR-97). */
  now: string;
}

/** One engine advice line before persistence stamps an envelope on it (Phase 9). */
export interface EngineAdvice {
  ruleId: string;
  severity: RuleSeverity;
  message: string;
  why: string;
  date: string;
  plannedSessionId: string | null;
  activityId: string | null;
}

/** One proposed adjustment draft, without ids, status or envelope (DR-97). */
export interface AdjustmentDraft {
  type: AdjustmentType;
  params: Record<string, string | number | boolean | null>;
  reason: string;
  ruleId: string | null;
  source: 'engine';
  targetWeekNo: number | null;
  targetSessionId: string | null;
}

/** What one rule returns for one evaluation. */
export interface RuleResult {
  advice: EngineAdvice[];
  adjustments: AdjustmentDraft[];
}

/** One rule of the engine registry: id, code, plain-English why and its pure evaluator. */
export interface Rule {
  id: string;
  code: string;
  why: string;
  evaluate(context: EvaluateContext, newActivity: Activity | null): RuleResult;
}

/** The three readiness states of Review §6.1. */
export type ReadinessStatus = 'green' | 'amber' | 'red';

/** One reason that contributed to the computed readiness status. */
export interface ReadinessReason {
  code: string;
  message: string;
}

/** The readiness result `computeReadiness` returns (Review §6.1, DR-97). */
export interface ReadinessResult {
  status: ReadinessStatus;
  reasons: ReadinessReason[];
}

/** One stable-code validation failure; no clamp, no silent repair. */
export interface ValidationViolation {
  code: string;
  message: string;
  field?: string;
}

/** The result of `validateAdjustment`: `ok` iff no violations were found. */
export interface ValidationResult {
  ok: boolean;
  violations: ValidationViolation[];
}

/** The adjustment context: the evaluation context plus readiness, prior adjustments and template. */
export interface AdjustmentContext extends EvaluateContext {
  readiness: ReadinessResult;
  existingAdjustments: readonly Adjustment[];
  template?: Template | null;
}

/** A value a diff entry can carry before or after the adjustment. */
export type AdjustmentDiffValue = string | number | boolean | null | readonly PlannedTarget[];

/** One week whose planned volume changed. */
export interface WeekDiffEntry {
  weekNo: number;
  beforePlannedKm: number;
  afterPlannedKm: number;
}

/** One changed session field, or a whole-session addition/removal (`field: 'session'`). */
export interface SessionFieldDiff {
  weekNo: number;
  sessionId: string;
  field: string;
  before: AdjustmentDiffValue;
  after: AdjustmentDiffValue;
}

/** The deterministic diff `applyAdjustment` returns. */
export interface AdjustmentDiff {
  weeks: WeekDiffEntry[];
  sessions: SessionFieldDiff[];
}

/** The result of `applyAdjustment`: new plan, diff, untouched previous plan and draft. */
export interface AppliedAdjustment {
  plan: Plan;
  diff: AdjustmentDiff;
  previous: Plan;
  adjustment: AdjustmentDraft;
}
