import { isValidLocalDate } from '@coach/shared';

import { nextPlanWeekStart } from '../../../../packages/planner/src/index';
import {
  profileFormFromInput,
  validateProfileForm,
  emptyProfileForm,
  type ProfileFormValues,
  type ProfileValidationResult,
} from '../fitness/profileForm';
import {
  emptyGoalForm,
  goalFormFromInput,
  validateGoalForm,
  type GoalErrorCode,
  type GoalFormValues,
} from '../onboarding/goalForm';
import {
  goalInputFromRecord,
  profileInputFromRecord,
  type WizardRecords,
} from '../onboarding/store';
import type { GoalInput } from '../onboarding/types';

export type PlanUpdateGoalErrorCode = GoalErrorCode | 'raceBeforeNextWeek';

export type PlanUpdateGoalValidation =
  | { readonly ok: true; readonly input: GoalInput }
  | { readonly ok: false; readonly errors: readonly PlanUpdateGoalErrorCode[] };

export function initialGoalForm(records: WizardRecords): GoalFormValues {
  return records.goal === null
    ? emptyGoalForm()
    : goalFormFromInput(goalInputFromRecord(records.goal));
}

export function initialProfileForm(records: WizardRecords): ProfileFormValues {
  return records.profile === null
    ? emptyProfileForm()
    : profileFormFromInput(profileInputFromRecord(records.profile));
}

/**
 * Validate the plan-update goal step: the shared goal rules plus a race date that leaves at
 * least one future plan week (the first Monday strictly after today).
 */
export function validatePlanUpdateGoal(
  values: GoalFormValues,
  today: string,
): PlanUpdateGoalValidation {
  const basic = validateGoalForm(values);

  if (!basic.ok) {
    return { ok: false, errors: basic.errors };
  }

  if (!isValidLocalDate(today)) {
    return { ok: false, errors: ['raceBeforeNextWeek'] };
  }

  try {
    const nextWeek = nextPlanWeekStart(today);

    if (basic.input.raceDate < nextWeek) {
      return { ok: false, errors: ['raceBeforeNextWeek'] };
    }
  } catch {
    return { ok: false, errors: ['raceBeforeNextWeek'] };
  }

  return basic;
}

/** Validate the current-condition step with the shared profile form/schema. */
export function validatePlanUpdateCondition(values: ProfileFormValues): ProfileValidationResult {
  return validateProfileForm(values, { requireResults: true });
}
