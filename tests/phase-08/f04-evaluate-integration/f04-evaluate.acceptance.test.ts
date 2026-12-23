/**
 * Phase 08 F04 — `evaluate` acceptance (REQ-F04-2, REQ-F04-3, REQ-F04-4, REQ-F04-5;
 * AC-F04-2, AC-F04-3, AC-F04-8; DR-97 §1/§3, DR-100 A).
 *
 * Covers the final barrel surface, rule-order combination of R01-R22 advice and
 * adjustments, the `newActivity` argument, exact result keys, null-activity and empty
 * paths, determinism, deep-frozen non-mutation, fail-closed RangeErrors and the
 * well-formed plain-text shape of every returned advice/adjustment.
 */
import type { Activity } from '@coach/shared';
import { describe, expect, it } from 'vitest';

import type {
  AdjustmentDraft,
  EngineAdvice,
  EvaluateContext,
} from '../../../packages/coach-engine/src/index';
import * as barrel from '../../../packages/coach-engine/src/index';
import { evaluate as evaluateModule } from '../../../packages/coach-engine/src/evaluate';
import { RULES as registryRules } from '../../../packages/coach-engine/src/rules/registry';
import { expectAdviceShape, expectDraftShape, expectEvaluateResultShape } from './f04-assertions';
import {
  clone,
  deepEqual,
  deepFreeze,
  emptyContext,
  generateCase,
  makeKitchenSinkContext,
  makeNewActivity,
  snapshotJson,
} from './f04-fixtures';

function captureRangeError(run: () => unknown): RangeError {
  let caught: unknown;
  try {
    run();
  } catch (error) {
    caught = error;
  }
  expect(caught).toBeInstanceOf(RangeError);
  return caught as RangeError;
}

function compareStrings(left: string, right: string): number {
  if (left < right) {
    return -1;
  }
  return left > right ? 1 : 0;
}

function compareAdvice(left: EngineAdvice, right: EngineAdvice): number {
  return (
    compareStrings(left.date, right.date) ||
    compareStrings(left.plannedSessionId ?? '', right.plannedSessionId ?? '') ||
    compareStrings(left.activityId ?? '', right.activityId ?? '') ||
    compareStrings(left.message, right.message)
  );
}

function canonicalDrafts(items: readonly AdjustmentDraft[]): string[] {
  return items.map((item) => JSON.stringify(item)).sort();
}

describe('F04 evaluate — barrel surface (REQ-F04-4, AC-F04-8)', () => {
  it('exposes exactly the nine contracted runtime names and re-exports evaluate/RULES by identity', () => {
    expect(Object.keys(barrel).sort()).toEqual([
      'AdjustmentValidationError',
      'ENGINE_CONFIG',
      'RULES',
      'applyAdjustment',
      'computeReadiness',
      'evaluate',
      'proposeAdjustment',
      'undoAdjustment',
      'validateAdjustment',
    ]);
    expect(typeof barrel.evaluate).toBe('function');
    expect(Array.isArray(barrel.RULES)).toBe(true);
    expect(barrel.evaluate).toBe(evaluateModule);
    expect(barrel.RULES).toBe(registryRules);
    expect(Object.keys(barrel).some((name) => /^R\d{2}$/.test(name))).toBe(false);
  });
});

describe('F04 evaluate — rule-order combination (REQ-F04-2, AC-F04-2)', () => {
  it('runs every rule in RULES order and combines its advice/adjustments unchanged', () => {
    const context = makeKitchenSinkContext();
    const result = barrel.evaluate(null, context);
    expectEvaluateResultShape(result);

    for (const rule of barrel.RULES) {
      const direct = rule.evaluate(context, null);
      const expectedAdvice = [...direct.advice].sort(compareAdvice);
      const actualAdvice = result.advice.filter((item) => item.ruleId === rule.id);
      expect(actualAdvice, `${rule.id} advice`).toEqual(expectedAdvice);

      const actualDrafts = result.adjustments.filter((item) => item.ruleId === rule.id);
      expect(canonicalDrafts(actualDrafts), `${rule.id} drafts`).toEqual(
        canonicalDrafts(direct.adjustments),
      );
    }

    const order = new Map(barrel.RULES.map((rule, index) => [rule.id, index]));
    for (let index = 1; index < result.advice.length; index += 1) {
      expect(order.get(result.advice[index]!.ruleId)).toBeGreaterThanOrEqual(
        order.get(result.advice[index - 1]!.ruleId) ?? -1,
      );
    }
    for (let index = 1; index < result.adjustments.length; index += 1) {
      expect(order.get(result.adjustments[index]!.ruleId)).toBeGreaterThanOrEqual(
        order.get(result.adjustments[index - 1]!.ruleId) ?? -1,
      );
    }

    // Both rule ranges fire on the kitchen-sink context, in registry order.
    const observed = new Set(
      [...result.advice, ...result.adjustments].map((item) => item.ruleId as string),
    );
    for (const ruleId of ['R06', 'R08', 'R15', 'R16']) {
      expect(observed.has(ruleId), `${ruleId} fires`).toBe(true);
    }
    expect(result.advice.map((item) => item.ruleId)).toEqual(
      [...result.advice.map((item) => item.ruleId)].sort((left, right) => {
        return (order.get(left) ?? 0) - (order.get(right) ?? 0);
      }),
    );
  });

  it('passes the same newActivity argument to every rule and never mutates it', () => {
    const generated = generateCase(11);
    const context = generated.context;
    const activity = generated.newActivity ?? makeNewActivity();
    const activityBefore = snapshotJson(activity);

    for (const [argument, argumentActivity] of [
      ['activity', activity],
      ['null', null],
    ] as const) {
      const result = barrel.evaluate(argumentActivity, context);
      expectEvaluateResultShape(result);
      for (const rule of barrel.RULES) {
        const direct = rule.evaluate(context, argumentActivity);
        expect(
          result.advice.filter((item) => item.ruleId === rule.id),
          `${argument} ${rule.id} advice`,
        ).toEqual([...direct.advice].sort(compareAdvice));
        expect(
          canonicalDrafts(result.adjustments.filter((item) => item.ruleId === rule.id)),
          `${argument} ${rule.id} drafts`,
        ).toEqual(canonicalDrafts(direct.adjustments));
      }
    }
    expect(snapshotJson(activity)).toBe(activityBefore);
  });

  it('returns exactly { advice, adjustments } on the null newActivity / empty-list path', () => {
    const context = emptyContext();
    const result = barrel.evaluate(null, context);
    expectEvaluateResultShape(result);
    expect(result).toEqual({ advice: [], adjustments: [] });

    const withActivity = barrel.evaluate(makeNewActivity(), context);
    expectEvaluateResultShape(withActivity);
    expect(Array.isArray(withActivity.advice)).toBe(true);
    expect(Array.isArray(withActivity.adjustments)).toBe(true);
  });

  it('returns only well-formed plain-text advice and engine drafts', () => {
    const result = barrel.evaluate(null, makeKitchenSinkContext());
    expectEvaluateResultShape(result);
    expect(result.advice.length + result.adjustments.length).toBeGreaterThan(0);
    for (const advice of result.advice) {
      expectAdviceShape(advice);
    }
    for (const draft of result.adjustments) {
      expectDraftShape(draft);
    }
  });
});

describe('F04 evaluate — determinism and non-mutation (REQ-F04-2, AC-F04-3)', () => {
  it('repeats deep-equal output and accepts a deep-frozen context and activity unchanged', () => {
    const context = deepFreeze(clone(makeKitchenSinkContext()));
    const activity = deepFreeze(makeNewActivity());
    const contextBefore = snapshotJson(context);
    const activityBefore = snapshotJson(activity);

    const first = barrel.evaluate(activity, context);
    const second = barrel.evaluate(activity, context);

    expect(second).toEqual(first);
    expect(deepEqual(second, first)).toBe(true);
    expect(snapshotJson(context)).toBe(contextBefore);
    expect(snapshotJson(activity)).toBe(activityBefore);
    expect(Object.keys(first).sort()).toEqual(['adjustments', 'advice']);
  });
});

describe('F04 evaluate — fail-closed validation (REQ-F04-3)', () => {
  it('rejects malformed context.now with RangeError naming now and the value', () => {
    const base = makeKitchenSinkContext();
    for (const badNow of ['2026-12-14', '2026-02-30T08:00:00Z', '2026-12-07T25:00:00.000Z', '']) {
      const message = captureRangeError(() =>
        barrel.evaluate(null, { ...base, now: badNow } as unknown as EvaluateContext),
      );
      expect(message.message, badNow).toContain('now');
      if (badNow.length > 0) {
        expect(message.message, badNow).toContain(badNow);
      }
    }
    const numeric = captureRangeError(() =>
      barrel.evaluate(null, { ...base, now: 42 } as unknown as EvaluateContext),
    );
    expect(numeric.message).toContain('now');
    expect(numeric.message).toContain('42');
  });

  it('rejects malformed required context fields with RangeError naming the field/value', () => {
    const base = makeKitchenSinkContext();
    const rows: Array<{
      name: string;
      context: unknown;
      field: string;
      value: string;
    }> = [
      { name: 'null context', context: null, field: 'context', value: 'null' },
      {
        name: 'missing plan',
        context: { ...base, plan: undefined },
        field: 'context.plan',
        value: 'undefined',
      },
      {
        name: 'null activities',
        context: { ...base, activities: null },
        field: 'context.activities',
        value: 'null',
      },
      {
        name: 'null strength reviews',
        context: { ...base, strength: { sessions: [], reviews: null, followUps: [] } },
        field: 'context.strength.reviews',
        value: 'null',
      },
      {
        name: 'null run reviews',
        context: { ...base, runReviews: null },
        field: 'context.runReviews',
        value: 'null',
      },
      {
        name: 'null recent advice',
        context: { ...base, recentAdvice: null },
        field: 'context.recentAdvice',
        value: 'null',
      },
    ];

    for (const row of rows) {
      const error = captureRangeError(() =>
        barrel.evaluate(null, row.context as unknown as EvaluateContext),
      );
      expect(error.message, row.name).toContain(row.field);
      expect(error.message, row.name).toContain(row.value);
    }
  });

  it('rejects a malformed newActivity argument with RangeError naming newActivity', () => {
    const context = emptyContext();
    for (const [bad, expected] of [
      [undefined, 'undefined'],
      ['run', 'run'],
      [42, '42'],
    ] as const) {
      const error = captureRangeError(() => barrel.evaluate(bad as unknown as Activity, context));
      expect(error.message, String(bad)).toContain('newActivity');
      expect(error.message, String(bad)).toContain(expected);
    }
  });
});
