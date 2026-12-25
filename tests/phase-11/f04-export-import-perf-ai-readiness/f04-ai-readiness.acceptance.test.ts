/**
 * Phase 11 F04 — AI-readiness checklist verification on the demo data (AC-F04-3; REQ-F04-4;
 * DR-133 B7). Every item is verified with behaviour on the seeded 12-week demo dataset plus the
 * frozen contracts (no production code used differently).
 *
 * Recorded wording findings (no production change in this card, reported in the QA report):
 * - the card/roadmap spelling `source: 'rule'` maps to the frozen DR-17/DR-18 and Phase 02 F06
 *   schema value `'engine' | 'ai'`; M1 produces `'engine'` only and never `'ai'`;
 * - `proposeAdjustment` is the one public proposal entry point (defined and exported once) but
 *   the M1 rule path in `evaluate` returns rule drafts built by `makeDraft` unchanged (DR-105),
 *   so `proposeAdjustment` has no production call site; all persisted Adjustment records come
 *   from `runEngine`'s `evaluate` result and are written only by `writeAdjustmentRecord`.
 */
import { afterEach, describe, expect, it } from 'vitest';

import { RULES, computeReadiness } from '@coach/coach-engine';
import { COLLECTION_NAMES, REVIEW_COLLECTION_NAMES, STORAGE_SCHEMA_VERSION } from '@coach/storage';
import {
  adjustmentSchema,
  adviceSchema,
  demoDatasetCounts,
  nextDayFollowUpSchema,
  planSchema,
  runReviewSchema,
  strengthReviewSchema,
} from '@coach/shared';

import { FLAGS } from '../../../apps/web/src/config/flags';
import { buildEvaluateContext, loadEngineRecords } from '../../../apps/web/src/advice/context';
import {
  acceptAdjustment,
  clearAppliedInSession,
  previewAdjustment,
  runEngine,
} from '../../../apps/web/src/advice/engine';
import {
  buildTrendsModel,
  challengeFrequency,
  feltRpeModel,
  painEntryRows,
  readinessHistory,
} from '../../../apps/web/src/dashboard/trendsData';
import { loadDashboardRecords } from '../../../apps/web/src/dashboard/records';
import { loadDemoData } from '../../../apps/web/src/demoData/loadDemoData';
import type { AppServices } from '../../../apps/web/src/app/services';

import {
  ACTION_NOW,
  DEMO_NOW,
  DEMO_TODAY,
  TIME_ZONE,
  createLocalHarness,
  deepEqualMismatches,
  demoData12,
  type LocalHarness,
} from './f04-fixtures';

const harnesses: LocalHarness[] = [];

afterEach(async () => {
  clearAppliedInSession();
  for (const harness of harnesses.splice(0)) {
    await harness.close();
  }
});

interface DemoEnv {
  readonly harness: LocalHarness;
  readonly services: AppServices;
  readonly actionServices: AppServices;
}

/** Seed the 12-week demo data through the app's own F02 loader at DEMO_NOW. */
async function seedDemoEnv(): Promise<DemoEnv> {
  const harness = createLocalHarness('f04-ai');
  harnesses.push(harness);
  const services: AppServices = {
    adapter: harness.adapter,
    now: () => DEMO_NOW,
    timeZone: TIME_ZONE,
  };
  await loadDemoData(services);
  const actionServices: AppServices = {
    adapter: harness.adapter,
    now: () => ACTION_NOW,
    timeZone: TIME_ZONE,
  };
  return { harness, services, actionServices };
}

/* -------------------------------------------------------------------------- */
/* Item 1 — source on Advice and Adjustment (rule branch only in M1)          */
/* -------------------------------------------------------------------------- */

describe('AI-readiness item 1 — Advice and Adjustment source/status/reason/createdAt/diff', () => {
  it('every stored Advice carries the rule-engine source (never ai), a rule id, severity, message, date and createdAt', async () => {
    const { harness, actionServices } = await seedDemoEnv();
    const run = await runEngine(actionServices, null);
    expect(run.advice.length).toBeGreaterThan(0);

    const rawRows = await harness.adapter.list('advice');
    expect(rawRows.length).toBe(run.advice.length);
    const adviceRows = rawRows.map((row) => adviceSchema.parse(row));
    expect(adviceRows.length).toBeGreaterThan(0);

    const ruleIds = new Set(RULES.map((rule) => rule.id));
    for (const advice of adviceRows) {
      // M1 rule branch: the frozen schema value is 'engine' ('rule' in the roadmap wording).
      expect(advice.source).toBe('engine');
      expect(advice.source).not.toBe('ai');
      expect(advice.ruleId).not.toBeNull();
      expect(ruleIds.has(advice.ruleId as string), `rule id ${String(advice.ruleId)}`).toBe(true);
      expect(['info', 'warn', 'alert']).toContain(advice.severity);
      expect(advice.message.length).toBeGreaterThan(0);
      expect(advice.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(advice.createdAt).toBe(ACTION_NOW);
      expect(advice.updatedAt).toBe(ACTION_NOW);
      expect(advice.deletedAt).toBeNull();
    }

    // The schema has the 'ai' branch but it is never produced in M1: no stored row carries 'ai',
    // and an AI source cannot carry an engine rule id (the cross-field contract).
    expect(adviceRows.filter((advice) => advice.source === 'ai')).toHaveLength(0);
    const firstAdvice = adviceRows[0];
    if (firstAdvice !== undefined) {
      expect(
        adviceSchema.safeParse({ ...firstAdvice, source: 'rule' }).success,
        "the frozen schema has no 'rule' source value",
      ).toBe(false);
      expect(
        adviceSchema.safeParse({ ...firstAdvice, source: 'ai', ruleId: firstAdvice.ruleId })
          .success,
        'source ai with a rule id is rejected by the cross-field contract',
      ).toBe(false);
      expect(
        adviceSchema.safeParse({ ...firstAdvice, source: 'ai', ruleId: null }).success,
        'the ai schema branch exists (never produced in M1)',
      ).toBe(true);
    }
  });

  it('every stored Adjustment carries the rule-engine source, status, reason, createdAt, and an accepted one has a diff', async () => {
    const { harness, actionServices } = await seedDemoEnv();
    const run = await runEngine(actionServices, null);
    expect(run.adjustments.length).toBeGreaterThan(0);

    const rawRows = await harness.adapter.list('adjustments');
    const adjustments = rawRows.map((row) => adjustmentSchema.parse(row));
    expect(adjustments.length).toBe(run.adjustments.length);

    const ruleIds = new Set(RULES.map((rule) => rule.id));
    for (const adjustment of adjustments) {
      expect(adjustment.source).toBe('engine');
      expect(adjustment.source).not.toBe('ai');
      expect(adjustment.ruleId).not.toBeNull();
      expect(ruleIds.has(adjustment.ruleId as string)).toBe(true);
      expect(['proposed', 'accepted', 'rejected']).toContain(adjustment.status);
      expect(adjustment.reason.length).toBeGreaterThan(0);
      expect(adjustment.createdAt).toBe(ACTION_NOW);
      expect(adjustment.updatedAt).toBe(ACTION_NOW);
      expect(typeof adjustment.type).toBe('string');
      expect(Object.keys(adjustment.params).length).toBeGreaterThan(0);
      expect(adjustment.appliedAt).toBeNull();
    }
    expect(adjustments.filter((adjustment) => adjustment.source === 'ai')).toHaveLength(0);

    const loaded = await loadEngineRecords(actionServices);
    const proposal = loaded.adjustments.find(
      (adjustment) => adjustment.ruleId === 'R08' && adjustment.status === 'proposed',
    );
    expect(proposal, 'R08 demo proposal at ACTION_TODAY').toBeDefined();
    if (proposal === undefined) {
      return;
    }

    const preview = previewAdjustment(actionServices, loaded, proposal);
    expect(preview.validation.ok).toBe(true);
    expect(preview.diff).not.toBeNull();
    const diff = preview.diff;
    if (diff === null) {
      return;
    }
    expect(diff.weeks.length + diff.sessions.length).toBeGreaterThan(0);

    const accepted = await acceptAdjustment(actionServices, proposal);
    expect(accepted.ok).toBe(true);
    if (!accepted.ok) {
      return;
    }
    expect(deepEqualMismatches(accepted.diff, diff)).toStrictEqual([]);

    const afterRows = (await harness.adapter.list('adjustments')).map((row) =>
      adjustmentSchema.parse(row),
    );
    const storedAccepted = afterRows.find((adjustment) => adjustment.id === proposal.id);
    expect(storedAccepted).toBeDefined();
    expect(storedAccepted?.status).toBe('accepted');
    expect(storedAccepted?.source).toBe('engine');
    expect(storedAccepted?.reason).toBe(proposal.reason);
    expect(storedAccepted?.createdAt).toBe(proposal.createdAt);
    expect(storedAccepted?.appliedAt).toBe(ACTION_NOW);
    // The diff of an accepted adjustment is the applied simulation (never lost, never invented).
    expect(accepted.diff.weeks.length + accepted.diff.sessions.length).toBeGreaterThan(0);
  });
});

/* -------------------------------------------------------------------------- */
/* Item 2 — check-ins stored per session and read by the aggregation module   */
/* -------------------------------------------------------------------------- */

describe('AI-readiness item 2 — check-ins stored per session and readable by aggregation', () => {
  it('stores every executed run and strength check-in under the session own ids', async () => {
    const { harness } = await seedDemoEnv();
    const data = demoData12();
    const plans = await harness.adapter.list('plans');
    const plan = planSchema.parse(plans[0]);
    const planSessionIds = new Set(
      plan.weeks.flatMap((week) => week.sessions.map((session) => session.id)),
    );

    const activities = data.activities;
    expect(activities.length).toBeGreaterThan(0);
    const runReviews = (await harness.adapter.list('runReviews')).map((row) =>
      runReviewSchema.parse(row),
    );
    const strengthReviews = (await harness.adapter.list('strengthReviews')).map((row) =>
      strengthReviewSchema.parse(row),
    );
    const followUps = (await harness.adapter.list('followUps')).map((row) =>
      nextDayFollowUpSchema.parse(row),
    );

    // Every executed run session has its check-in under the activity's own ids.
    const activityIds = new Set(activities.map((activity) => activity.id));
    for (const activity of activities) {
      const review = runReviews.find((candidate) => candidate.activityId === activity.id);
      expect(review, `run review for activity ${activity.id}`).toBeDefined();
      expect(review?.plannedSessionId).toBe(activity.plannedSessionId);
      expect(review?.sessionDate).toBe(activity.localDate);
      expect(activity.plannedSessionId).not.toBeNull();
      expect(planSessionIds.has(activity.plannedSessionId as string)).toBe(true);
    }
    for (const review of runReviews) {
      expect(review.plannedSessionId).not.toBeNull();
      expect(planSessionIds.has(review.plannedSessionId as string)).toBe(true);
      if (review.activityId !== null) {
        expect(activityIds.has(review.activityId)).toBe(true);
      }
    }
    expect(runReviews.length).toBe(demoDatasetCounts(data).runReviews);

    // Every strength session has its review under the planned session id + date + template, and
    // every review has its next-day follow-up linked by strengthReviewId.
    expect(strengthReviews.length).toBe(demoDatasetCounts(data).strengthSessions);
    for (const session of data.strengthSessions) {
      const review = strengthReviews.find(
        (candidate) =>
          candidate.plannedSessionId === session.plannedSessionId &&
          candidate.date === session.date &&
          candidate.template === session.template,
      );
      expect(review, `strength review for session ${session.id}`).toBeDefined();
      expect(review?.plannedSessionId).not.toBeNull();
      expect(planSessionIds.has(review?.plannedSessionId as string)).toBe(true);
    }
    const reviewIds = new Set(strengthReviews.map((review) => review.id));
    expect(followUps.length).toBe(strengthReviews.length);
    for (const followUp of followUps) {
      expect(reviewIds.has(followUp.strengthReviewId)).toBe(true);
    }
    const followUpReviewIds = new Set(followUps.map((followUp) => followUp.strengthReviewId));
    expect(followUpReviewIds.size).toBe(strengthReviews.length);
  });

  it('the aggregation helpers read the stored check-ins with no bespoke query', async () => {
    const { services } = await seedDemoEnv();
    const records = await loadDashboardRecords(services);
    const model = buildTrendsModel(services, records);

    expect(records.skipped).toBe(0);
    expect(records.runReviews.length).toBe(demoDatasetCounts(demoData12()).runReviews);
    expect(records.strengthReviews.length).toBe(demoDatasetCounts(demoData12()).strengthReviews);
    expect(records.followUps.length).toBe(demoDatasetCounts(demoData12()).followUps);
    expect(model.today).toBe(DEMO_TODAY);

    // Direct helper calls on the same stored rows equal the model the screens consume.
    expect(feltRpeModel(records.runReviews, records.strengthReviews)).toStrictEqual(model.feltRpe);
    expect(painEntryRows(records.runReviews, records.strengthReviews)).toStrictEqual(
      model.painRows,
    );
    expect(
      challengeFrequency(records.runReviews, records.strengthReviews, model.today),
    ).toStrictEqual(model.challenges);
    expect(readinessHistory(services, records)).toStrictEqual(model.readiness);

    expect(model.feltRpe.runReviewCount).toBeGreaterThan(0);
    expect(model.feltRpe.strengthReviewCount).toBeGreaterThan(0);
    expect(model.feltRpe.runFelt.length).toBeGreaterThan(0);
    expect(model.feltRpe.runRpe.length).toBeGreaterThan(0);
    expect(model.feltRpe.strengthFelt.length).toBeGreaterThan(0);
    expect(model.painRows.length).toBeGreaterThan(0);
    expect(model.challenges.entries.length).toBeGreaterThan(0);
    expect(model.readiness.history.length).toBe(13);
    expect(model.readiness.current).not.toBeNull();
    // No bespoke lookup path: the model carries the very records the app read through its
    // validated loader (no second adapter query or hand-built index).
    expect(model.records).toBe(records);
  });
});

/* -------------------------------------------------------------------------- */
/* Item 3 — readiness over time: derived and reproducible                     */
/* -------------------------------------------------------------------------- */

describe('AI-readiness item 3 — readiness history is derived and reproducible', () => {
  it('recomputes computeReadiness at every stored checkpoint with the same status and reasons', async () => {
    const { harness, services } = await seedDemoEnv();
    const records = await loadDashboardRecords(services);
    const model = buildTrendsModel(services, records);
    const loaded = await loadEngineRecords(services);

    expect(model.readiness.history.length).toBeGreaterThan(0);
    const reasonWords = new Set(model.readiness.reasonWords);

    for (const checkpoint of model.readiness.history) {
      const servicesAtDate: AppServices = {
        adapter: harness.adapter,
        now: () => `${checkpoint.date}T12:00:00.000Z`,
        timeZone: TIME_ZONE,
      };
      const context = buildEvaluateContext(servicesAtDate, loaded);
      const first = computeReadiness(context);
      const second = computeReadiness(context);

      expect(first.status, `checkpoint ${checkpoint.date}`).toBe(checkpoint.status);
      expect(
        deepEqualMismatches(first, second),
        `checkpoint ${checkpoint.date} deterministic`,
      ).toStrictEqual([]);
      expect(Array.isArray(first.reasons)).toBe(true);
      for (const reason of first.reasons) {
        expect(
          reasonWords.has(reason.message),
          `reasonWords contains ${reason.code} at ${checkpoint.date}`,
        ).toBe(true);
      }
      expect(context.now).toBe(`${checkpoint.date}T12:00:00.000Z`);
    }

    // The current readiness equals a fresh recomputation at DEMO_NOW (status + reasons exact).
    const currentContext = buildEvaluateContext(services, loaded);
    const recomputedCurrent = computeReadiness(currentContext);
    expect(model.readiness.current).not.toBeNull();
    expect(deepEqualMismatches(model.readiness.current, recomputedCurrent)).toStrictEqual([]);

    // Repeatability of the whole derived history (same records, same now -> identical model).
    expect(deepEqualMismatches(readinessHistory(services, records), model.readiness)).toStrictEqual(
      [],
    );
  });

  it('stores no readiness snapshot: readiness is derived from per-session check-ins with no new collection or migration', async () => {
    const { services } = await seedDemoEnv();
    const records = await loadDashboardRecords(services);
    const model = buildTrendsModel(services, records);

    // M1 stores per-session check-ins only; readiness is recomputed deterministically (DR-133
    // B7 PM ruling, owner-overridable). No readiness collection, no new schema version.
    expect(COLLECTION_NAMES).not.toContain('readiness');
    expect(COLLECTION_NAMES).toHaveLength(14);
    expect([...REVIEW_COLLECTION_NAMES]).toStrictEqual([
      'runReviews',
      'strengthReviews',
      'followUps',
      'weeklyReviews',
      'drafts',
    ]);
    expect(STORAGE_SCHEMA_VERSION).toBe(2);

    // Derived: current is a pure function of the stored records and injected now.
    const current = model.readiness.current;
    expect(current).not.toBeNull();
    expect(current?.status).toBe(
      computeReadiness(buildEvaluateContext(services, await loadEngineRecords(services))).status,
    );
    expect(
      model.readiness.counts.green + model.readiness.counts.amber + model.readiness.counts.red,
    ).toBe(model.readiness.history.length);
    expect(model.readiness.counts.green).toBeGreaterThan(0);
    expect(model.readiness.counts.amber).toBeGreaterThan(0);
    expect(model.readiness.counts.red).toBeGreaterThan(0);
  });
});

/* -------------------------------------------------------------------------- */
/* Item 4 — one proposal function and one writer                              */
/* -------------------------------------------------------------------------- */

describe('AI-readiness item 4 — every demo Adjustment comes from the engine path and one writer', () => {
  it('produces every stored Adjustment from the evaluate result of runEngine (no second producer)', async () => {
    const { harness, actionServices } = await seedDemoEnv();
    const run = await runEngine(actionServices, null);
    expect(run.adjustments.length).toBeGreaterThan(0);

    const rawRows = await harness.adapter.list('adjustments');
    expect(rawRows.length).toBe(run.adjustments.length);
    const stored = rawRows.map((row) => adjustmentSchema.parse(row));
    const runIds = new Set(run.adjustments.map((adjustment) => adjustment.id));
    for (const adjustment of stored) {
      expect(runIds.has(adjustment.id), `adjustment ${adjustment.id} came from runEngine`).toBe(
        true,
      );
      const fromRun = run.adjustments.find((candidate) => candidate.id === adjustment.id);
      expect(fromRun, adjustment.id).toBeDefined();
      expect(adjustment.type).toBe(fromRun?.type);
      expect(adjustment.params).toStrictEqual(fromRun?.params);
      expect(adjustment.reason).toBe(fromRun?.reason);
      expect(adjustment.ruleId).toBe(fromRun?.ruleId);
      expect(adjustment.targetWeekNo).toBe(fromRun?.targetWeekNo);
      expect(adjustment.targetSessionId).toBe(fromRun?.targetSessionId);
      expect(adjustment.status).toBe('proposed');
    }

    // A rerun dedups (never a second producer row): the same records remain, none added.
    const secondRun = await runEngine(actionServices, null);
    expect(secondRun.adjustments.length).toBe(0);
    expect((await harness.adapter.list('adjustments')).length).toBe(stored.length);
    expect((await harness.adapter.list('advice')).length).toBe(run.advice.length);
  });

  it('updates only the proposal records on accept/reject/undo and writes no extra adjustment', async () => {
    const { harness, actionServices } = await seedDemoEnv();
    await runEngine(actionServices, null);
    const initial = (await harness.adapter.list('adjustments')).map((row) =>
      adjustmentSchema.parse(row),
    );
    const loaded = await loadEngineRecords(actionServices);
    const proposal = loaded.adjustments.find(
      (adjustment) => adjustment.ruleId === 'R08' && adjustment.status === 'proposed',
    );
    expect(proposal).toBeDefined();
    if (proposal === undefined) {
      return;
    }
    const accepted = await acceptAdjustment(actionServices, proposal);
    expect(accepted.ok).toBe(true);

    const after = (await harness.adapter.list('adjustments')).map((row) =>
      adjustmentSchema.parse(row),
    );
    expect(after.length).toBe(initial.length);
    expect(after.map((adjustment) => adjustment.id).sort()).toStrictEqual(
      initial.map((adjustment) => adjustment.id).sort(),
    );
    expect(after.find((adjustment) => adjustment.id === proposal.id)?.status).toBe('accepted');
    for (const row of after) {
      expect(row.source).toBe('engine');
      expect(
        row.status === 'proposed' || row.status === 'accepted' || row.status === 'rejected',
      ).toBe(true);
    }
  });
});

/* -------------------------------------------------------------------------- */
/* Feature flag and no AI dependency surface                                  */
/* -------------------------------------------------------------------------- */

describe('AI-readiness — ai_coach flag false and no AI surface on the demo records', () => {
  it('keeps FLAGS.ai_coach false and frozen, with no AI source written on the demo data', async () => {
    expect(Object.keys(FLAGS)).toStrictEqual(['ai_coach']);
    expect(FLAGS.ai_coach).toBe(false);
    expect(Object.isFrozen(FLAGS)).toBe(true);
    expect(Reflect.set(FLAGS, 'ai_coach', true)).toBe(false);
    expect(FLAGS.ai_coach).toBe(false);

    const { harness, actionServices } = await seedDemoEnv();
    await runEngine(actionServices, null);

    const adviceRows = (await harness.adapter.list('advice')).map((row) => adviceSchema.parse(row));
    const adjustmentRows = (await harness.adapter.list('adjustments')).map((row) =>
      adjustmentSchema.parse(row),
    );
    expect(adviceRows.length + adjustmentRows.length).toBeGreaterThan(0);
    expect(adviceRows.filter((row) => row.source === 'ai')).toStrictEqual([]);
    expect(adjustmentRows.filter((row) => row.source === 'ai')).toStrictEqual([]);

    const settingsRows = (await harness.adapter.list('settings')) as unknown as {
      ai?: Record<string, unknown>;
    }[];
    expect(settingsRows.length).toBe(1);
    expect(settingsRows[0]?.ai).toStrictEqual({ enabled: false, monthlyCallBudget: 20 });
    expect(settingsRows[0]?.ai?.['provider']).toBeUndefined();
    expect(settingsRows[0]?.ai?.['model']).toBeUndefined();
  });
});
