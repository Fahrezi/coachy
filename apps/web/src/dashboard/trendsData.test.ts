import { describe, expect, it } from 'vitest';

import { trainingPaces, vdotFromResult } from '@coach/fitness';
import {
  activitySchema,
  runReviewSchema,
  strengthReviewSchema,
  type Activity,
  type RunReview,
  type StrengthReview,
} from '@coach/shared';

import {
  buildTrendsModel,
  challengeFrequency,
  easyPacePoints,
  feltRpeModel,
  groupPainEntries,
  painEntryRows,
  painTimelines,
  vdotHistory,
  weeklyVolumes,
} from './trendsData';
import {
  createSeededServices,
  makeActivity,
  makePlan,
  makeProfile,
  sid,
  TEST_TODAY,
} from './fixtures';
import { loadDashboardRecords } from './records';

function makeRunReview(overrides: Partial<RunReview> = {}): RunReview {
  return runReviewSchema.parse({
    id: sid(701),
    schemaVersion: 1,
    createdAt: '2026-12-01T12:00:00.000Z',
    updatedAt: '2026-12-01T12:00:00.000Z',
    deletedAt: null,
    plannedSessionId: null,
    activityId: null,
    sessionDate: '2026-12-01',
    reviewedAt: '2026-12-01T12:00:00.000Z',
    lateByHours: 0,
    feltStrength: 3,
    rpe: 6,
    painLabel: 'none',
    pain: [],
    painLevel: 'none',
    challenges: [],
    ...overrides,
  });
}

function makeStrengthReview(overrides: Partial<StrengthReview> = {}): StrengthReview {
  return strengthReviewSchema.parse({
    id: sid(801),
    schemaVersion: 1,
    createdAt: '2026-12-01T12:00:00.000Z',
    updatedAt: '2026-12-01T12:00:00.000Z',
    deletedAt: null,
    plannedSessionId: null,
    date: '2026-12-01',
    template: 'A',
    exercises: [],
    strengthFeel: 4,
    rpe: 7,
    challenges: [],
    painLabel: 'none',
    pain: [],
    painLevel: 'none',
    reviewedAt: '2026-12-01T12:00:00.000Z',
    lateByHours: 0,
    ...overrides,
  });
}

describe('weeklyVolumes and easy pace (REQ-F04-5)', () => {
  it('compares planned km and longest run with the activities of each week', () => {
    const plan = makePlan();
    const activity = makeActivity({
      localDate: '2026-12-02',
      startTime: '2026-12-02T23:00:00.000Z',
      distanceM: 25_000,
    });
    const volumes = weeklyVolumes(plan, [activity]);
    const week5 = volumes.find((week) => week.weekNo === 5);

    expect(volumes).toHaveLength(plan.weeks.length);
    expect(week5?.plannedKm).toBe(20);
    expect(week5?.actualKm).toBe(25);
    expect(week5?.actualLongM).toBe(25_000);
    expect(week5?.plannedLongM).toBeGreaterThan(0);
    expect(volumes.find((week) => week.weekNo === 1)?.actualLongM).toBeNull();
    expect(weeklyVolumes(null, [activity])).toStrictEqual([]);
  });

  it('keeps only activities inside the derived easy range', () => {
    const paces = trainingPaces(40);
    const inside = makeActivity({
      id: sid(711),
      localDate: '2026-12-01',
      distanceM: 10_000,
      movingTimeS: Math.round((10_000 / 1000) * ((paces.easyFast + paces.easySlow) / 2)),
    });
    const fast = makeActivity({
      id: sid(712),
      localDate: '2026-12-02',
      distanceM: 10_000,
      movingTimeS: Math.round((10_000 / 1000) * (paces.easyFast - 30)),
    });

    const points = easyPacePoints([fast, inside], paces);

    expect(points).toHaveLength(1);
    expect(points[0]?.date).toBe('2026-12-01');
    expect(easyPacePoints([inside], null)).toStrictEqual([]);
  });
});

describe('VDOT history (REQ-F04-5)', () => {
  it('computes VDOT from stored results with the fitness package and keeps the highest per date', () => {
    const profile = makeProfile({
      results: [
        { distance_m: 5000, time_s: 1200, date: '2026-11-20', allOut: true },
        { distance_m: 10_000, time_s: 2400, date: '2026-10-01', allOut: true },
      ],
    });
    const history = vdotHistory(profile);

    expect(history.map((point) => point.date)).toStrictEqual(['2026-10-01', '2026-11-20']);
    expect(history[0]?.vdot).toBeCloseTo(vdotFromResult(10_000, 2400), 10);
    expect(history[1]?.vdot).toBeCloseTo(vdotFromResult(5000, 1200), 10);
    expect(vdotHistory(null)).toStrictEqual([]);
  });
});

describe('7E challenge frequency (REQ-F04-6)', () => {
  it('counts run and strength challenges inside the trailing 6-week window with labels', () => {
    const inWindow = makeRunReview({
      id: sid(720),
      sessionDate: '2026-11-20',
      challenges: ['legs_heavy'],
    });
    const inWindowSecond = makeRunReview({
      id: sid(725),
      sessionDate: '2026-11-22',
      challenges: ['legs_heavy'],
    });
    const far = makeRunReview({
      id: sid(721),
      sessionDate: '2026-09-01',
      challenges: ['mental'],
    });
    const deleted = makeRunReview({
      id: sid(722),
      sessionDate: '2026-11-21',
      deletedAt: '2026-11-22T00:00:00.000Z',
      challenges: ['mental'],
    });
    const strength = makeStrengthReview({
      id: sid(730),
      date: '2026-12-01',
      challenges: ['low_energy'],
    });

    const frequency = challengeFrequency(
      [inWindow, inWindowSecond, far, deleted],
      [strength],
      TEST_TODAY,
    );

    expect(frequency.reviewCount).toBe(3);
    expect(frequency.entries).toStrictEqual([
      { kind: 'run', id: 'legs_heavy', label: 'Legs felt heavy', count: 2 },
      { kind: 'strength', id: 'low_energy', label: 'Low energy', count: 1 },
    ]);
  });
});

describe('7E pain map (REQ-F04-6)', () => {
  const painRun = makeRunReview({
    id: sid(740),
    sessionDate: '2026-12-01',
    painLabel: 'pain',
    painLevel: 'pain',
    pain: [
      { area: 'knee', side: 'left', severity: 5, effect: 'none' },
      { area: 'knee', side: 'right', severity: 2, effect: 'none' },
      { area: 'quad', side: 'left', severity: 2, character: 'sharp', effect: 'none' },
    ],
  });

  it('derives the pain level per entry and groups by area and side in enum order', () => {
    const rows = painEntryRows([painRun], []);

    expect(rows.map((row) => row.derivedLevel)).toStrictEqual(['pain', 'niggle', 'pain']);
    const groups = groupPainEntries(rows);

    expect(groups.map((group) => `${group.area}|${group.side}`)).toStrictEqual([
      'knee|left',
      'knee|right',
      'quad|left',
    ]);
    expect(groups[0]?.entries).toHaveLength(1);
    expect(groups[1]?.entries[0]?.severity).toBe(2);
    const timelines = painTimelines(rows);
    expect(timelines.map((timeline) => timeline.area)).toStrictEqual(['knee', 'quad']);
    expect(timelines[0]?.points).toHaveLength(2);
  });

  it('keeps a niggle and a pain boundary distinct', () => {
    const niggle = makeRunReview({
      id: sid(741),
      painLabel: 'niggle',
      painLevel: 'niggle',
      pain: [{ area: 'calf', side: 'both', severity: 2, effect: 'none' }],
    });

    expect(painEntryRows([niggle], [])[0]?.derivedLevel).toBe('niggle');
  });
});

describe('7E felt strength and RPE series (REQ-F04-6)', () => {
  it('keeps run reviews and strength reviews in separate series and ignores deleted rows', () => {
    const run = makeRunReview({
      id: sid(750),
      sessionDate: '2026-12-01',
      feltStrength: 4,
      rpe: 7,
    });
    const deletedRun = makeRunReview({
      id: sid(751),
      sessionDate: '2026-12-02',
      deletedAt: '2026-12-03T00:00:00.000Z',
    });
    const strength = makeStrengthReview({
      id: sid(752),
      date: '2026-12-02',
      strengthFeel: 5,
      rpe: 8,
    });

    const model = feltRpeModel([run, deletedRun], [strength]);

    expect(model.runFelt).toStrictEqual([{ date: '2026-12-01', value: 4 }]);
    expect(model.runRpe).toStrictEqual([{ date: '2026-12-01', value: 7 }]);
    expect(model.strengthFelt).toStrictEqual([{ date: '2026-12-02', value: 5 }]);
    expect(model.latestFelt).toBe(4);
    expect(model.latestRpe).toBe(7);
    expect(model.runReviewCount).toBe(1);
    expect(model.strengthReviewCount).toBe(1);
  });
});

describe('Trends readiness (REQ-F04-5, REQ-F04-6)', () => {
  it('computes readiness with the shared context builder and a weekly history', async () => {
    const { services } = createSeededServices();
    const records = await loadDashboardRecords(services);
    const model = buildTrendsModel(services, records);

    expect(model.readiness.current).not.toBeNull();
    expect(['green', 'amber', 'red']).toContain(model.readiness.current?.status);
    expect(model.readiness.history.length).toBeGreaterThan(0);
    const { counts, history } = model.readiness;
    expect(counts.green + counts.amber + counts.red).toBe(history.length);
    expect(model.today).toBe(TEST_TODAY);
    expect(model.records.activities.length).toBeGreaterThan(0);
  });

  it('returns an empty readiness model without a profile, goal or plan', async () => {
    const { services } = createSeededServices({ profile: null, goal: null, plan: null });
    const records = await loadDashboardRecords(services);
    const model = buildTrendsModel(services, records);

    expect(model.readiness.current).toBeNull();
    expect(model.readiness.history).toStrictEqual([]);
    expect(model.volumes).toStrictEqual([]);
  });

  it('counts malformed stored rows instead of crashing', async () => {
    const { services, fake } = createSeededServices();
    fake.seed('activities', { id: sid(999), deletedAt: null, broken: true });
    const records = await loadDashboardRecords(services);

    expect(records.skipped).toBe(1);
    expect(
      records.activities.every((activity: Activity) => activitySchema.safeParse(activity).success),
    ).toBe(true);
  });
});
