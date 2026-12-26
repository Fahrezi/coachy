import { summarizePlanRequirements, volumeReadiness, type VolumeReadiness } from '@coach/fitness';
import type { Plan, Template } from '@coach/shared';

import { nextPlanWeekStart, regenerateFutureWeeks } from '../../../../packages/planner/src/index';
import { loadBuiltinTemplate } from '../onboarding/builtinTemplates';
import { weeksAvailableFor } from '../onboarding/dates';
import type { WizardRecords } from '../onboarding/store';
import type { FitnessProfileInput, GoalInput } from '../onboarding/types';
import type { PlanUpdatePreview } from './types';

export interface BuildPlanUpdatePreviewInput {
  readonly records: WizardRecords;
  readonly goal: GoalInput;
  readonly profile: FitnessProfileInput;
  /** Local calendar date `YYYY-MM-DD`. */
  readonly today: string;
  readonly template?: Template;
}

function maxLongRunKm(plan: Plan): number {
  let peak = 0;

  for (const week of plan.weeks) {
    for (const session of week.sessions) {
      if (session.slot === 'long') {
        peak = Math.max(peak, session.plannedDistanceM / 1000);
      }
    }
  }

  return peak;
}

function computeReadiness(
  nextPlan: Plan,
  profile: FitnessProfileInput,
  template: Template,
  weeksAvailable: number,
): VolumeReadiness | null {
  const peakWeeklyKm = nextPlan.weeks.reduce((peak, week) => Math.max(peak, week.plannedKm), 0);
  const peakLongRunKm = maxLongRunKm(nextPlan);

  if (peakWeeklyKm <= 0 || peakLongRunKm <= 0) {
    return null;
  }

  const firstWeekKm = nextPlan.weeks[0]?.plannedKm ?? 0;
  const stepKm = template.progression.long.stepKm;

  try {
    return volumeReadiness(
      {
        avgWeeklyKm4w: Math.max(profile.avgWeeklyKm4w, firstWeekKm),
        longestRecentRunKm: profile.longestRecentRunKm,
      },
      {
        maxWeeklyIncreasePct: template.constraints.maxWeeklyIncreasePct,
        allowLongRunShareAbove: template.constraints.allowLongRunShareAbove,
        maxLongRunKm: template.constraints.maxLongRunKm,
        peakWeeklyKm,
        peakLongRunKm,
        longRunStepKm: stepKm > 0 ? stepKm : 1,
      },
      Math.min(weeksAvailable, template.weeks.max),
    );
  } catch {
    return null;
  }
}

/**
 * Build the full Plan Update preview from already-validated goal/profile inputs and the saved
 * records: fitness requirements, volume readiness, future-week plan and diff. No I/O; returns
 * `null` when there is no existing plan or no usable baseline result.
 *
 * @throws {RangeError} when the race date falls before the next plan week or the planner/model
 * rejects the inputs.
 */
export function buildPlanUpdatePreview(
  input: BuildPlanUpdatePreviewInput,
): PlanUpdatePreview | null {
  const { records, goal, profile, today } = input;

  if (records.plan === null) {
    return null;
  }

  const template = input.template ?? loadBuiltinTemplate();
  const futureStart = nextPlanWeekStart(today);
  const weeksAvailable = weeksAvailableFor(futureStart, goal.raceDate);

  if (weeksAvailable < 1) {
    throw new RangeError('The race date falls before the next plan week');
  }

  const fitness = summarizePlanRequirements({
    profile,
    goal,
    weeksAvailable,
    today,
  });

  if (fitness === null) {
    return null;
  }

  const { plan: nextPlan, diff } = regenerateFutureWeeks({
    existingPlan: records.plan,
    template,
    profile,
    goal,
    vdotInfo: {
      currentVdot: fitness.baseline.vdot,
      confidence: fitness.baseline.confidence,
    },
    today,
  });

  return {
    fitness,
    readiness: computeReadiness(nextPlan, profile, template, weeksAvailable),
    compressedPlan: weeksAvailable < template.weeks.min,
    nextPlan,
    diff,
  };
}
