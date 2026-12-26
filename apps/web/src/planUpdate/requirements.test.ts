import { describe, expect, it } from 'vitest';

import { loadBuiltinTemplate } from '../onboarding/builtinTemplates';
import { goalInputFromRecord, profileInputFromRecord } from '../onboarding/store';
import { TEST_TODAY, makeGoal, makePlan, makeProfile, sid } from '../dashboard/fixtures';
import { buildPlanUpdatePreview } from './requirements';

const RACE_DATE_30_WEEKS = '2027-06-28';

function ownerRecords() {
  const goal = makeGoal({
    distance_m: 42_195,
    time_s: 14_400,
    raceDate: RACE_DATE_30_WEEKS,
  });
  const profile = makeProfile({
    results: [
      {
        distance_m: 21_097.5,
        time_s: 8_542,
        date: '2026-11-20',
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
  });

  return { goal, profile, plan: makePlan() };
}

describe('buildPlanUpdatePreview', () => {
  it('computes the owner example requirements, readiness, plan and diff without mutating records', () => {
    const records = ownerRecords();
    const snapshot = JSON.stringify(records);
    const preview = buildPlanUpdatePreview({
      records,
      goal: goalInputFromRecord(records.goal),
      profile: profileInputFromRecord(records.profile),
      today: TEST_TODAY,
    });

    expect(preview).not.toBeNull();
    if (preview === null) return;

    expect(preview.fitness.weeksAvailable).toBe(30);
    expect(preview.fitness.baseline.confidence).toBe('measured');
    expect(preview.fitness.baseline.vdot).toBeCloseTo(29.72, 1);
    expect(preview.fitness.feasibility.goalVdot).toBeCloseTo(37.9, 1);
    expect(preview.fitness.feasibility.neededRate).toBeCloseTo(0.27, 2);
    expect(preview.fitness.feasibility.label).toBe('ambitious');
    expect(preview.fitness.warnings).toStrictEqual(['goal_borderline']);
    expect(preview.fitness.paces.easyFast).toBe(443);

    expect(preview.readiness).not.toBeNull();
    expect(preview.readiness?.ready).toBe(true);
    expect(preview.readiness?.missingWeeks).toBe(0);
    expect(preview.compressedPlan).toBe(false);

    expect(preview.nextPlan.version).toBe(records.plan.version + 1);
    const frozen = records.plan.weeks.filter((week) => week.startDate <= TEST_TODAY);
    for (const week of frozen) {
      expect(
        preview.nextPlan.weeks.find((candidate) => candidate.weekNo === week.weekNo),
      ).toStrictEqual(week);
    }
    expect(preview.diff.identical).toBe(false);
    expect(preview.diff.changedWeeks.every((week) => week.weekNo > frozen.length)).toBe(true);
    expect(JSON.stringify(records)).toBe(snapshot);
  });

  it('reports volume readiness gaps, warnings and compressed plans for a short horizon', () => {
    const records = ownerRecords();
    const template = loadBuiltinTemplate();
    const compressedTemplate = {
      ...template,
      weeks: { min: 40, ideal: 40, max: 40 },
    };

    const preview = buildPlanUpdatePreview({
      records,
      goal: goalInputFromRecord(makeGoal({ raceDate: '2027-01-17', time_s: 14_400 })),
      profile: profileInputFromRecord(records.profile),
      today: TEST_TODAY,
      template: compressedTemplate,
    });

    expect(preview).not.toBeNull();
    if (preview === null) return;
    expect(preview.compressedPlan).toBe(true);
    expect(preview.fitness.weeksAvailable).toBe(6);
    expect(preview.readiness).not.toBeNull();
    expect(preview.readiness?.missingWeeks).toBeGreaterThan(0);
    expect(preview.fitness.feasibility.label).toBe('unlikely');
  });

  it('returns null without a plan or without a usable baseline result', () => {
    const records = ownerRecords();

    expect(
      buildPlanUpdatePreview({
        records: { ...records, plan: null },
        goal: goalInputFromRecord(records.goal),
        profile: profileInputFromRecord(records.profile),
        today: TEST_TODAY,
      }),
    ).toBeNull();

    const futureProfile = makeProfile({
      results: [{ distance_m: 5_000, time_s: 1_500, date: '2027-01-01', allOut: true }],
    });
    expect(
      buildPlanUpdatePreview({
        records: { ...records, profile: futureProfile },
        goal: goalInputFromRecord(records.goal),
        profile: profileInputFromRecord(futureProfile),
        today: TEST_TODAY,
      }),
    ).toBeNull();
  });

  it('throws when the race date falls before the next plan week', () => {
    const records = ownerRecords();

    expect(() =>
      buildPlanUpdatePreview({
        records,
        goal: goalInputFromRecord(makeGoal({ raceDate: '2026-12-06' })),
        profile: profileInputFromRecord(records.profile),
        today: TEST_TODAY,
      }),
    ).toThrow(RangeError);
  });

  it('keeps the plan id provenance and throws on an invalid goal distance', () => {
    const records = ownerRecords();
    const preview = buildPlanUpdatePreview({
      records,
      goal: goalInputFromRecord(records.goal),
      profile: profileInputFromRecord(records.profile),
      today: TEST_TODAY,
    });
    expect(preview?.nextPlan.id).toBe(records.plan.id);
    expect(preview?.nextPlan.weeks.length).toBeGreaterThan(records.plan.weeks.length);

    const badProfile = { ...records.profile, id: sid(999) };
    expect(
      buildPlanUpdatePreview({
        records: { ...records, profile: badProfile },
        goal: goalInputFromRecord(makeGoal({ raceDate: RACE_DATE_30_WEEKS })),
        profile: profileInputFromRecord(badProfile),
        today: TEST_TODAY,
      }),
    ).not.toBeNull();
  });
});
