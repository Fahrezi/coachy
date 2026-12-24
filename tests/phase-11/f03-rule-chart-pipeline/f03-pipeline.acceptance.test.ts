/**
 * Phase 11 F03 — accept / reject / undo and guardrail refusal on the demo data
 * (AC-F03-5; REQ-F03-7; DR-133 B3).
 *
 * Everything runs through the app pipeline: `runEngine` persists the engine's proposals, then
 * `previewAdjustment` / `acceptAdjustment` / `rejectAdjustment` / `undoLastAccepted` act on them
 * over the same in-memory adapter. The accepted plan must change with a rendered diff, a rejected
 * proposal must leave the plan untouched, Undo restores the previous plan for the most recent
 * accepted adjustment only, and a guardrail-refused proposal is never accepted.
 */
import { afterEach, describe, expect, it } from 'vitest';

import { buildAdjustmentContext, buildEvaluateContext } from '../../../apps/web/src/advice/context';
import {
  acceptAdjustment,
  clearAppliedInSession,
  previewAdjustment,
  rejectAdjustment,
  runEngine,
  undoLastAccepted,
} from '../../../apps/web/src/advice/engine';
import { mostRecentAccepted } from '../../../apps/web/src/advice/store';
import { loadEngineRecords } from '../../../apps/web/src/advice/context';
import { evaluate, validateAdjustment } from '@coach/coach-engine';
import { planSchema, type Plan } from '@coach/shared';

import {
  ACTION_NOW,
  DEMO_NOW,
  EARLIER_ACCEPT_NOW,
  adjustmentOf,
  demoData,
  makeServices,
  nowOn,
  planDates,
  seededDemo,
} from './f03-fixtures';

afterEach(() => {
  clearAppliedInSession();
});

function planRows(rows: readonly unknown[]): Plan[] {
  return rows.map((row) => planSchema.parse(row));
}

describe('AC-F03-5 — accept, reject, undo on the demo data', () => {
  it('accepts a valid demo proposal: plan changes with a diff and the status is accepted', async () => {
    const { harness } = await seededDemo(DEMO_NOW);
    const services = makeServices(harness, ACTION_NOW);
    const run = await runEngine(services, null);
    expect(run.advice.length).toBeGreaterThan(0);
    expect(run.adjustments.length).toBeGreaterThan(0);

    const loaded = await loadEngineRecords(services);
    const proposal = adjustmentOf(loaded.adjustments, 'R08', 'proposed');
    const preview = previewAdjustment(services, loaded, proposal);
    expect(preview.validation.ok, 'the R08 demo proposal must be valid at ACTION_NOW').toBe(true);
    expect(preview.diff, 'the valid demo proposal must render a diff').not.toBeNull();
    const diff = preview.diff;
    if (diff === null) {
      return;
    }
    expect(diff.weeks.length + diff.sessions.length).toBeGreaterThan(0);

    const plansBefore = planRows(harness.records('plans'));
    expect(plansBefore).toHaveLength(1);
    const before = plansBefore[0] as Plan;
    const writesBefore = harness.writes.length;

    const result = await acceptAdjustment(services, proposal);
    expect(result.ok, 'accept must succeed on the valid demo proposal').toBe(true);
    if (!result.ok) {
      return;
    }
    expect(JSON.parse(JSON.stringify(result.diff))).toStrictEqual(JSON.parse(JSON.stringify(diff)));

    const plansAfter = planRows(harness.records('plans'));
    expect(
      plansAfter,
      'accept appends one new plan version and keeps the previous row',
    ).toHaveLength(2);
    const previous = plansAfter.find((plan) => plan.id === before.id);
    expect(JSON.stringify(previous)).toBe(JSON.stringify(before));
    const acceptedPlan = plansAfter.find((plan) => plan.id !== before.id) as Plan;
    expect(acceptedPlan.version).toBe(before.version + 1);
    expect(acceptedPlan.templateId).toBe(before.templateId);
    expect(acceptedPlan.inputHash).toBe(before.inputHash);
    expect(
      JSON.stringify(acceptedPlan.weeks),
      'the accepted plan must actually change the plan',
    ).not.toBe(JSON.stringify(before.weeks));

    const after = await loadEngineRecords(services);
    const accepted = adjustmentOf(after.adjustments, 'R08', 'accepted');
    expect(accepted.id).toBe(proposal.id);
    expect(accepted.appliedAt).toBe(ACTION_NOW);
    expect(accepted.updatedAt).toBe(ACTION_NOW);

    const newWrites = harness.writes.slice(writesBefore).map((call) => call.collection);
    expect(newWrites).toStrictEqual(['plans', 'adjustments']);
    expect(harness.deletes).toStrictEqual([]);
  });

  it('rejects a demo proposal: status rejected, appliedAt unchanged, plan untouched', async () => {
    const { harness } = await seededDemo(DEMO_NOW);
    const services = makeServices(harness, ACTION_NOW);
    await runEngine(services, null);

    const loaded = await loadEngineRecords(services);
    const proposal = adjustmentOf(loaded.adjustments, 'R05', 'proposed');
    const plansBefore = harness.records('plans');
    const writesBefore = harness.writes.length;

    await rejectAdjustment(services, proposal);

    const after = await loadEngineRecords(services);
    const rejected = adjustmentOf(after.adjustments, 'R05', 'rejected');
    expect(rejected.id).toBe(proposal.id);
    expect(rejected.appliedAt).toBeNull();
    expect(rejected.updatedAt).toBe(ACTION_NOW);
    expect(JSON.stringify(harness.records('plans'))).toBe(JSON.stringify(plansBefore));
    const newWrites = harness.writes.slice(writesBefore).map((call) => call.collection);
    expect(newWrites).toStrictEqual(['adjustments']);
    expect(harness.deletes).toStrictEqual([]);
  });

  it('undoes the most recent accepted adjustment only and restores the previous plan', async () => {
    const { harness } = await seededDemo(DEMO_NOW);

    // First accepted adjustment at an earlier in-plan instant (outside the 7-day limit).
    const earlierServices = makeServices(harness, EARLIER_ACCEPT_NOW);
    await runEngine(earlierServices, null);
    const earlierLoaded = await loadEngineRecords(earlierServices);
    const firstProposal = adjustmentOf(earlierLoaded.adjustments, 'R05', 'proposed');
    const firstAccept = await acceptAdjustment(earlierServices, firstProposal);
    expect(firstAccept.ok, 'the earlier demo proposal must be accepted').toBe(true);
    const planAfterFirst = [...planRows(harness.records('plans'))].sort(
      (left, right) => right.version - left.version,
    )[0] as Plan;

    // Second accepted adjustment at ACTION_NOW (14 days after the first).
    const actionServices = makeServices(harness, ACTION_NOW);
    await runEngine(actionServices, null);
    const actionLoaded = await loadEngineRecords(actionServices);
    const secondProposal = adjustmentOf(actionLoaded.adjustments, 'R08', 'proposed');
    const preview = previewAdjustment(actionServices, actionLoaded, secondProposal);
    expect(preview.validation.ok, 'the second demo proposal must be valid at ACTION_NOW').toBe(
      true,
    );
    const secondAccept = await acceptAdjustment(actionServices, secondProposal);
    expect(secondAccept.ok, 'the second demo proposal must be accepted').toBe(true);

    const acceptedLoaded = await loadEngineRecords(actionServices);
    expect(adjustmentOf(acceptedLoaded.adjustments, 'R05', 'accepted')).toBeDefined();
    expect(adjustmentOf(acceptedLoaded.adjustments, 'R08', 'accepted')).toBeDefined();
    const latest = mostRecentAccepted(acceptedLoaded.adjustments);
    expect(latest?.id, 'the most recent accepted adjustment is the ACTION_NOW one').toBe(
      secondProposal.id,
    );

    const undo = await undoLastAccepted(actionServices);
    expect(undo.ok, 'undo must restore the most recent accepted adjustment').toBe(true);
    if (!undo.ok) {
      return;
    }
    expect(undo.adjustment.id).toBe(secondProposal.id);
    expect(undo.adjustment.status).toBe('proposed');
    expect(undo.diff.weeks.length + undo.diff.sessions.length).toBeGreaterThan(0);

    const afterUndo = await loadEngineRecords(actionServices);
    expect(adjustmentOf(afterUndo.adjustments, 'R08', 'proposed').id).toBe(secondProposal.id);
    expect(adjustmentOf(afterUndo.adjustments, 'R05', 'accepted').id).toBe(firstProposal.id);

    const rowsAfterUndo = planRows(harness.records('plans'));
    expect(rowsAfterUndo, 'undo appends the restored plan version, deleting nothing').toHaveLength(
      4,
    );
    const restored = [...rowsAfterUndo].sort(
      (left, right) => right.version - left.version,
    )[0] as Plan;
    expect(JSON.stringify(restored.weeks)).toBe(JSON.stringify(planAfterFirst.weeks));
    expect(harness.deletes).toStrictEqual([]);
  });

  it('refuses a guardrail-rejected demo proposal and accepts nothing into a peak/taper/pain block', async () => {
    const { harness } = await seededDemo(DEMO_NOW);
    const services = makeServices(harness, ACTION_NOW);
    await runEngine(services, null);

    const loaded = await loadEngineRecords(services);
    const refused = adjustmentOf(loaded.adjustments, 'R22', 'proposed');
    const preview = previewAdjustment(services, loaded, refused);
    expect(preview.validation.ok, 'the R22 demo proposal must be refused').toBe(false);
    if (!preview.validation.ok) {
      expect(preview.validation.violations.map((violation) => violation.code)).toContain(
        'param_out_of_range',
      );
    }
    expect(preview.diff).toBeNull();

    const plansBefore = harness.records('plans');
    const writesBefore = harness.writes.length;
    const result = await acceptAdjustment(services, refused);
    expect(result.ok, 'a refused proposal must never be accepted').toBe(false);
    if (!result.ok) {
      expect(result.violations.map((violation) => violation.code)).toContain('param_out_of_range');
    }
    expect(JSON.stringify(harness.records('plans'))).toBe(JSON.stringify(plansBefore));
    expect(harness.writes.slice(writesBefore)).toEqual([]);
    const after = await loadEngineRecords(services);
    const stillProposed = adjustmentOf(after.adjustments, 'R22', 'proposed');
    expect(stillProposed.appliedAt).toBeNull();

    // Across the whole demo dataset, no valid proposal raises strength intensity or speeds a
    // pace into a peak/taper week or while readiness is red (pain block).
    const data = demoData();
    let checked = 0;
    for (const date of planDates(data.plan)) {
      const dateServices = makeServices(harness, nowOn(date));
      const context = buildEvaluateContext(dateServices, loaded);
      const resultAtDate = evaluate(null, context);
      const adjustmentContext = buildAdjustmentContext(dateServices, loaded, null);
      const phaseOf = new Map(data.plan.weeks.map((week) => [week.weekNo, week.phase] as const));
      for (const draft of resultAtDate.adjustments) {
        const validation = validateAdjustment(draft, adjustmentContext);
        if (!validation.ok) {
          continue;
        }
        if (draft.type !== 'strength_increase_weight' && draft.type !== 'strength_add_set') {
          continue;
        }
        const phase = draft.targetWeekNo === null ? null : phaseOf.get(draft.targetWeekNo);
        expect(phase, 'valid strength progression target phase').not.toBe('peak');
        expect(phase, 'valid strength progression target phase').not.toBe('taper');
        expect(
          adjustmentContext.readiness.status,
          'strength increase accepted while readiness is red',
        ).not.toBe('red');
        checked += 1;
      }
    }
    expect(
      checked,
      'expected valid base/build strength progression proposals in the demo',
    ).toBeGreaterThan(0);
  });
});
