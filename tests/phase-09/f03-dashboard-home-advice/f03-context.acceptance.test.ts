/**
 * F03 — the `EvaluateContext` builder and the `evaluate` call (AC-F03-1, AC-F03-2;
 * REQ-F03-1, REQ-F03-2; DR-110 C).
 *
 * The context is observed through the one call the card contracts: `evaluate` from
 * `@coach/coach-engine` (the barrel is pinned; a deep import would miss the spy and
 * fail these tests). `evaluate` is wrapped pass-through, so every assertion compares
 * the context the app really passes with the oracle built from the stored records
 * and the public barrels:
 *   - header identity (profile, goal, plan, `now`) and `now` from `AppServices`;
 *   - `fitness.baseline` / `fitness.paces` from `selectBaselineVdot` / `trainingPaces`
 *     at the local date of `now` — never recomputed;
 *   - the three record windows: activities 12 weeks, strength 4 weeks, run reviews
 *     12 weeks;
 *   - newest valid profile wins and a malformed row is ignored (DR-110 B);
 *   - `recentAdvice` comes from the stored advice records;
 *   - `evaluate` runs once per `runEngine`; a throwing or malformed `evaluate` writes
 *     nothing; without a profile, goal and plan no context is passed at all.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { selectBaselineVdot, trainingPaces } from '@coach/fitness';

import {
  PROFILE,
  PROFILE_NEWER_ID,
  createMemoryAdapter,
  daysBefore,
  engineExports,
  localDateOf,
  makeActivityRecord,
  makeAdviceRecord,
  makeFollowUpRecord,
  makeGoalRecord,
  makeProfileRecord,
  makeRunReviewRecord,
  makeStrengthReviewRecord,
  makeStrengthSessionRecord,
  makeTestServices,
  nowOn,
  oracleEvaluate,
  ownerPlan,
  pickToday,
  addLocalDays,
  type MemoryAdapterDouble,
  type SeedOwnerOptions,
  type TestServices,
} from './f03-fixtures';

const capture = vi.hoisted(() => ({
  calls: [] as { newActivity: unknown; context: unknown }[],
  mode: 'pass' as 'pass' | 'throw' | 'malformed',
}));

vi.mock('@coach/coach-engine', async (importOriginal) => {
  const actual = (await importOriginal()) as Record<string, unknown> & {
    evaluate: (newActivity: unknown, context: unknown) => unknown;
  };

  return {
    ...actual,
    evaluate: (newActivity: unknown, context: unknown): unknown => {
      capture.calls.push({ newActivity, context });

      if (capture.mode === 'throw') {
        throw new RangeError('QA evaluate failure');
      }

      if (capture.mode === 'malformed') {
        return { advice: 'not-an-array', adjustments: null };
      }

      return actual.evaluate(newActivity, context);
    },
  };
});

const { runEngine } = engineExports();

const ALLOWED_CONTEXT_KEYS = [
  'activities',
  'fitness',
  'goal',
  'now',
  'plan',
  'profile',
  'recentAdvice',
  'runReviews',
  'strength',
];

interface CapturedRun {
  readonly calls: readonly { newActivity: unknown; context: unknown }[];
  readonly result: Awaited<ReturnType<typeof runEngine>>;
}

async function runCapturing(
  services: TestServices,
  newActivity: Parameters<typeof runEngine>[1] = null,
): Promise<CapturedRun> {
  const before = capture.calls.length;
  const result = await runEngine(services, newActivity);

  return { calls: capture.calls.slice(before), result };
}

function contextOf(call: { newActivity: unknown; context: unknown }): Record<string, unknown> {
  const candidates = [call.context, call.newActivity].filter(
    (value) => typeof value === 'object' && value !== null,
  ) as Record<string, unknown>[];
  const context = candidates.find(
    (value) => Object.prototype.hasOwnProperty.call(value, 'profile') && 'plan' in value,
  );

  if (context === undefined) {
    throw new Error(
      `evaluate() was called without an EvaluateContext argument: ${JSON.stringify(
        candidates.map((value) => Object.keys(value)),
      )}`,
    );
  }

  return context;
}

interface TodayFixture {
  readonly adapter: MemoryAdapterDouble;
  readonly plan: ReturnType<typeof ownerPlan>;
  readonly today: string;
  readonly now: string;
  readonly services: TestServices;
}

function seedToday(options: SeedOwnerOptions = {}): TodayFixture {
  const plan = ownerPlan();
  const today = pickToday(plan).date;
  const now = nowOn(today);
  const adapter = createMemoryAdapter();
  adapter.seed('profile', makeGoalRecord(options.goalOverrides ?? {}));
  adapter.seed('profile', makeProfileRecord(options.profileOverrides ?? {}));
  adapter.seed('plans', plan);

  return { adapter, plan, today, now, services: makeTestServices(adapter.adapter, now) };
}

beforeEach(() => {
  capture.calls.length = 0;
  capture.mode = 'pass';
});

afterEach(() => {
  capture.calls.length = 0;
  capture.mode = 'pass';
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('AC-F03-1 — the EvaluateContext is built from the stored records', () => {
  it('hands evaluate the stored profile, goal, newest plan and the AppServices now', async () => {
    const { adapter, now, services } = seedToday();
    const oracle = oracleEvaluate(adapter, now);

    const run = await runCapturing(services);

    expect(run.calls).toHaveLength(1);
    const context = contextOf(run.calls[0] as { newActivity: unknown; context: unknown });

    expect(context.profile).toEqual(oracle.context.profile);
    expect(context.goal).toEqual(oracle.context.goal);
    expect(context.plan).toEqual(oracle.context.plan);
    expect(context.now).toBe(now);

    const keys = Object.keys(context);
    for (const key of [
      'profile',
      'goal',
      'fitness',
      'plan',
      'activities',
      'strength',
      'runReviews',
      'now',
    ]) {
      expect(keys, `EvaluateContext is missing ${key}`).toContain(key);
    }
    for (const key of keys) {
      expect(ALLOWED_CONTEXT_KEYS, `unexpected EvaluateContext key ${key}`).toContain(key);
    }
  });

  it('takes baseline and paces from selectBaselineVdot/trainingPaces at the local date of now', async () => {
    const { today, now, services } = seedToday();
    const baseline = selectBaselineVdot(PROFILE.results, today);

    expect(baseline).not.toBeNull();
    expect(baseline?.confidence).toBe('stale');
    expect(localDateOf(now)).toBe(today);

    const run = await runCapturing(services);
    const context = contextOf(run.calls[0] as { newActivity: unknown; context: unknown });
    const fitness = context.fitness as { baseline: unknown; paces: unknown };

    expect(fitness.baseline).toEqual(baseline);
    expect(fitness.paces).toEqual(trainingPaces((baseline as { vdot: number }).vdot));
  });

  it('windows the records: activities 12 weeks and strength 4 weeks and run reviews 12 weeks', async () => {
    const plan = ownerPlan();
    const today = pickToday(plan).date;
    const now = nowOn(today);
    const adapter = createMemoryAdapter();
    adapter.seed('profile', makeGoalRecord());
    adapter.seed('profile', makeProfileRecord({}));
    adapter.seed('plans', plan);

    const activityIn = makeActivityRecord(0, daysBefore(today, 5));
    const activityInEdge = makeActivityRecord(1, daysBefore(today, 60));
    const activityOut = makeActivityRecord(2, daysBefore(today, 100));
    const activityFarOut = makeActivityRecord(3, daysBefore(today, 150));
    for (const activity of [activityIn, activityInEdge, activityOut, activityFarOut]) {
      adapter.seed('activities', activity);
    }

    const strengthIn = makeStrengthSessionRecord(0, daysBefore(today, 5));
    const strengthOut = makeStrengthSessionRecord(1, daysBefore(today, 60));
    adapter.seed('strength', strengthIn);
    adapter.seed('strength', strengthOut);

    const strengthReviewIn = makeStrengthReviewRecord(0, daysBefore(today, 6));
    const strengthReviewOut = makeStrengthReviewRecord(1, daysBefore(today, 60));
    adapter.seed('strengthReviews', strengthReviewIn);
    adapter.seed('strengthReviews', strengthReviewOut);

    const followUpIn = makeFollowUpRecord(0, daysBefore(today, 3), strengthReviewIn.id);
    const followUpOut = makeFollowUpRecord(1, daysBefore(today, 60), strengthReviewOut.id);
    adapter.seed('followUps', followUpIn);
    adapter.seed('followUps', followUpOut);

    const reviewIn = makeRunReviewRecord(0, daysBefore(today, 20));
    const reviewOut = makeRunReviewRecord(1, daysBefore(today, 100));
    adapter.seed('runReviews', reviewIn);
    adapter.seed('runReviews', reviewOut);

    const services = makeTestServices(adapter.adapter, now);
    const run = await runCapturing(services);
    const context = contextOf(run.calls[0] as { newActivity: unknown; context: unknown });
    const strength = context.strength as {
      sessions: { id: string }[];
      reviews: { id: string }[];
      followUps: { id: string }[];
    };

    const activityIds = (context.activities as { id: string }[]).map((item) => item.id);
    expect(activityIds).toEqual(expect.arrayContaining([activityIn.id, activityInEdge.id]));
    expect(activityIds).not.toContain(activityOut.id);
    expect(activityIds).not.toContain(activityFarOut.id);
    expect(activityIds).toHaveLength(2);

    expect(strength.sessions.map((item) => item.id)).toEqual([strengthIn.id]);
    expect(strength.reviews.map((item) => item.id)).toEqual([strengthReviewIn.id]);
    expect(strength.followUps.map((item) => item.id)).toEqual([followUpIn.id]);

    const reviewIds = (context.runReviews as { id: string }[]).map((item) => item.id);
    expect(reviewIds).toEqual([reviewIn.id]);
  });

  it('picks the newest valid profile and ignores a profile row that validates as neither record', async () => {
    const plan = ownerPlan();
    const today = pickToday(plan).date;
    const now = nowOn(today);
    const adapter = createMemoryAdapter();
    adapter.seed('profile', makeGoalRecord());
    adapter.seed('profile', makeProfileRecord({}));
    adapter.seed(
      'profile',
      makeProfileRecord({
        id: PROFILE_NEWER_ID,
        createdAt: '2026-11-24T05:00:00.000Z',
        updatedAt: '2026-11-24T05:00:00.000Z',
        longestRecentRunKm: 18,
      }),
    );
    adapter.seed('profile', {
      id: '01ARZ3NDEKTSV4RRFFQ69G5F98',
      schemaVersion: 1,
      createdAt: '2026-11-26T05:00:00.000Z',
      updatedAt: '2026-11-26T05:00:00.000Z',
      deletedAt: null,
      notAGoal: true,
    });
    adapter.seed('plans', plan);

    const services = makeTestServices(adapter.adapter, now);
    const run = await runCapturing(services);
    const context = contextOf(run.calls[0] as { newActivity: unknown; context: unknown });
    const profile = context.profile as { id: string; longestRecentRunKm: number };

    expect(profile.id).toBe(PROFILE_NEWER_ID);
    expect(profile.longestRecentRunKm).toBe(18);
    expect(context.goal).toMatchObject({ distance_m: 42_195, time_s: 14_400 });
    expect((context.plan as { id: string }).id).toBe(plan.id);
  });

  it('fills recentAdvice from the stored advice records', async () => {
    const { adapter, now, services } = seedToday();
    const today = localDateOf(now);
    const stored = [
      makeAdviceRecord(0, { ruleId: 'R09', date: daysBefore(today, 1) }),
      makeAdviceRecord(1, { ruleId: 'R12', date: daysBefore(today, 2) }),
    ];
    for (const advice of stored) {
      adapter.seed('advice', advice);
    }

    const run = await runCapturing(services);
    const context = contextOf(run.calls[0] as { newActivity: unknown; context: unknown });
    const recent = (context.recentAdvice ?? []) as {
      ruleId: string;
      date: string;
      key?: unknown;
    }[];

    expect(Array.isArray(recent)).toBe(true);
    expect(recent.length).toBeGreaterThan(0);
    expect(recent.length).toBeLessThanOrEqual(stored.length);

    for (const entry of recent) {
      expect(['R09', 'R12']).toContain(entry.ruleId);
      expect(stored.map((advice) => advice.date)).toContain(entry.date);
      expect(Object.prototype.hasOwnProperty.call(entry, 'key')).toBe(true);
    }
  });
});

describe('REQ-F03-3 — evaluate runs once per runEngine with the AppServices clock', () => {
  it('calls evaluate exactly once per runEngine and re-reads now from AppServices', async () => {
    const { plan, today, now, adapter, services } = seedToday();
    const first = await runCapturing(services);

    expect(first.calls).toHaveLength(1);
    expect(contextOf(first.calls[0] as { newActivity: unknown; context: unknown }).now).toBe(now);

    const later = nowOn(addLocalDays(today, 1));
    services.setNow(later);

    const second = await runCapturing(services);

    expect(second.calls).toHaveLength(1);
    expect(contextOf(second.calls[0] as { newActivity: unknown; context: unknown }).now).toBe(
      later,
    );
    expect((adapter.rows('plans') as { id: string }[]).map((row) => row.id)).toEqual([plan.id]);
  });
});

describe('AC-F03-2 — a failing or malformed evaluate writes nothing', () => {
  it('writes no record and logs nothing when evaluate throws or returns malformed data', async () => {
    for (const mode of ['throw', 'malformed'] as const) {
      const { adapter, services } = seedToday();
      const consoleSpies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) =>
        vi.spyOn(console, method),
      );
      capture.mode = mode;
      const before = capture.calls.length;

      try {
        await runEngine(services, null);
      } catch {
        // The contract only requires that nothing is written and nothing is logged.
      }

      expect(capture.calls.length - before, `evaluate was not called in mode ${mode}`).toBe(1);
      expect(adapter.writes).toHaveLength(0);
      expect(adapter.rows('advice')).toHaveLength(0);
      expect(adapter.rows('adjustments')).toHaveLength(0);
      expect(adapter.rows('plans')).toHaveLength(1);

      for (const spy of consoleSpies) {
        expect(spy).not.toHaveBeenCalled();
      }

      capture.mode = 'pass';
      vi.restoreAllMocks();
    }
  });

  it('passes no partial context and writes nothing without a profile, goal or plan', async () => {
    const adapter = createMemoryAdapter();
    const services = makeTestServices(adapter.adapter, nowOn('2026-12-05'));

    try {
      await runEngine(services, null);
    } catch {
      // A refusing engine is acceptable; a partial context is not.
    }

    expect(capture.calls).toHaveLength(0);
    expect(adapter.writes).toHaveLength(0);
  });
});
