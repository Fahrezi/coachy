import { createUlid, planSchema, type FitnessProfile, type Goal, type Plan } from '@coach/shared';

import type { AppServices } from '../app/services';
import { localToday } from '../onboarding/dates';
import {
  goalInputFromRecord,
  loadWizardRecords,
  profileInputFromRecord,
  writeGoalRecord,
  writePlanRecord,
  writeProfileRecord,
  type WizardRecords,
} from '../onboarding/store';
import type { FitnessProfileInput, GoalInput } from '../onboarding/types';
import { buildPlanUpdatePreview } from './requirements';
import type { PlanUpdateApplied, PlanUpdatePreview } from './types';

export type PlanUpdateErrorCode = 'missing_plan' | 'no_baseline' | 'compute' | 'save';

export class PlanUpdateError extends Error {
  readonly code: PlanUpdateErrorCode;

  constructor(code: PlanUpdateErrorCode, message: string) {
    super(message);
    this.name = 'PlanUpdateError';
    this.code = code;
  }
}

export interface PlanUpdatePreviewResult {
  readonly records: WizardRecords;
  readonly preview: PlanUpdatePreview;
}

export async function loadPlanUpdateRecords(services: AppServices): Promise<WizardRecords> {
  return loadWizardRecords(services);
}

function newPlanId(nowIso: string): string {
  return createUlid(Date.parse(nowIso), (count) =>
    globalThis.crypto.getRandomValues(new Uint8Array(count)),
  );
}

/** Compute the preview from the saved records without writing anything. */
export async function previewPlanUpdate(
  services: AppServices,
  goal: GoalInput,
  profile: FitnessProfileInput,
): Promise<PlanUpdatePreviewResult | null> {
  const records = await loadWizardRecords(services);

  if (records.plan === null) {
    return null;
  }

  let preview: PlanUpdatePreview | null;

  try {
    preview = buildPlanUpdatePreview({
      records,
      goal,
      profile,
      today: localToday(services),
    });
  } catch {
    throw new PlanUpdateError('compute', 'The plan changes could not be computed.');
  }

  if (preview === null) {
    return null;
  }

  return { records, preview };
}

async function rollbackGoal(services: AppServices, records: WizardRecords, written: Goal) {
  try {
    if (records.goal === null) {
      await services.adapter.delete('profile', written.id);
    } else {
      await writeGoalRecord(services, goalInputFromRecord(records.goal), records.goal);
    }
  } catch {
    // Best-effort rollback; the original error is reported.
  }
}

async function rollbackProfile(
  services: AppServices,
  records: WizardRecords,
  written: FitnessProfile,
) {
  try {
    if (records.profile === null) {
      await services.adapter.delete('profile', written.id);
    } else {
      await writeProfileRecord(services, profileInputFromRecord(records.profile), records.profile);
    }
  } catch {
    // Best-effort rollback; the original error is reported.
  }
}

/**
 * Apply the update: validate and compute everything first, then write the goal, the profile and a
 * new plan record (new id, version + 1; the previous plan row is kept). If any write fails, the
 * writes already made are rolled back and a `PlanUpdateError('save')` is thrown.
 */
export async function applyPlanUpdate(
  services: AppServices,
  goal: GoalInput,
  profile: FitnessProfileInput,
): Promise<PlanUpdateApplied> {
  const records = await loadWizardRecords(services);

  if (records.plan === null) {
    throw new PlanUpdateError('missing_plan', 'There is no existing plan to update.');
  }

  const today = localToday(services);
  let preview: PlanUpdatePreview | null;

  try {
    preview = buildPlanUpdatePreview({ records, goal, profile, today });
  } catch {
    throw new PlanUpdateError('compute', 'The plan changes could not be computed.');
  }

  if (preview === null) {
    throw new PlanUpdateError('no_baseline', 'Add a usable run result before updating the plan.');
  }

  const nowIso = services.now();
  let nextPlan: Plan;

  try {
    nextPlan = planSchema.parse({
      ...preview.nextPlan,
      id: newPlanId(nowIso),
      createdAt: nowIso,
      updatedAt: nowIso,
      deletedAt: null,
    });
  } catch {
    throw new PlanUpdateError('compute', 'The new plan could not be prepared.');
  }

  let writtenGoal: Goal | null = null;
  let writtenProfile: FitnessProfile | null = null;

  try {
    writtenGoal = await writeGoalRecord(services, goal, records.goal);
    writtenProfile = await writeProfileRecord(services, profile, records.profile);
    const storedPlan = await writePlanRecord(services, nextPlan);

    return { goal: writtenGoal, profile: writtenProfile, plan: storedPlan };
  } catch {
    if (writtenProfile !== null) {
      await rollbackProfile(services, records, writtenProfile);
    }
    if (writtenGoal !== null) {
      await rollbackGoal(services, records, writtenGoal);
    }

    throw new PlanUpdateError('save', 'The plan update could not be saved. Nothing was changed.');
  }
}
