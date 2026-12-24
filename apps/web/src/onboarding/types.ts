import type { FitnessProfile, Goal } from '@coach/shared';

/**
 * Shared onboarding types (F02, REQ-F02-1 .. REQ-F02-13).
 *
 * The wizard has exactly six steps; steps 7-9 (Drive, Calendar, AI) are deliberately absent
 * (REQ-F02-8). Inputs are plain data validated by the shared zod schemas on write and on read.
 */
export type OnboardingStepId = 1 | 2 | 3 | 4 | 5 | 6;

export type OnboardingStepKey =
  'goal' | 'fitness' | 'availability' | 'feasibility' | 'template' | 'plan';

export interface OnboardingStepDefinition {
  readonly id: OnboardingStepId;
  readonly key: OnboardingStepKey;
}

export const ONBOARDING_STEPS: readonly OnboardingStepDefinition[] = Object.freeze([
  { id: 1, key: 'goal' },
  { id: 2, key: 'fitness' },
  { id: 3, key: 'availability' },
  { id: 4, key: 'feasibility' },
  { id: 5, key: 'template' },
  { id: 6, key: 'plan' },
]);

/** The goal input: a `Goal` record without its record envelope. */
export type GoalInput = Omit<
  Goal,
  'id' | 'schemaVersion' | 'createdAt' | 'updatedAt' | 'deletedAt'
>;

/** The fitness profile input: a `FitnessProfile` record without its record envelope. */
export type FitnessProfileInput = Omit<
  FitnessProfile,
  'id' | 'schemaVersion' | 'createdAt' | 'updatedAt' | 'deletedAt'
>;
