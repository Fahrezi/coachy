import { describe, expect, it } from 'vitest';

import type { StorageAdapter } from '@coach/storage';

import { loadPlanRows } from '../advice/context';
import {
  TEST_TODAY,
  createSeededServices,
  makeGoal,
  makePlan,
  makeProfile,
  sid,
} from '../dashboard/fixtures';
import {
  goalInputFromRecord,
  loadWizardRecords,
  profileInputFromRecord,
} from '../onboarding/store';
import { PlanUpdateError, applyPlanUpdate, previewPlanUpdate } from './service';

function ownerInputs() {
  const goal = makeGoal({ distance_m: 42_195, time_s: 14_400, raceDate: '2027-06-28' });
  const profile = makeProfile({
    results: [{ distance_m: 21_097.5, time_s: 8_542, date: '2026-11-20', allOut: true }],
    longestRecentRunKm: 12,
    avgWeeklyKm4w: 20,
    runsPerWeek: 2,
    runDays: ['sat', 'sun'],
    strengthDays: ['mon', 'wed', 'thu'],
    experienceMonths: 7,
    injuryHistory: 'none',
  });

  return {
    goalRecord: goal,
    profileRecord: profile,
    goal: goalInputFromRecord(goal),
    profile: profileInputFromRecord(profile),
  };
}

describe('plan update preview service', () => {
  it('computes a preview without writing anything', async () => {
    const { goal, profile } = ownerInputs();
    const { services, fake } = createSeededServices();

    const result = await previewPlanUpdate(services, goal, profile);

    expect(result).not.toBeNull();
    expect(result?.preview.fitness.weeksAvailable).toBe(30);
    expect(result?.preview.fitness.feasibility.label).toBe('ambitious');
    expect(result?.preview.diff.changedWeeks.length).toBeGreaterThan(0);
    expect(fake.writes).toHaveLength(0);
  });

  it('returns null without an existing plan', async () => {
    const { goal, profile } = ownerInputs();
    const { services } = createSeededServices({ plan: null });

    expect(await previewPlanUpdate(services, goal, profile)).toBeNull();
  });

  it('wraps an invalid race date or computation failure as a compute PlanUpdateError', async () => {
    const { goal, profile } = ownerInputs();
    const { services } = createSeededServices();

    await expect(
      previewPlanUpdate(services, { ...goal, raceDate: '2026-12-06' }, profile),
    ).rejects.toMatchObject({ name: 'PlanUpdateError', code: 'compute' });
  });
});

describe('applyPlanUpdate', () => {
  it('writes the goal, profile and a new plan version while keeping frozen weeks and the old plan', async () => {
    const { goal, profile, goalRecord, profileRecord } = ownerInputs();
    const existingPlan = makePlan();
    const { services, fake } = createSeededServices({ plan: existingPlan });

    const applied = await applyPlanUpdate(services, goal, profile);

    expect(applied.goal.distance_m).toBe(goalRecord.distance_m);
    expect(applied.goal.time_s).toBe(goalRecord.time_s);
    expect(applied.goal.raceDate).toBe(goalRecord.raceDate);
    expect(applied.profile.results).toStrictEqual(profileRecord.results);
    expect(applied.plan.version).toBe(existingPlan.version + 1);
    expect(applied.plan.id).not.toBe(existingPlan.id);
    expect(applied.plan.templateId).toBe(existingPlan.templateId);

    const planRows = fake.rows.get('plans') ?? [];
    expect(planRows).toHaveLength(2);
    expect(planRows.map((row) => row['version']).sort()).toStrictEqual([1, 2]);
    const oldRow = planRows.find((row) => row['id'] === existingPlan.id);
    expect(oldRow?.['weeks']).toStrictEqual(existingPlan.weeks);

    const frozen = existingPlan.weeks.filter((week) => week.startDate <= TEST_TODAY);
    for (const week of frozen) {
      expect(
        applied.plan.weeks.find((candidate) => candidate.weekNo === week.weekNo),
      ).toStrictEqual(week);
    }
    expect(applied.plan.weeks.length).toBeGreaterThan(frozen.length);
    expect(applied.plan.weeks.filter((week) => week.startDate > TEST_TODAY).length).toBeGreaterThan(
      0,
    );

    const records = await loadWizardRecords(services);
    expect(records.goal?.time_s).toBe(goal.time_s);
    expect(records.profile?.results[0]?.time_s).toBe(8_542);
    expect(records.plan?.id).toBe(applied.plan.id);
    expect((await loadPlanRows(services)).map((plan) => plan.version)).toStrictEqual([2, 1]);
  });

  it('does not mutate the existing records or write anything on preview', async () => {
    const { goal, profile } = ownerInputs();
    const existingPlan = makePlan();
    const { services, fake } = createSeededServices({ plan: existingPlan });
    const snapshot = JSON.stringify(existingPlan);

    await previewPlanUpdate(services, goal, profile);

    expect(fake.writes).toHaveLength(0);
    expect(JSON.stringify(existingPlan)).toBe(snapshot);
  });

  it('rejects with missing_plan and no_baseline codes', async () => {
    const { goal, profile } = ownerInputs();
    const missingPlan = createSeededServices({ plan: null });
    await expect(applyPlanUpdate(missingPlan.services, goal, profile)).rejects.toMatchObject({
      name: 'PlanUpdateError',
      code: 'missing_plan',
    });

    const noBaselineProfile = { ...profile, results: [] };
    const noBaseline = createSeededServices();
    await expect(
      applyPlanUpdate(noBaseline.services, goal, noBaselineProfile),
    ).rejects.toMatchObject({ name: 'PlanUpdateError', code: 'no_baseline' });
    expect(noBaseline.fake.writes).toHaveLength(0);
  });

  it('rolls back the goal and profile when the plan write fails', async () => {
    const { goal, profile } = ownerInputs();
    const existingPlan = makePlan();
    const { services, fake } = createSeededServices({ plan: existingPlan });
    const baseAdapter = services.adapter;
    const failingAdapter = {
      ...baseAdapter,
      write: async (
        collection: Parameters<StorageAdapter['write']>[0],
        record: Parameters<StorageAdapter['write']>[1],
      ) => {
        if (collection === 'plans') {
          throw new Error('disk full');
        }
        return baseAdapter.write(collection, record);
      },
    } as StorageAdapter;
    const failingServices = { ...services, adapter: failingAdapter };

    await expect(applyPlanUpdate(failingServices, goal, profile)).rejects.toBeInstanceOf(
      PlanUpdateError,
    );

    const records = await loadWizardRecords(services);
    expect(records.goal?.time_s).toBe(makeGoal().time_s);
    expect(records.goal?.raceDate).toBe(makeGoal().raceDate);
    expect(records.profile?.results[0]?.time_s).toBe(makeProfile().results[0]?.time_s);
    expect(records.profile?.avgWeeklyKm4w).toBe(makeProfile().avgWeeklyKm4w);
    expect(records.plan?.id).toBe(existingPlan.id);
    expect(records.plan?.version).toBe(existingPlan.version);

    const liveProfileRows = (fake.rows.get('profile') ?? []).filter(
      (row) => row['deletedAt'] === null,
    );
    expect(liveProfileRows).toHaveLength(2);
    expect(fake.rows.get('plans')).toHaveLength(1);
  });

  it('writes nothing when the first write fails', async () => {
    const { goal, profile } = ownerInputs();
    const { services, fake } = createSeededServices({ failWrites: new Error('offline') });

    await expect(applyPlanUpdate(services, goal, profile)).rejects.toMatchObject({
      name: 'PlanUpdateError',
      code: 'save',
    });

    expect(fake.writes).toHaveLength(0);
    const records = await loadWizardRecords(services);
    expect(records.plan?.id).toBe(sid(3));
    expect(records.goal?.raceDate).toBe(makeGoal().raceDate);
  });
});
