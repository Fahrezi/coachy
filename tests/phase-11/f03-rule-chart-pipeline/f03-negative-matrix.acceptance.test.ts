/**
 * Phase 11 F03 — negative rule matrix (AC-F03-3; REQ-F03-5; DR-133 B1).
 *
 * - clean-window absence set: the normal-block weeks (1–2) produce none of the 15 alert-type
 *   rules evaluated with a context windowed to those weeks;
 * - trimmed-dataset absence set: the same generator and seed with one trigger subset removed
 *   produces no advice/draft from the rules that depend on it;
 * - empty history: no activity and no review yields nothing from every rule;
 * - deterministic ordering: the same input yields identical output, ids included.
 */
import { describe, expect, it } from 'vitest';

import { evaluate } from '@coach/coach-engine';

import { buildEvaluateContext, loadEngineRecords } from '../../../apps/web/src/advice/context';
import {
  ACTION_TODAY,
  CLEAN_NOW,
  CLEAN_TODAY,
  CLEAN_WINDOW_ABSENT_RULES,
  EMPTY_NOW,
  RULE_IDS,
  createFakeAdapter,
  demoContextAt,
  evaluateDemoAt,
  freshDemoData,
  makeServices,
  nowOn,
  trimmedRuleIds,
  withoutActivityOrReview,
  withoutChallenges,
  withoutSkippedSessions,
  withoutStrengthSubset,
  writeDemoDataToAdapter,
} from './f03-fixtures';

describe('AC-F03-3 — nothing fires when it should not', () => {
  it('the clean normal-block weeks (1–2) produce none of the 15 alert-type rules', async () => {
    const result = await evaluateDemoAt(CLEAN_TODAY);
    const adviceIds = result.advice.map((advice) => advice.ruleId);
    const draftIds = result.adjustments.map((draft) => draft.ruleId).filter((id) => id !== null);

    for (const ruleId of CLEAN_WINDOW_ABSENT_RULES) {
      expect(adviceIds, `${ruleId} advice absent in the clean window`).not.toContain(ruleId);
      expect(draftIds, `${ruleId} draft absent in the clean window`).not.toContain(ruleId);
    }

    // The clean window is genuinely the normal block: no advice at all fires there.
    expect(adviceIds, 'clean normal-block advice').toStrictEqual([]);
  });

  it('removing the challenge subset removes R16 across the whole dataset', async () => {
    const { adviceRuleIds, draftRuleIds } = await trimmedRuleIds(withoutChallenges);
    expect(adviceRuleIds, 'R16 advice in the challenge-trimmed dataset').not.toContain('R16');
    expect(draftRuleIds, 'R16 draft in the challenge-trimmed dataset').not.toContain('R16');
  });

  it('removing the skipped/shortened session subset removes R17 across the whole dataset', async () => {
    const { adviceRuleIds, draftRuleIds } = await trimmedRuleIds(withoutSkippedSessions);
    expect(adviceRuleIds, 'R17 advice in the skip-trimmed dataset').not.toContain('R17');
    expect(draftRuleIds, 'R17 draft in the skip-trimmed dataset').not.toContain('R17');
  });

  it('removing the strength subset removes R18/R19/R20/R21 across the whole dataset', async () => {
    const { adviceRuleIds, draftRuleIds } = await trimmedRuleIds(withoutStrengthSubset);
    for (const ruleId of ['R18', 'R19', 'R20', 'R21']) {
      expect(adviceRuleIds, `${ruleId} advice in the strength-trimmed dataset`).not.toContain(
        ruleId,
      );
      expect(draftRuleIds, `${ruleId} draft in the strength-trimmed dataset`).not.toContain(ruleId);
    }
  });

  it('an empty history (no activity, no review) yields nothing from every rule', async () => {
    const data = withoutActivityOrReview(freshDemoData());
    const harness = createFakeAdapter();
    writeDemoDataToAdapter(harness, data);
    const services = makeServices(harness, EMPTY_NOW);
    const loaded = await loadEngineRecords(services);
    expect(loaded.plan, 'fixture: empty-history dataset has no plan').not.toBeNull();

    const result = evaluate(null, buildEvaluateContext(services, loaded));
    expect(result.advice, 'empty-history advice lines').toStrictEqual([]);
    expect(result.adjustments, 'empty-history adjustment drafts').toStrictEqual([]);

    const allIds = new Set<string>([
      ...result.advice.map((advice) => advice.ruleId),
      ...result.adjustments.map((draft) => draft.ruleId ?? ''),
    ]);
    for (const ruleId of RULE_IDS) {
      expect(allIds.has(ruleId), `${ruleId} on an empty history`).toBe(false);
    }
  });

  it('returns the identical deterministic output and stable rule ordering on repeat runs', async () => {
    const firstContext = await demoContextAt(ACTION_TODAY);
    const secondContext = await demoContextAt(ACTION_TODAY);
    const first = evaluate(null, firstContext);
    const second = evaluate(null, secondContext);

    expect(JSON.stringify(second), 'same input -> identical output, ids included').toBe(
      JSON.stringify(first),
    );
    expect(second).toStrictEqual(first);

    const orderOf = new Map(RULE_IDS.map((id, index) => [id, index] as const));
    let previousRuleIndex = -1;
    for (const advice of first.advice) {
      const index = orderOf.get(advice.ruleId as (typeof RULE_IDS)[number]);
      expect(index, `unregistered advice rule ${advice.ruleId}`).toBeDefined();
      expect(index as number, `advice order ${advice.ruleId}`).toBeGreaterThanOrEqual(
        previousRuleIndex,
      );
      // Linked session/activity ids are part of the deterministic output.
      expect(advice.plannedSessionId === null || typeof advice.plannedSessionId === 'string').toBe(
        true,
      );
      expect(advice.activityId === null || typeof advice.activityId === 'string').toBe(true);
      previousRuleIndex = index as number;
    }

    // The generator itself is deterministic for the same seed and start, ids included.
    const firstData = freshDemoData();
    const secondData = freshDemoData();
    expect(JSON.stringify(secondData)).toBe(JSON.stringify(firstData));

    // Explicitly pin the clean-window now constant as the context date input used above.
    expect(CLEAN_NOW).toBe(nowOn(CLEAN_TODAY));
  });
});
