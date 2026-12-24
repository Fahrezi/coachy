import { selectBaselineVdot } from '@coach/fitness';
import { rebaselinePlan, type PlanDiff } from '../../../../packages/planner/src/index';
import type { FitnessProfile, Plan } from '@coach/shared';

import type { AppServices } from '../app/services';
import { localToday } from '../onboarding/dates';
import { loadWizardRecords, writeProfileRecord, type WizardRecords } from '../onboarding/store';
import type { FitnessProfileInput } from '../onboarding/types';

/**
 * The Fitness screen's persistence and re-baseline seam (REQ-F02-10, REQ-F02-11).
 *
 * `saveProfile` validates and writes the edited profile to the `profile` collection.
 * `previewRebaseline` reads the newest plan and returns `rebaselinePlan(...)`'s new plan plus its
 * `diffPlans(...)` comparison without writing anything; the current VDOT comes from
 * `selectBaselineVdot` and `now` (a local date) comes from `AppServices`.
 */
export interface RebaselinePreview {
  readonly next: Plan;
  readonly diff: PlanDiff;
}

export async function loadFitnessRecords(services: AppServices): Promise<WizardRecords> {
  return loadWizardRecords(services);
}

export async function saveProfile(
  services: AppServices,
  input: FitnessProfileInput,
): Promise<FitnessProfile> {
  const records = await loadWizardRecords(services);

  return writeProfileRecord(services, input, records.profile);
}

export async function previewRebaseline(
  services: AppServices,
  input: FitnessProfileInput,
): Promise<RebaselinePreview | null> {
  const records = await loadWizardRecords(services);

  if (records.plan === null) {
    return null;
  }

  const today = localToday(services);
  const baseline = selectBaselineVdot(input.results, today);

  if (baseline === null) {
    return null;
  }

  const { newPlan, diff } = rebaselinePlan(records.plan, baseline.vdot, today);

  return { next: newPlan, diff };
}
