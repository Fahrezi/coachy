import { computeReadiness, type EvaluateContext } from '@coach/coach-engine';
import { selectBaselineVdot, trainingPaces } from '@coach/fitness';
import { describe, expect, it } from 'vitest';

import {
  TEST_NOW,
  TEST_TODAY,
  createSeededServices,
  makeActivity,
  makeAdjustment,
  makeAdvice,
  makePlan,
  makeProfile,
  makeRunReview,
  sid,
} from '../dashboard/fixtures';
import {
  ACTIVITY_WINDOW_DAYS,
  EngineContextError,
  RUN_REVIEW_WINDOW_DAYS,
  STRENGTH_WINDOW_DAYS,
  buildAdjustmentContext,
  buildEvaluateContext,
  engineContextStatus,
  hasEngineInputs,
  loadEngineRecords,
  templateForPlan,
  withinTrailingDays,
} from './context';

describe('buildEvaluateContext (REQ-F03-1, AC-F03-1)', () => {
  it('builds the exact EvaluateContext shape from local records only', async () => {
    const { services } = createSeededServices({ runReviews: [makeRunReview()] });
    const loaded = await loadEngineRecords(services);

    expect(hasEngineInputs(loaded)).toBe(true);

    const context = buildEvaluateContext(services, loaded);

    const baseline = selectBaselineVdot(loaded.profile?.results ?? [], TEST_TODAY);
    expect(baseline).not.toBeNull();
    expect(context.activities).toHaveLength(1);
    expect(Object.keys(context).sort()).toStrictEqual([
      'activities',
      'fitness',
      'goal',
      'now',
      'plan',
      'profile',
      'recentAdvice',
      'runReviews',
      'strength',
    ]);
    expect(context.profile).toStrictEqual(loaded.profile);
    expect(context.goal).toStrictEqual(loaded.goal);
    expect(context.plan).toStrictEqual(loaded.plan);
    expect(context.now).toBe(TEST_NOW);
    expect(context.fitness.baseline).toStrictEqual(baseline);
    expect(context.fitness.paces).toStrictEqual(trainingPaces((baseline as { vdot: number }).vdot));
    expect(context.runReviews).toHaveLength(1);
    expect(context.strength).toStrictEqual({ sessions: [], reviews: [], followUps: [] });
    expect(context.recentAdvice).toStrictEqual([]);
  });

  it('keeps activities and run reviews of the last 12 weeks and drops older ones', async () => {
    const recent = makeActivity({
      id: sid(201),
      localDate: '2026-12-01',
      startTime: '2026-12-01T23:00:00.000Z',
    });
    const insideBoundary = makeActivity({
      id: sid(202),
      localDate: '2026-09-13',
      startTime: '2026-09-13T23:00:00.000Z',
    });
    const tooOld = makeActivity({
      id: sid(203),
      localDate: '2026-09-12',
      startTime: '2026-09-12T23:00:00.000Z',
    });
    const { services } = createSeededServices({
      activities: [recent, insideBoundary, tooOld],
      runReviews: [
        makeRunReview({ id: sid(301), sessionDate: '2026-09-13', activityId: null }),
        makeRunReview({ id: sid(302), sessionDate: '2026-09-12', activityId: null }),
      ],
    });

    const context: EvaluateContext = buildEvaluateContext(
      services,
      await loadEngineRecords(services),
    );

    expect(context.activities.map((activity) => activity.id)).toStrictEqual([sid(201), sid(202)]);
    expect(context.runReviews.map((review) => review.id)).toStrictEqual([sid(301)]);
    expect(withinTrailingDays('2026-09-13', TEST_TODAY, 84)).toBe(true);
    expect(withinTrailingDays('2026-09-12', TEST_TODAY, 84)).toBe(false);
  });

  it('keeps strength records of the last 4 weeks only', async () => {
    const { services, fake } = createSeededServices();
    fake.seed('strengthReviews', {
      id: sid(311),
      schemaVersion: 1,
      createdAt: '2026-11-20T02:00:00.000Z',
      updatedAt: '2026-11-20T02:00:00.000Z',
      deletedAt: null,
      plannedSessionId: null,
      date: '2026-11-20',
      template: 'A',
      exercises: [],
      strengthFeel: 3,
      rpe: 6,
      challenges: [],
      painLabel: 'none',
      pain: [],
      painLevel: 'none',
      reviewedAt: '2026-11-20T02:00:00.000Z',
      lateByHours: 0,
    });
    fake.seed('strengthReviews', {
      id: sid(312),
      schemaVersion: 1,
      createdAt: '2026-10-01T02:00:00.000Z',
      updatedAt: '2026-10-01T02:00:00.000Z',
      deletedAt: null,
      plannedSessionId: null,
      date: '2026-10-01',
      template: 'A',
      exercises: [],
      strengthFeel: 3,
      rpe: 6,
      challenges: [],
      painLabel: 'none',
      pain: [],
      painLevel: 'none',
      reviewedAt: '2026-10-01T02:00:00.000Z',
      lateByHours: 0,
    });

    const context = buildEvaluateContext(services, await loadEngineRecords(services));

    expect(context.strength.reviews.map((review) => review.id)).toStrictEqual([sid(311)]);
  });

  it('passes the most recent stored advice as recentAdvice (newest first, rule ids only)', async () => {
    const older = makeAdvice({ id: sid(401), date: '2026-12-01', ruleId: 'R09' });
    const newer = makeAdvice({ id: sid(402), date: '2026-12-05', ruleId: 'R01' });
    const { services } = createSeededServices({ advice: [older, newer] });

    const context = buildEvaluateContext(services, await loadEngineRecords(services));

    expect(context.recentAdvice).toStrictEqual([
      { ruleId: 'R01', date: '2026-12-05', key: null },
      { ruleId: 'R09', date: '2026-12-01', key: null },
    ]);
  });

  it('throws EngineContextError missing_inputs without profile, goal or plan (no partial context)', async () => {
    const { services } = createSeededServices({ plan: null });
    const loaded = await loadEngineRecords(services);

    expect(hasEngineInputs(loaded)).toBe(false);
    expect(engineContextStatus(services, loaded)).toBe('missing_inputs');
    expect(() => buildEvaluateContext(services, loaded)).toThrow(EngineContextError);
    try {
      buildEvaluateContext(services, loaded);
    } catch (caught) {
      expect(caught instanceof EngineContextError ? caught.reason : null).toBe('missing_inputs');
    }
  });

  it('throws EngineContextError no_baseline when no race result yields a VDOT', async () => {
    const { services } = createSeededServices({
      profile: makeProfile({ results: [] }),
    });
    const loaded = await loadEngineRecords(services);

    expect(engineContextStatus(services, loaded)).toBe('no_baseline');
    expect(() => buildEvaluateContext(services, loaded)).toThrow(EngineContextError);
  });

  it('ignores malformed stored records instead of crashing', async () => {
    const { services, fake } = createSeededServices();
    fake.seed('activities', { id: sid(900), distanceM: 'not-a-number' });
    fake.seed('advice', { id: sid(901), source: 'engine', ruleId: null });
    fake.seed('adjustments', { id: sid(902), type: 'unknown_type' });

    const loaded = await loadEngineRecords(services);

    expect(loaded.activities).toHaveLength(1);
    expect(loaded.advice).toStrictEqual([]);
    expect(loaded.adjustments).toStrictEqual([]);
  });

  it('exposes the documented window constants', () => {
    expect([ACTIVITY_WINDOW_DAYS, RUN_REVIEW_WINDOW_DAYS, STRENGTH_WINDOW_DAYS]).toStrictEqual([
      84, 84, 28,
    ]);
  });
});

describe('templateForPlan (recorded assumption: no template is stored)', () => {
  it('returns the built-in template when the plan names it and null otherwise', () => {
    const matching = templateForPlan(makePlan());
    expect(matching?.id).toBe('marathon-2day-v1');

    const plan = makePlan();
    expect(templateForPlan({ ...plan, templateId: 'uploaded-template' })).toBeNull();
  });
});

describe('buildAdjustmentContext (REQ-F03-4)', () => {
  it('adds readiness, the applied adjustments (minus the one being applied) and the template', async () => {
    const applied = makeAdjustment('reduce_volume', {
      id: sid(500),
      status: 'accepted',
      appliedAt: '2026-12-01T05:00:00.000Z',
    });
    const proposed = makeAdjustment('adjust_pace', { id: sid(502), ruleId: 'R05' });
    const { services } = createSeededServices({ adjustments: [applied, proposed] });
    const loaded = await loadEngineRecords(services);

    const base = buildEvaluateContext(services, loaded);
    const context = buildAdjustmentContext(services, loaded, applied.id);

    expect(context.readiness).toStrictEqual(computeReadiness(base));
    // Proposed rows never count as applied changes; the excluded applied row is dropped too.
    expect(context.existingAdjustments).toStrictEqual([]);
    expect(
      buildAdjustmentContext(services, loaded).existingAdjustments.map((item) => item.id),
    ).toStrictEqual([applied.id]);
    expect(context.template?.id).toBe('marathon-2day-v1');
    expect(context.now).toBe(base.now);
    expect(context.plan).toStrictEqual(base.plan);
  });
});
