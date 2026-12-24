import type { FitnessProfile, Goal } from '@coach/shared';

import type { AppServices } from '../app/services';
import { writeGoalRecord, writeProfileRecord } from './store';
import type { FitnessProfileInput, GoalInput } from './types';

/**
 * The Appendix A demo profile (REQ-F02-9).
 *
 * Synthetic example values, not the Phase 11 generator: the owner's goal, one half-marathon
 * result, longest run, weekly volume, experience, injuries and availability. The UI labels the
 * action and the loaded state as "Demo".
 */
export const demoProfileFixture: {
  readonly goal: GoalInput;
  readonly profile: FitnessProfileInput;
} = {
  goal: {
    distance_m: 42195,
    time_s: 14400,
    raceDate: '2027-06-20',
  },
  profile: {
    results: [
      {
        distance_m: 21097.5,
        time_s: 8542,
        date: '2026-08-23',
        allOut: true,
      },
    ],
    longestRecentRunKm: 12,
    avgWeeklyKm4w: 20,
    runsPerWeek: 2,
    runDays: ['sat', 'sun'],
    strengthDays: ['mon', 'wed', 'thu'],
    experienceMonths: 7,
    injuryHistory: 'none',
  },
};

export function cloneDemoGoal(): GoalInput {
  return { ...demoProfileFixture.goal };
}

export function cloneDemoProfile(): FitnessProfileInput {
  return {
    ...demoProfileFixture.profile,
    results: demoProfileFixture.profile.results.map((result) => ({ ...result })),
    runDays: [...demoProfileFixture.profile.runDays],
    strengthDays: [...demoProfileFixture.profile.strengthDays],
  };
}

/** Save the demo goal and profile as normal validated records (REQ-F02-9). */
export async function saveDemoProfile(
  services: AppServices,
  existing: { goal: Goal | null; profile: FitnessProfile | null } = {
    goal: null,
    profile: null,
  },
): Promise<{ goal: Goal; profile: FitnessProfile }> {
  const goal = await writeGoalRecord(services, cloneDemoGoal(), existing.goal);
  const profile = await writeProfileRecord(services, cloneDemoProfile(), existing.profile);

  return { goal, profile };
}
