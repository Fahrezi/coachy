import type { PlanRequirementsSummary, VolumeReadiness } from '@coach/fitness';
import type { FitnessProfile, Goal, Plan } from '@coach/shared';

import type { PlanDiff } from '../../../../packages/planner/src/index';
import type { FitnessProfileInput, GoalInput } from '../onboarding/types';

export type PlanUpdateStepId = 1 | 2 | 3 | 4;

export interface PlanUpdateInputs {
  readonly goal: GoalInput;
  readonly profile: FitnessProfileInput;
}

export interface PlanUpdatePreview {
  readonly fitness: PlanRequirementsSummary;
  readonly readiness: VolumeReadiness | null;
  readonly compressedPlan: boolean;
  readonly nextPlan: Plan;
  readonly diff: PlanDiff;
}

export interface PlanUpdateApplied {
  readonly goal: Goal;
  readonly profile: FitnessProfile;
  readonly plan: Plan;
}
